# /// script
# requires-python = ">=3.12"
# dependencies = ["pdfplumber>=0.11"]
# ///
"""Rebuild ``docs/leilao-lrcap-2026/resultado/winners.csv`` from the CCEE seller summaries,
the winners' reference cases in ``web/src/finance/lrcap-winners.json`` and the list the
results page shows in ``web/src/auction/lrcap-2026.json``.

Run with ``uv run scripts/build_lrcap_result_csv.py``. The PDFs are CCEE's
"resumo por vendedor" of the two sessions, saved from the browser because the
CCEE site refuses scripted downloads. Every column total is checked against the
"Total Geral" footer of its PDF before anything is written.
"""

from __future__ import annotations

import csv
import json
import re
import statistics
from decimal import Decimal
from pathlib import Path

import pdfplumber  # type: ignore[import-not-found]

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "docs" / "leilao-lrcap-2026" / "resultado"
OUTPUT = FOLDER / "winners.csv"
WEB_SUMMARY = ROOT / "web" / "src" / "finance" / "lrcap-winners.json"
WEB_LIST = ROOT / "web" / "src" / "auction" / "lrcap-2026.json"
TYPO_REVENUE = Decimal(1000)

# CCEE numbers the sessions 6th and 7th LRCAP; ANEEL calls them Leilão 5/2026 and 6/2026.
SESSIONS = [
    ("resumo_vendedor_6LRCAP.pdf", "5/2026", "A", "2026-12-02"),
    ("resumo_vendedor_7LRCAP.pdf", "6/2026", "B", "2026-12-04"),
]

COLUMNS = [
    "auction",
    "product",
    "session_date",
    "seller",
    "project",
    "code",
    "submarket",
    "uf",
    "technology",
    "investment_brl",
    "installed_mw",
    "injected_mw",
    "contracted_mw",
    "opening_price_brl_mw_year",
    "beta",
    "supply_years",
    "bid_brl_mw_year",
    "fixed_revenue_brl_year",
    "total_revenue_brl",
]

# Footer label -> column whose sum it must equal.
FOOTER_SUMS = {
    "Investimento (R$):": "investment_brl",
    "Potência Instalada (MW):": "installed_mw",
    "Potência Injetada (MW):": "injected_mw",
    "Disp. Pot. Contratada (MW):": "contracted_mw",
    "Receita Fixa (R$/ano):": "fixed_revenue_brl_year",
    "Receita Total (R$):": "total_revenue_brl",
}


def number(text: str) -> Decimal:
    """A Brazilian-formatted number, such as ``1.760.000,00``."""
    return Decimal(text.replace(".", "").replace(",", "."))


def flat(text: str | None) -> str:
    return " ".join((text or "").split())


def rows(pdf: pdfplumber.PDF) -> tuple[list[list[str]], str]:
    projects: list[list[str]] = []
    footer = ""
    for page in pdf.pages:
        for table in page.extract_tables():
            for row in table:
                cells = [cell or "" for cell in row]
                if len(cells) == 18 and cells[2].startswith("SAE."):
                    projects.append(cells)
                elif cells and cells[0].startswith("Total Geral"):
                    footer = cells[0]
    return projects, footer


AMOUNT = r"\d[\d.]*,\d+"


def footer_values(footer: str) -> dict[str, Decimal]:
    """The footer interleaves labels and values. The line after the installed
    power holds the mean price, highest price, total revenue and investment; the
    line after the injected power holds the fixed revenue and contracted power."""
    lines = footer.splitlines()
    found: dict[str, Decimal] = {}
    for i, line in enumerate(lines):
        for label in ("Potência Instalada (MW):", "Potência Injetada (MW):"):
            if label in line:
                match = re.search(re.escape(label) + " (" + AMOUNT + ")", line)
                assert match, (label, line)
                found[label] = number(match.group(1))
                values = [number(v) for v in re.findall(AMOUNT, lines[i + 1])]
                if label.startswith("Potência Instalada"):
                    names = [
                        "Preço Médio (R$/MW.ano):",
                        "Maior Preço",
                        "Receita Total (R$):",
                        "Investimento (R$):",
                    ]
                else:
                    names = ["Receita Fixa (R$/ano):", "Disp. Pot. Contratada (MW):"]
                assert len(values) == len(names), (label, lines[i + 1])
                found.update(zip(names, values, strict=True))
    return found


def parse(path: Path, auction: str, product: str, date: str) -> list[dict[str, str]]:
    with pdfplumber.open(path) as pdf:
        projects, footer = rows(pdf)
    records = []
    for cells in projects:
        record = {
            "auction": auction,
            "product": product,
            "session_date": date,
            "seller": flat(cells[0]),
            "project": flat(cells[1]),
            "code": cells[2].replace("\n", ""),
            "submarket": cells[3],
            "uf": cells[5],
            "technology": cells[6],
            "investment_brl": str(number(cells[7])),
            "installed_mw": str(number(cells[8])),
            "injected_mw": str(number(cells[9])),
            "contracted_mw": str(number(cells[11])),
            "opening_price_brl_mw_year": str(number(cells[12])),
            "beta": str(number(cells[13])),
            "supply_years": cells[14],
            "bid_brl_mw_year": str(number(cells[15])),
            "fixed_revenue_brl_year": str(number(cells[16])),
            "total_revenue_brl": str(number(cells[17])),
        }
        assert cells[4] == "ESO", cells
        records.append(record)
    check(path.name, records, footer)
    return records


def check(name: str, records: list[dict[str, str]], footer: str) -> None:
    expected = footer_values(footer)
    count = int(re.search(r"Ofertas Atendidas: (\d+)", footer).group(1))  # type: ignore[union-attr]
    assert len(records) == count, f"{name}: {len(records)} rows, footer says {count}"
    for label, column in FOOTER_SUMS.items():
        total = sum(Decimal(r[column]) for r in records)
        assert abs(total - expected[label]) < Decimal("0.05"), (
            f"{name}: {column} sums {total}, footer {expected[label]}"
        )
    # The fixed revenue is the bid over the locational parameter beta, on the contracted power.
    for r in records:
        implied = Decimal(r["bid_brl_mw_year"]) * Decimal(r["contracted_mw"]) / Decimal(r["beta"])
        assert abs(implied - Decimal(r["fixed_revenue_brl_year"])) <= Decimal("1.0"), r
    print(f"{name}: {len(records)} rows, totals match the footer")


def percentiles(values: list[Decimal], step: int) -> dict[str, int]:
    """P10, P50 and P90 by linear interpolation, rounded to a multiple of ``step``."""
    p10, *_, p90 = statistics.quantiles(values, n=10, method="inclusive")
    return {
        key: int(round(value / step) * step)
        for key, value in (("p10", p10), ("p50", statistics.median(values)), ("p90", p90))
    }


def winners(records: list[dict[str, str]]) -> dict[str, object]:
    """The per-product reference cases the web form offers (model.md §8.1)."""
    # Íons de Pirapora 01 bid BRL 0.03/MW-year, reported as a typing error.
    kept = [r for r in records if Decimal(r["fixed_revenue_brl_year"]) > TYPO_REVENUE]
    summary: dict[str, object] = {
        "source": str(OUTPUT.relative_to(ROOT)),
        "excluded": [r["code"] for r in records if r not in kept],
    }
    for product in ("A", "B"):
        rows = [r for r in kept if r["product"] == product]
        summary[product] = {
            "projects": len(rows),
            # The paid price at the May 2026 base: the fixed revenue over the contracted power.
            "fixedRevenue": percentiles(
                [Decimal(r["fixed_revenue_brl_year"]) / Decimal(r["contracted_mw"]) for r in rows],
                1,
            ),
            # Declared investment per contracted MW, so the overbuild is inside it.
            "capexPerMw": percentiles(
                [Decimal(r["investment_brl"]) / Decimal(r["contracted_mw"]) for r in rows], 10_000
            ),
        }
    return summary


def listing(records: list[dict[str, str]]) -> list[dict[str, object]]:
    """One entry per winner, with only the columns the results page shows."""

    def value(r: dict[str, str], column: str) -> float:
        return float(Decimal(r[column]))

    return [
        {
            "product": r["product"],
            "seller": r["seller"],
            "project": r["project"],
            "code": r["code"],
            "submarket": r["submarket"],
            "uf": r["uf"],
            "installedMw": value(r, "installed_mw"),
            "contractedMw": value(r, "contracted_mw"),
            "investment": value(r, "investment_brl"),
            "bid": value(r, "bid_brl_mw_year"),
            "beta": value(r, "beta"),
            "fixedRevenue": value(r, "fixed_revenue_brl_year"),
        }
        for r in records
    ]


def main() -> None:
    records = [row for name, *meta in SESSIONS for row in parse(FOLDER / name, *meta)]
    with OUTPUT.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(records)
    print(f"{OUTPUT.relative_to(ROOT)}: {len(records)} rows")
    WEB_SUMMARY.write_text(json.dumps(winners(records), indent=2) + "\n", encoding="utf-8")
    print(f"{WEB_SUMMARY.relative_to(ROOT)}: written")
    WEB_LIST.parent.mkdir(exist_ok=True)
    web_list = json.dumps(listing(records), ensure_ascii=False, indent=1)
    WEB_LIST.write_text(web_list + "\n", encoding="utf-8")
    print(f"{WEB_LIST.relative_to(ROOT)}: written")


if __name__ == "__main__":
    main()
