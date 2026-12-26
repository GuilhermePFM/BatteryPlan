// The LRCAP 2026 storage auction's winners: totals per product, paid price
// against declared capex, and the full list. The page of its own at /auction.
import { CaretDown, CaretUp, Info, X } from "@phosphor-icons/react";
import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { Chart } from "../charts/Chart";
import { winnersScatter } from "../charts/options";
import { usePalette } from "../charts/theme";
import { referenceValues, type Product } from "../finance/defaults";
import { useI18n } from "../i18n";
import { Rich } from "../i18n/Rich";
import { brl, brlShort, day, num } from "../lib/format";
import { capexPerMw, COLLECTED, isExcluded, paidPerMw, SESSIONS, SUBMARKETS, summarize, WINNERS, type ProductSummary, type Winner } from "./winners";

const PRODUCTS: Product[] = ["A", "B"];
/** Where the summary's median columns start, after the three totals. */
const MEDIANS_FROM = 3;

type SortKey = "project" | "contractedMw" | "installedMw" | "paid" | "bid" | "capex";
const SORTERS: Record<SortKey, (w: Winner) => number | string> = {
  project: (w) => w.project,
  contractedMw: (w) => w.contractedMw,
  installedMw: (w) => w.installedMw,
  paid: paidPerMw,
  bid: (w) => w.bid,
  capex: capexPerMw,
};

function WinnersChart() {
  const { locale, t } = useI18n();
  const palette = usePalette();
  const option = useMemo(() => {
    const points = WINNERS.filter((w) => !isExcluded(w)).map((w) => ({ ...w, capexPerMw: capexPerMw(w), paidPerMw: paidPerMw(w) }));
    const reference = referenceValues("A", "p50");
    return winnersScatter(points, { capexPerMw: Number(reference.capexPerMw), paidPerMw: Number(reference.bid) }, palette);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- what it builds reads the active language
  }, [palette, locale]);
  return <Chart option={option} height={360} label={t.winners.chartLabel} />;
}

function WinnersTable() {
  const { t: all } = useI18n();
  const t = all.winners;
  const [product, setProduct] = useState<Product | null>(null);
  const [submarket, setSubmarket] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: "paid", descending: true });

  const rows = useMemo(() => {
    const kept = WINNERS.filter((w) => (!product || w.product === product) && (!submarket || w.submarket === submarket));
    const by = SORTERS[sort.key];
    const sign = sort.descending ? -1 : 1;
    return kept.sort((a, b) => {
      const x = by(a);
      const y = by(b);
      return sign * (typeof x === "string" ? x.localeCompare(String(y)) : x - (y as number));
    });
  }, [product, submarket, sort]);

  const header = (key: SortKey, label: string) => {
    const active = sort.key === key;
    return (
      <th aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}>
        <button type="button" className="sort" onClick={() => setSort({ key, descending: active ? !sort.descending : key !== "project" })}>
          {label}
          {active ? sort.descending ? <CaretDown size={12} aria-hidden="true" /> : <CaretUp size={12} aria-hidden="true" /> : null}
        </button>
      </th>
    );
  };

  return (
    <>
      <div className="actions" style={{ margin: "16px 0 8px" }}>
        <div className="segmented" role="group" aria-label={t.productFilter}>
          {[null, ...PRODUCTS].map((p) => (
            <button key={p ?? "all"} type="button" aria-pressed={product === p} onClick={() => setProduct(p)}>
              {p ? all.charts.product(p) : t.all}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label={t.submarketFilter}>
          {[null, ...SUBMARKETS].map((s) => (
            <button key={s ?? "all"} type="button" aria-pressed={submarket === s} onClick={() => setSubmarket(s)}>
              {s ?? t.all}
            </button>
          ))}
        </div>
        <span className="dash-meta" role="status">
          {t.shown(rows.length, WINNERS.length)}
        </span>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="winners-list-title">
        <table className="data winners-table">
          <thead>
            <tr>
              {header("project", t.project)}
              <th>{t.product}</th>
              <th>{t.submarket}</th>
              {header("contractedMw", t.contracted)}
              {header("installedMw", t.installed)}
              {header("paid", t.paid)}
              {header("bid", t.bid)}
              {header("capex", t.capex)}
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.code}>
                <td>
                  <span className="winner-project">
                    {w.project}
                    {isExcluded(w) ? (
                      <span className="tag" title={t.excludedNote}>
                        {t.excludedTag}
                      </span>
                    ) : null}
                  </span>
                  <span className="winner-seller">{w.seller}</span>
                </td>
                <td>{w.product}</td>
                <td>
                  {w.submarket} <span className="winner-uf">{w.uf}</span>
                </td>
                <td>{num(w.contractedMw, 1)}</td>
                <td>{num(w.installedMw, 1)}</td>
                <td>{brl(paidPerMw(w))}</td>
                <td>{brl(w.bid)}</td>
                <td>{brl(capexPerMw(w))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function Winners() {
  const { t: all } = useI18n();
  const t = all.winners;
  const drawer = useRef<HTMLDialogElement>(null);
  const total = summarize(null);
  const cells = (s: ProductSummary) => [num(s.projects), num(s.contractedMw, 0), brlShort(s.fixedRevenue), s.medianPaid ? brl(s.medianPaid) : "", s.medianCapex ? brl(s.medianCapex) : ""];
  return (
    <section className="winners" id="winners" aria-labelledby="winners-title">
      <div className="page-head">
        <h1 id="winners-title">{t.title}</h1>
        <p>
          <Rich text={t.lede(WINNERS.length)} tags={{ results: (text) => <Link to="/results">{text}</Link> }} />
        </p>
      </div>
      <div className="banner" style={{ marginTop: 16 }}>
        <Info size={18} aria-hidden="true" />
        <span>
          <span className="banner-title">{t.provisionalTitle}</span> {t.provisional(day(COLLECTED))}
        </span>
      </div>

      <div className="figs">
        <div className="fig">
          <h3>{t.byProduct}</h3>
          <div className="table-scroll" tabIndex={0} role="region" aria-label={t.byProduct}>
            <table className="data">
              <thead>
                <tr className="groups">
                  <th />
                  <th colSpan={3}>{t.totals}</th>
                  <th colSpan={2} className="group-start">
                    {t.medians}
                  </th>
                </tr>
                <tr>
                  <th>{t.product}</th>
                  <th>{t.projects}</th>
                  <th>{t.contractedTotal}</th>
                  <th>{t.revenueYear}</th>
                  <th className="group-start">{t.medianPaid}</th>
                  <th>{t.medianCapex}</th>
                </tr>
              </thead>
              <tbody>
                {PRODUCTS.map((p) => (
                  <tr key={p}>
                    <td>
                      {all.charts.product(p)}
                      <span className="winner-seller">{t.session(SESSIONS[p].auction, day(SESSIONS[p].date))}</span>
                    </td>
                    {cells(summarize(p)).map((cell, i) => (
                      <td key={i} className={i === MEDIANS_FROM ? "group-start" : undefined}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="total">
                  <td>{t.total}</td>
                  {cells(total).map((cell, i) => (
                    <td key={i} className={i === MEDIANS_FROM ? "group-start" : undefined}>
                        {cell}
                      </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <figure className="fig" style={{ margin: 0 }}>
          <div className="fig-head">
            <div>
              <h3>{t.chartTitle}</h3>
              <p className="fig-note">{t.chartNote}</p>
            </div>
          </div>
          <WinnersChart />
        </figure>
      </div>

      <div className="winners-list">
        <button type="button" className="btn btn-secondary" onClick={() => drawer.current?.showModal()}>
          {t.showList(WINNERS.length)}
        </button>
      </div>
      <dialog
        ref={drawer}
        className="drawer"
        aria-labelledby="winners-list-title"
        onClick={(e) => {
          // A click on the dialog itself, not its content, landed on the backdrop.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="drawer-head">
          <h3 id="winners-list-title">{t.listTitle}</h3>
          <button type="button" className="btn btn-quiet drawer-close" aria-label={t.closeList} onClick={() => drawer.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="drawer-body">
          <p className="fig-note">{t.listNote}</p>
          <dl className="product-legend" aria-label={t.productLegend}>
            {PRODUCTS.map((p) => (
              <div key={p}>
                <dt>{all.charts.product(p)}</dt>
                <dd>
                  {t.session(SESSIONS[p].auction, day(SESSIONS[p].date))}: {t.productTerms[p]}
                </dd>
              </div>
            ))}
          </dl>
          <WinnersTable />
        </div>
      </dialog>
    </section>
  );
}
