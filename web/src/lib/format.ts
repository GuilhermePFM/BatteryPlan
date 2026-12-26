// Number formatting for the page. Every formatter takes null (an undefined
// ratio, a day with nothing traded) and prints "n/a" rather than NaN. Digits and
// month names follow the active language; the units never change. A no-break
// space follows "R$", so a narrow column never leaves the sign alone on a line.
import { intlLocale, messages } from "../i18n";

const na = () => messages().common.na;

type N = number | null | undefined;

const ok = (value: N): value is number => typeof value === "number" && Number.isFinite(value);

export function brl(value: N, digits = 0): string {
  if (!ok(value)) return na();
  const sign = value < 0 ? "-" : "";
  return `${sign}R$\u00a0${Math.abs(value).toLocaleString(intlLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/**
 * Totals, axes and tight tiles: R$ 160.0m, R$ 1.2bn, R$ 34k. Millions and
 * billions keep one decimal always, so a column of totals lines up. Amounts
 * per MW are not totals: they take brl, in full.
 */
export function brlShort(value: N): string {
  if (!ok(value)) return na();
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  const scale = messages().common.scale;
  const fixed = (v: number, digits: number) => v.toLocaleString(intlLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (abs >= 1e9) return `${sign}R$\u00a0${fixed(abs / 1e9, 1)}\u00a0${scale.billion}`;
  if (abs >= 1e6) return `${sign}R$\u00a0${fixed(abs / 1e6, 1)}\u00a0${scale.million}`;
  if (abs >= 1e3) return `${sign}R$\u00a0${fixed(abs / 1e3, 0)}\u00a0${scale.thousand}`;
  return `${sign}R$\u00a0${fixed(abs, 0)}`;
}

export function num(value: N, digits = 0): string {
  if (!ok(value)) return na();
  return value.toLocaleString(intlLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function pct(value: N, digits = 1): string {
  if (!ok(value)) return na();
  return `${(value * 100).toLocaleString(intlLocale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}

export function ratio(value: N, digits = 2): string {
  return ok(value) ? `${num(value, digits)}×` : na();
}

/** 2025-03-04 to "4 Mar 2025". */
export function day(iso: string | null | undefined): string {
  if (!iso) return na();
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${messages().common.months[m - 1]} ${y}`;
}

export function monthLabel(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return `${messages().common.months[m - 1]} ${y}`;
}

export function quarterLabel(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return `${messages().common.quarter}${Math.floor((m - 1) / 3) + 1} ${y}`;
}

/** 7.5 to "07:30". */
export function hourLabel(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function duration(seconds: N): string {
  if (!ok(seconds)) return na();
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${s % 60} s`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
