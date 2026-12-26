import { useState, type InputHTMLAttributes } from "react";
import { isDecimal, looksGrouped, toNumber } from "../lib/decimal";
import { num } from "../lib/format";

/** How many decimals the text was typed with, so formatting never rounds it. */
function decimalsOf(text: string): number {
  const match = /[.,](\d*)$/.exec(text.trim());
  return match ? match[1].length : 0;
}

/**
 * A number field that shows "6.070.000" while it rests and the raw "6070000"
 * while it is edited. Only a plain number is formatted: anything else, an
 * error included, shows exactly as typed.
 */
export function NumberInput({ value, onChange, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & { value: string; onChange: (value: string) => void }) {
  const [editing, setEditing] = useState(false);
  const plain = isDecimal(value) && !looksGrouped(value);
  const shown = editing || !plain ? value : num(toNumber(value), decimalsOf(value));
  return (
    <input
      {...rest}
      type="text"
      value={shown}
      onFocus={(e) => {
        setEditing(true);
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        setEditing(false);
        rest.onBlur?.(e);
      }}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
