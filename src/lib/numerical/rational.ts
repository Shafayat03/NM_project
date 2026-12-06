/**
 * Exact rational arithmetic on arbitrary-precision integers (BigInt).
 *
 * Used to compute the *exact* solution of a system whose coefficients are
 * integers or decimals, giving a trustworthy reference for forward error
 * analysis and for classifying the system (unique / none / infinitely many
 * solutions) without floating-point ambiguity.
 */

export interface Rational {
  /** Numerator (sign carried here). */
  n: bigint;
  /** Denominator, always > 0. */
  d: bigint;
}

function bigAbs(x: bigint): bigint {
  return x < 0n ? -x : x;
}

function gcd(a: bigint, b: bigint): bigint {
  a = bigAbs(a);
  b = bigAbs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1n;
}

/** Builds a normalized rational (reduced fraction, positive denominator). */
export function rat(n: bigint, d: bigint = 1n): Rational {
  if (d === 0n) throw new Error("Division by zero in rational arithmetic");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export const RZERO: Rational = { n: 0n, d: 1n };
export const RONE: Rational = { n: 1n, d: 1n };

export function rAdd(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function rSub(a: Rational, b: Rational): Rational {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function rMul(a: Rational, b: Rational): Rational {
  return rat(a.n * b.n, a.d * b.d);
}

export function rDiv(a: Rational, b: Rational): Rational {
  if (b.n === 0n) throw new Error("Division by zero in rational arithmetic");
  return rat(a.n * b.d, a.d * b.n);
}

export function rNeg(a: Rational): Rational {
  return { n: -a.n, d: a.d };
}

export function rAbs(a: Rational): Rational {
  return { n: bigAbs(a.n), d: a.d };
}

export function rIsZero(a: Rational): boolean {
  return a.n === 0n;
}

export function rEquals(a: Rational, b: Rational): boolean {
  return a.n === b.n && a.d === b.d;
}

export function rToString(a: Rational): string {
  return a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`;
}

/** Converts to a float (precision loss possible only for extreme magnitudes). */
export function rToNumber(a: Rational): number {
  return Number(a.n) / Number(a.d);
}

/**
 * Parses a string into an exact rational. Supported formats:
 *   "3", "-3", "2.5", "-0.25", ".5", "3.", "1/3", "-2/3", "1e-3", "2.5E+2"
 * Returns null when the string is empty or not a valid number.
 */
export function parseRational(s: string): Rational | null {
  const t = s.trim().replace(/\s+/g, "");
  if (!t) return null;

  // Fraction "a/b" where both halves may themselves be decimals.
  if (t.includes("/")) {
    const parts = t.split("/");
    if (parts.length !== 2) return null;
    const a = parseRational(parts[0]);
    const b = parseRational(parts[1]);
    if (!a || !b || rIsZero(b)) return null;
    return rDiv(a, b);
  }

  // Decimal / integer / scientific notation.
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(t);
  if (!m) return null;
  const sign = m[1] === "-" ? -1n : 1n;
  const intPart = m[2] ?? "";
  const fracPart = m[3] ?? "";
  const expPart = m[4];
  if (!intPart && !fracPart) return null;

  if (expPart !== undefined) {
    const e = Number.parseInt(expPart, 10);
    if (!Number.isFinite(e)) return null;
    // Guard against absurd exponents that would explode BigInt allocation
    // (anything beyond the double range can never produce a finite float).
    if (Math.abs(e) > 307) return null;
  }

  let num = BigInt((intPart || "0") + fracPart) * sign;
  let den = 10n ** BigInt(fracPart.length);
  if (expPart !== undefined) {
    const e = Number.parseInt(expPart, 10);
    if (!Number.isFinite(e)) return null;
    if (e >= 0) {
      num *= 10n ** BigInt(e);
    } else {
      den *= 10n ** BigInt(-e);
    }
  }
  return rat(num, den);
}

/**
 * Solves the square system Ax = b exactly over the rationals using
 * Gaussian elimination in echelon form.
 */
export type ExactResult =
  | { type: "unique"; x: Rational[]; rankA: number }
  | { type: "no-solution"; rankA: number; rankAug: number }
  | {
      type: "infinite";
      particular: Rational[];
      freeVars: number[];
      rankA: number;
    };

export function exactSolve(A: Rational[][], b: Rational[]): ExactResult | null {
  const n = b.length;
  if (A.length !== n) return null;

  // Build the augmented matrix and run forward elimination (echelon form).
  const M: Rational[][] = A.map((row, i) => [...row, b[i]]);
  const pivotRows: Array<{ row: number; col: number }> = [];
  let pivotRow = 0;

  for (let col = 0; col < n && pivotRow < n; col++) {
    let p = -1;
    for (let i = pivotRow; i < n; i++) {
      if (!rIsZero(M[i][col])) {
        p = i;
        break;
      }
    }
    if (p === -1) continue; // No pivot in this column -> free variable.
    if (p !== pivotRow) {
      const tmp = M[pivotRow];
      M[pivotRow] = M[p];
      M[p] = tmp;
    }
    for (let i = pivotRow + 1; i < n; i++) {
      if (rIsZero(M[i][col])) continue;
      const factor = rDiv(M[i][col], M[pivotRow][col]);
      for (let j = col; j <= n; j++) {
        M[i][j] = rSub(M[i][j], rMul(factor, M[pivotRow][j]));
      }
    }
    pivotRows.push({ row: pivotRow, col });
    pivotRow++;
  }

  const rankA = pivotRows.length;

  // Inconsistency check: rows with all-zero coefficients but nonzero b.
  for (let i = rankA; i < n; i++) {
    if (!rIsZero(M[i][n])) {
      return { type: "no-solution", rankA, rankAug: rankA + 1 };
    }
  }

  if (rankA === n) {
    // Unique solution via exact back substitution.
    const x: Rational[] = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = RZERO;
      for (let j = i + 1; j < n; j++) {
        if (!rIsZero(M[i][j])) s = rAdd(s, rMul(M[i][j], x[j]));
      }
      x[i] = rDiv(rSub(M[i][n], s), M[i][i]);
    }
    return { type: "unique", x, rankA: n };
  }

  // Infinitely many solutions: particular solution with free vars = 0.
  const x: Rational[] = new Array(n).fill(RZERO);
  for (let i = pivotRows.length - 1; i >= 0; i--) {
    const { row, col } = pivotRows[i];
    let s = RZERO;
    for (let j = col + 1; j < n; j++) {
      if (!rIsZero(M[row][j]) && !rIsZero(x[j])) {
        s = rAdd(s, rMul(M[row][j], x[j]));
      }
    }
    x[col] = rDiv(rSub(M[row][n], s), M[row][col]);
  }
  const pivotCols = new Set(pivotRows.map((p) => p.col));
  const freeVars: number[] = [];
  for (let c = 0; c < n; c++) {
    if (!pivotCols.has(c)) freeVars.push(c + 1); // 1-based
  }
  return { type: "infinite", particular: x, freeVars, rankA };
}
