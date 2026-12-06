/**
 * Number formatting helpers shared by the solver backend and the UI.
 */

/**
 * Formats a number for display: compact fixed notation with `digits`
 * significant figures, falling back to exponential notation for very
 * large/small magnitudes.
 */
export function fmt(x: number, digits = 6): string {
  if (Number.isNaN(x)) return "NaN";
  if (!Number.isFinite(x)) return x > 0 ? "\u221E" : "-\u221E";
  if (x === 0) return "0";
  const p = parseFloat(x.toPrecision(digits));
  return p.toString();
}

/** Formats a number in fixed notation with a fixed number of decimals (no exponent). */
export function fmtFixed(x: number, decimals = 6): string {
  if (!Number.isFinite(x)) return fmt(x);
  if (Math.abs(x) < 5e-7 && Math.abs(x) > 0) return x.toExponential(2);
  let s = x.toFixed(decimals);
  if (Object.is(parseFloat(s), -0)) s = parseFloat(s).toFixed(decimals);
  return s;
}

/** Compact exponential formatting for chart ticks, e.g. 1e-8. */
export function fmtExp(x: number): string {
  if (x === 0) return "0";
  const e = x.toExponential(0);
  return e.replace("e+", "e").replace("e-", "e-");
}

const SUBS = "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089";

/** Returns the unicode subscript string for a non-negative integer, e.g. sub(12) = "12" in subscript digits. */
export function sub(i: number): string {
  return String(i)
    .split("")
    .map((ch) => SUBS[Number(ch)])
    .join("");
}

/** Clamps a number into [lo, hi]. */
export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Parses a display string into a finite number. Accepts plain decimals and
 * fractions like "3/4". Returns null when the value cannot be parsed.
 */
export function parseNumeric(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  if (Number.isFinite(n)) return n;
  if (t.includes("/")) {
    const parts = t.split("/");
    if (parts.length !== 2) return null;
    const a = Number(parts[0].trim());
    const b = Number(parts[1].trim());
    if (Number.isFinite(a) && Number.isFinite(b) && b !== 0) return a / b;
  }
  return null;
}
