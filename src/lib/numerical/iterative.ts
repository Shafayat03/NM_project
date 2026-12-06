/**
 * Iterative methods: Jacobi and Gauss-Seidel, with full iteration history
 * for convergence visualization.
 */

import { vecNormInf } from "./linalg";
import type { IterationRecord, SolveStatus } from "./types";

export interface IterativeOptions {
  x0: number[];
  tolerance: number;
  maxIterations: number;
  /** Exact solution (float) for computing the true error, when available. */
  exactX: number[] | null;
}

export interface IterativeResult {
  status: SolveStatus;
  message: string;
  solution: number[] | null;
  iterations: IterationRecord[];
  convergenceFactor: number | null;
}

function zeroDiagonal(A: number[][]): boolean {
  return A.some((row, i) => Math.abs(row[i]) < 1e-15);
}

function record(
  k: number,
  x: number[],
  prev: number[] | null,
  exactX: number[] | null,
): IterationRecord {
  return {
    k,
    x: [...x],
    stepError: prev ? vecNormInf(x.map((v, i) => v - prev[i])) : null,
    trueError: exactX
      ? vecNormInf(x.map((v, i) => v - exactX[i]))
      : null,
  };
}

/**
 * Estimates the asymptotic convergence factor from the ratio of successive
 * step errors (averaged over the last few iterations).
 */
function convergenceFactor(iterations: IterationRecord[]): number | null {
  const ratios: number[] = [];
  for (let i = iterations.length - 1; i >= 1 && ratios.length < 5; i--) {
    const a = iterations[i].stepError;
    const b = iterations[i - 1].stepError;
    if (a !== null && b !== null && b > 0 && a >= 0) {
      const r = a / b;
      if (Number.isFinite(r) && r > 0) ratios.push(r);
    }
  }
  if (ratios.length < 2) return null;
  return ratios.reduce((acc, r) => acc + r, 0) / ratios.length;
}

function divergenceCheck(stepError: number): boolean {
  return !Number.isFinite(stepError) || stepError > 1e12;
}

/**
 * Jacobi: x_i^(k+1) = (b_i - sum_{j != i} a_ij * x_j^(k)) / a_ii
 */
export function solveJacobi(
  A: number[][],
  b: number[],
  opts: IterativeOptions,
): IterativeResult {
  const n = b.length;
  if (zeroDiagonal(A)) {
    return {
      status: "zero-diagonal",
      message:
        "The diagonal of A contains a zero entry, so Jacobi iteration cannot start. Reorder the equations or pick a direct method.",
      solution: null,
      iterations: [],
      convergenceFactor: null,
    };
  }

  const x = [...opts.x0];
  const iterations: IterationRecord[] = [record(0, x, null, opts.exactX)];
  let status: SolveStatus = "max-iterations";
  let message = "";

  for (let k = 1; k <= opts.maxIterations; k++) {
    const xNew = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) {
        if (j !== i) s += A[i][j] * x[j];
      }
      xNew[i] = (b[i] - s) / A[i][i];
    }
    const stepError = vecNormInf(xNew.map((v, i) => v - x[i]));
    const prev = [...x]; // Copy BEFORE mutating x with the new iterate.
    x.splice(0, n, ...xNew);
    iterations.push(record(k, xNew, prev, opts.exactX));

    if (stepError <= opts.tolerance) {
      status = "converged";
      message = `Jacobi converged after ${k} iteration${k === 1 ? "" : "s"} (step error ${stepError.toExponential(3)} <= tolerance ${opts.tolerance.toExponential(3)}).`;
      break;
    }
    if (divergenceCheck(stepError)) {
      status = "diverged";
      message = `Jacobi diverged at iteration ${k}: the step error grew beyond 1e12. The system is likely not diagonally dominant and the iteration matrix has spectral radius >= 1.`;
      break;
    }
    if (k === opts.maxIterations) {
      status = "max-iterations";
      message = `Jacobi reached the maximum of ${opts.maxIterations} iterations without meeting the tolerance (last step error ${stepError.toExponential(3)}).`;
    }
  }

  return {
    status,
    message,
    solution: x,
    iterations,
    convergenceFactor: convergenceFactor(iterations),
  };
}

/**
 * Gauss-Seidel: uses the newest component values inside the same sweep.
 * x_i^(k+1) = (b_i - sum_{j<i} a_ij * x_j^(k+1) - sum_{j>i} a_ij * x_j^(k)) / a_ii
 */
export function solveGaussSeidel(
  A: number[][],
  b: number[],
  opts: IterativeOptions,
): IterativeResult {
  const n = b.length;
  if (zeroDiagonal(A)) {
    return {
      status: "zero-diagonal",
      message:
        "The diagonal of A contains a zero entry, so Gauss-Seidel iteration cannot start. Reorder the equations or pick a direct method.",
      solution: null,
      iterations: [],
      convergenceFactor: null,
    };
  }

  const x = [...opts.x0];
  const iterations: IterationRecord[] = [record(0, x, null, opts.exactX)];
  let status: SolveStatus = "max-iterations";
  let message = "";

  for (let k = 1; k <= opts.maxIterations; k++) {
    const before = [...x];
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) {
        if (j < i) s += A[i][j] * x[j]; // already updated this sweep
        else if (j > i) s += A[i][j] * x[j]; // values from previous sweep
      }
      x[i] = (b[i] - s) / A[i][i];
    }
    const stepError = vecNormInf(x.map((v, i) => v - before[i]));
    iterations.push(record(k, x, before, opts.exactX));

    if (stepError <= opts.tolerance) {
      status = "converged";
      message = `Gauss-Seidel converged after ${k} iteration${k === 1 ? "" : "s"} (step error ${stepError.toExponential(3)} <= tolerance ${opts.tolerance.toExponential(3)}).`;
      break;
    }
    if (divergenceCheck(stepError)) {
      status = "diverged";
      message = `Gauss-Seidel diverged at iteration ${k}: the step error grew beyond 1e12. The system is likely not diagonally dominant and the iteration matrix has spectral radius >= 1.`;
      break;
    }
    if (k === opts.maxIterations) {
      status = "max-iterations";
      message = `Gauss-Seidel reached the maximum of ${opts.maxIterations} iterations without meeting the tolerance (last step error ${stepError.toExponential(3)}).`;
    }
  }

  return {
    status,
    message,
    solution: x,
    iterations,
    convergenceFactor: convergenceFactor(iterations),
  };
}
