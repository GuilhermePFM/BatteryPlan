import { describe, expect, it } from "vitest";
import { winnersScatter } from "../charts/options";
import { LIGHT } from "../charts/theme";
import { capexPerMw, isExcluded, paidPerMw, summarize, WINNERS } from "./winners";

describe("LRCAP 2026 winners", () => {
  it("lists every project of both sessions", () => {
    expect(summarize("A").projects).toBe(69);
    expect(summarize("B").projects).toBe(24);
    expect(summarize(null).projects).toBe(WINNERS.length);
  });

  it("pays the bid over beta on the contracted power", () => {
    for (const w of WINNERS) expect(paidPerMw(w)).toBeCloseTo(w.bid / w.beta, 0);
  });

  it("leaves only the typing-error bid out", () => {
    const excluded = WINNERS.filter(isExcluded);
    expect(excluded).toHaveLength(1);
    expect(paidPerMw(excluded[0])).toBeLessThan(1);
  });

  it("plots one point per kept winner and the reference", () => {
    const points = WINNERS.filter((w) => !isExcluded(w)).map((w) => ({ ...w, capexPerMw: capexPerMw(w), paidPerMw: paidPerMw(w) }));
    const option = winnersScatter(points, { capexPerMw: 6e6, paidPerMw: 9e5 }, LIGHT) as { series: { data: unknown[] }[] };
    expect(option.series.reduce((n, s) => n + s.data.length, 0)).toBe(WINNERS.length);
  });
});
