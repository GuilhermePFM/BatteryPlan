// The LRCAP 2026 storage auction winners, one entry per project, written by
// scripts/build_lrcap_result_csv.py from CCEE's seller summaries.
import type { Product } from "../finance/defaults";
import summary from "../finance/lrcap-winners.json";
import list from "./lrcap-2026.json";

export interface Winner {
  product: Product;
  seller: string;
  project: string;
  code: string;
  submarket: string;
  uf: string;
  installedMw: number;
  contractedMw: number;
  /** Declared by the bidder, not audited. */
  investment: number;
  /** CCEE's Pdisp, the classification price after beta. */
  bid: number;
  beta: number;
  /** What is actually paid: bid × contracted MW / beta. */
  fixedRevenue: number;
}

export const WINNERS = list as Winner[];

/** Left out of every statistic: Íons de Pirapora 01 bid BRL 0.03/MW-year, a typing error. */
const EXCLUDED = new Set(summary.excluded);
export const isExcluded = (w: Winner) => EXCLUDED.has(w.code);

export const paidPerMw = (w: Winner) => w.fixedRevenue / w.contractedMw;
export const capexPerMw = (w: Winner) => w.investment / w.contractedMw;

/** The auction and session of each product (Editais 5/2026 and 6/2026). */
export const SESSIONS: Record<Product, { auction: string; date: string }> = {
  A: { auction: "5/2026", date: "2026-12-02" },
  B: { auction: "6/2026", date: "2026-12-04" },
};

/** The date the CCEE summaries were saved; the result is provisional until ANEEL's habilitação. */
export const COLLECTED = "2026-12-13";

export interface ProductSummary {
  projects: number;
  contractedMw: number;
  fixedRevenue: number;
  /** Medians without the excluded bid, the same the financial form starts from. */
  medianPaid: number | null;
  medianCapex: number | null;
}

export function summarize(product: Product | null): ProductSummary {
  const rows = product ? WINNERS.filter((w) => w.product === product) : WINNERS;
  return {
    projects: rows.length,
    contractedMw: rows.reduce((sum, w) => sum + w.contractedMw, 0),
    fixedRevenue: rows.reduce((sum, w) => sum + w.fixedRevenue, 0),
    medianPaid: product ? summary[product].fixedRevenue.p50 : null,
    medianCapex: product ? summary[product].capexPerMw.p50 : null,
  };
}

export const SUBMARKETS = [...new Set(WINNERS.map((w) => w.submarket))];
