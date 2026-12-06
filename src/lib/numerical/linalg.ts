/**
 * Basic dense linear algebra helpers (float64).
 */

export function matVec(A: number[][], x: number[]): number[] {
  return A.map((row) => row.reduce((acc, v, j) => acc + v * x[j], 0));
}

export function vecNorm2(v: number[]): number {
  // Scaled to reduce overflow risk.
  const m = Math.max(...v.map((x) => Math.abs(x)), 0);
  if (m === 0 || !Number.isFinite(m)) return m;
  const s = v.reduce((acc, x) => {
    const t = x / m;
    return acc + t * t;
  }, 0);
  return m * Math.sqrt(s);
}

export function vecNormInf(v: number[]): number {
  return Math.max(...v.map((x) => Math.abs(x)), 0);
}

export function matNormInf(A: number[][]): number {
  return Math.max(
    ...A.map((row) => row.reduce((acc, v) => acc + Math.abs(v), 0)),
    0,
  );
}

export function identity(n: number): number[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );
}

/** Relative pivot tolerance based on matrix scale. */
export function pivotTolerance(A: number[][]): number {
  return 1e-12 * Math.max(1, matNormInf(A));
}
