# LRCAP 2026 storage auction results

CCEE's "resumo por vendedor" of the two sessions, saved from the browser on
2026-12-13 because the CCEE site refuses scripted downloads. The result is
**provisional**: CCEE marks it as subject to change by ANEEL's habilitação.

| File | Session | SHA-256 |
| --- | --- | --- |
| [`resumo_vendedor_6LRCAP.pdf`](https://www.ccee.org.br/documents/80415/37727269/resumo_vendedor_6LRCAP.pdf/970f7630-51f3-a7f7-6602-a67205b19cae) | Leilão 5/2026, product A (nacional), 02/12/2026, 69 projects | `8e6325c57dbaacc3bd86b6378ab3ebd421d5d8db3919a69188c5208c62eb9917` |
| [`resumo_vendedor_7LRCAP.pdf`](https://www.ccee.org.br/documents/80415/37727269/resumo_vendedor_7LRCAP.pdf/2e0bd307-e604-49c2-6eb9-19017d9f11cb) | Leilão 6/2026, product B (amplo), 04/12/2026, 24 projects | `3df9df3fa5432c4422cd330cef9a1979945862dfc953e5f39af0aba11b9807cd` |

CCEE numbers the sessions as the 6th and 7th LRCAP; ANEEL calls them Leilão
5/2026 and 6/2026.

## `winners.csv`

One row per winning project, rebuilt with `uv run scripts/build_lrcap_result_csv.py`.
The script checks the row count and every summed column against the "Total Geral"
footer of each PDF before writing. It also writes
`web/src/finance/lrcap-winners.json`, the P10, median and P90 per product of the
paid fixed revenue and of the declared investment per contracted MW, which the
investment form offers as references, and `web/src/auction/lrcap-2026.json`, the
per-project list the results page shows.

- `bid_brl_mw_year` is CCEE's `Pdisp`, the **classification price** after the
  locational parameter `beta`. The fixed revenue actually paid is
  `fixed_revenue_brl_year = bid × contracted_mw / beta`, which holds on every row.
  With `beta = 0.90` the paid price is 11% above `Pdisp`, so the "preço médio"
  CCEE reports (R$ 817,035.79 for A, R$ 738,168.36 for B) understates revenue.
  The model's fixed revenue input is the paid price, `fixed_revenue_brl_year / contracted_mw`.
- `investment_brl` is the investment **declared** by the bidder, not an audited cost.
- `installed_mw` is above `contracted_mw` on every row: the bidders overbuild.
- *Íons de Pirapora 01* (Consórcio EEM, product B) bid R$ 0.03/MW-year, a fixed
  revenue of R$ 1.00 a year; the press reports it as a typing error. Leave it out
  of any average.
