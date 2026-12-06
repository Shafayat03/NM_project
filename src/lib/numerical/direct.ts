/**
 * Direct methods: Gaussian elimination with partial pivoting,
 * Gauss-Jordan elimination (RREF) and the Matrix Inversion method.
 * Every method records full step-by-step snapshots for visualization.
 */

import { fmt } from "./format";
import { pivotTolerance } from "./linalg";
import type { MatrixSnapshot, SolveStep, SolveStatus } from "./types";

export interface DirectResult {
  status: SolveStatus;
  message: string;
  solution: number[] | null;
  steps: SolveStep[];
  inverse?: number[][];
}

function snap(
  M: number[][],
  extra: Partial<MatrixSnapshot> = {},
): MatrixSnapshot {
  return { matrix: M.map((row) => row.map((v) => fmt(v, 6))), ...extra };
}

const SUB = (i: number) => {
  const SUBS = "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089";
  return String(i)
    .split("")
    .map((ch) => SUBS[Number(ch)])
    .join("");
};

/**
 * Gaussian elimination with partial pivoting on [A|b].
 */
export function solveGaussian(A: number[][], b: number[]): DirectResult {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  const steps: SolveStep[] = [];
  const eps = pivotTolerance(A);

  steps.push({
    kind: "init",
    title: "Augmented matrix",
    description: `Start from the augmented matrix [A|b] with n = ${n} unknowns.`,
    detail: "Partial pivoting will select the largest |entry| in each column.",
    snapshot: snap(M, { dividers: [n - 1] }),
  });

  for (let k = 0; k < n; k++) {
    // Partial pivoting: find the largest |entry| in column k at/below row k.
    let p = k;
    for (let i = k + 1; i < n; i++) {
      if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    }
    if (Math.abs(M[p][k]) < eps) {
      steps.push({
        kind: "result",
        title: "Singular matrix",
        description: `Column ${k + 1} has no usable pivot (all entries below row ${k + 1} are effectively zero). Gaussian elimination stops: A is singular, so the system does not have a unique solution.`,
        snapshot: snap(M, { dividers: [n - 1] }),
      });
      return {
        status: "singular",
        message:
          "Matrix A is singular - no unique solution. See the Gauss-Jordan or exact classification for the system type.",
        solution: null,
        steps,
      };
    }
    if (p !== k) {
      const tmp = M[k];
      M[k] = M[p];
      M[p] = tmp;
      steps.push({
        kind: "pivot",
        title: "Partial pivoting",
        description: `R${k + 1} \u2194 R${p + 1} - swapped in the row with the largest |entry| (${fmt(Math.abs(M[k][k]), 6)}) in column ${k + 1}.`,
        detail: `Pivot a${SUB(k + 1)}${SUB(k + 1)} = ${fmt(M[k][k], 6)}`,
        snapshot: snap(M, {
          pivot: { row: k, col: k },
          changedRows: [k, p],
          dividers: [n - 1],
        }),
      });
    }

    for (let i = k + 1; i < n; i++) {
      const m = M[i][k] / M[k][k];
      const original = M[i][k];
      for (let j = k; j <= n; j++) {
        M[i][j] -= m * M[k][j];
      }
      if (Math.abs(m) < 1e-15) continue; // Negligible - no step shown.
      steps.push({
        kind: "eliminate",
        title: `Eliminate below pivot ${SUB(k + 1)}${SUB(k + 1)}`,
        description: `R${i + 1} \u2190 R${i + 1} - (${fmt(m, 6)})\u00B7R${k + 1}`,
        detail: `m = a${SUB(i + 1)}${SUB(k + 1)} / a${SUB(k + 1)}${SUB(k + 1)} = ${fmt(original, 6)} / ${fmt(M[k][k], 6)} = ${fmt(m, 6)}`,
        snapshot: snap(M, {
          pivot: { row: k, col: k },
          changedRows: [i],
          refRow: k,
          dividers: [n - 1],
        }),
      });
    }
  }

  // Back substitution.
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = 0;
    const terms: string[] = [];
    const products: string[] = [];
    for (let j = i + 1; j < n; j++) {
      if (M[i][j] !== 0) {
        s += M[i][j] * x[j];
        terms.push(`${fmt(M[i][j], 6)}\u00B7x${SUB(j + 1)}`);
        products.push(`${fmt(M[i][j], 6)}\u00B7x${SUB(j + 1)} = ${fmt(M[i][j] * x[j], 6)}`);
      }
    }
    x[i] = (M[i][n] - s) / M[i][i];
    steps.push({
      kind: "back-substitute",
      title: `Back substitution for x${SUB(i + 1)}`,
      description: `x${SUB(i + 1)} = ( ${fmt(M[i][n], 6)}${terms.length ? " - " + terms.join(" - ") : ""} ) / ${fmt(M[i][i], 6)} = ${fmt(x[i], 8)}`,
      detail: products.length
        ? `Substituted known values: ${products.join(", ")}`
        : "Start from the last equation: it contains only the last unknown.",
      snapshot: snap(M, {
        pivot: { row: i, col: i },
        dividers: [n - 1],
      }),
    });
  }

  steps.push({
    kind: "result",
    title: "Solution",
    description: `x = ( ${x.map((v) => fmt(v, 8)).join(", ")} )`,
    detail: "Upper triangular form reached; back substitution complete.",
    snapshot: snap(M, { dividers: [n - 1] }),
  });

  return {
    status: "solved",
    message: "Gaussian elimination with partial pivoting solved the system.",
    solution: x,
    steps,
  };
}

interface RrefOutcome {
  status: SolveStatus;
  message: string;
  solution: number[] | null;
  steps: SolveStep[];
  pivotCols: number[];
}

/**
 * Shared Gauss-Jordan reduction to RREF (used for solving and inverting).
 * When `augmented` is false the right block [I] is treated as part of the
 * working matrix (used by inversion) - pivot search/elimination only covers
 * the first n columns.
 */
function gaussJordanReduce(
  M: number[][],
  n: number,
  width: number,
  dividers: number[],
  isSolve: boolean,
): RrefOutcome {
  const steps: SolveStep[] = [];
  const eps = pivotTolerance(
    M.map((row) => row.slice(0, n)),
  );
  const pivotCols: number[] = [];
  let pivotRow = 0;

  steps.push({
    kind: "init",
    title: isSolve ? "Augmented matrix" : "Extended matrix [A|I]",
    description: isSolve
      ? `Start from the augmented matrix [A|b] with n = ${n} unknowns.`
      : "Attach the identity matrix: [A|I]. Row operations will transform A into I while I becomes A\u207B\u00B9.",
    snapshot: snap(M, { dividers }),
  });

  for (let col = 0; col < n && pivotRow < n; col++) {
    // Partial pivoting within the remaining rows.
    let p = pivotRow;
    for (let i = pivotRow + 1; i < n; i++) {
      if (Math.abs(M[i][col]) > Math.abs(M[p][col])) p = i;
    }
    if (Math.abs(M[p][col]) < eps) continue; // free variable column

    if (p !== pivotRow) {
      const tmp = M[pivotRow];
      M[pivotRow] = M[p];
      M[p] = tmp;
      steps.push({
        kind: "pivot",
        title: "Row swap (partial pivoting)",
        description: `R${pivotRow + 1} \u2194 R${p + 1} - largest |entry| in column ${col + 1} is ${fmt(Math.abs(M[pivotRow][col]), 6)}.`,
        snapshot: snap(M, {
          pivot: { row: pivotRow, col },
          changedRows: [pivotRow, p],
          dividers,
        }),
      });
    }

    // Scale pivot row to 1.
    const pivotVal = M[pivotRow][col];
    if (pivotVal !== 1) {
      for (let j = 0; j < width; j++) M[pivotRow][j] /= pivotVal;
      steps.push({
        kind: "scale",
        title: "Normalize pivot row",
        description: `R${pivotRow + 1} \u2190 R${pivotRow + 1} / ${fmt(pivotVal, 6)} - makes the pivot entry 1.`,
        snapshot: snap(M, {
          pivot: { row: pivotRow, col },
          changedRows: [pivotRow],
          dividers,
        }),
      });
    }

    // Eliminate the column everywhere except the pivot row.
    for (let i = 0; i < n; i++) {
      if (i === pivotRow) continue;
      const m = M[i][col];
      for (let j = 0; j < width; j++) M[i][j] -= m * M[pivotRow][j];
      if (Math.abs(m) < 1e-15) continue; // Negligible - no step shown.
      steps.push({
        kind: "eliminate",
        title: `Clear column ${col + 1} in row ${i + 1}`,
        description: `R${i + 1} \u2190 R${i + 1} - (${fmt(m, 6)})\u00B7R${pivotRow + 1}`,
        detail: `multiplier m = a${SUB(i + 1)}${SUB(col + 1)} = ${fmt(m, 6)}`,
        snapshot: snap(M, {
          pivot: { row: pivotRow, col },
          changedRows: [i],
          refRow: pivotRow,
          dividers,
        }),
      });
    }

    pivotCols.push(col);
    pivotRow++;
  }

  return { status: "solved", message: "", solution: null, steps, pivotCols };
}

/**
 * Gauss-Jordan elimination: reduces [A|b] to RREF and classifies the system
 * (unique / none / infinitely many solutions).
 */
export function solveGaussJordan(A: number[][], b: number[]): DirectResult {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  const dividers = [n - 1];
  const outcome = gaussJordanReduce(M, n, n + 1, dividers, true);
  const steps = outcome.steps;

  // Check consistency: rows beyond the pivot rows are all-zero coefficient rows.
  for (let i = outcome.pivotCols.length; i < n; i++) {
    if (Math.abs(M[i][n]) > 1e-9) {
      steps.push({
        kind: "result",
        title: "Inconsistent system",
        description: `Row ${i + 1} reads 0 = ${fmt(M[i][n], 6)}, which is impossible. The system has no solution (rank(A) = ${outcome.pivotCols.length} < rank([A|b])).`,
        snapshot: snap(M, { changedRows: [i], dividers }),
      });
      return {
        status: "no-solution",
        message: `Gauss-Jordan found an inconsistent row: the system has no solution (rank(A) = ${outcome.pivotCols.length}, rank([A|b]) = ${outcome.pivotCols.length + 1}).`,
        solution: null,
        steps,
      };
    }
  }

  if (outcome.pivotCols.length < n) {
    // Infinitely many solutions - particular solution with free vars = 0.
    const x = new Array<number>(n).fill(0);
    outcome.pivotCols.forEach((col, row) => {
      x[col] = M[row][n];
    });
    const free = [] as number[];
    for (let c = 0; c < n; c++) {
      if (!outcome.pivotCols.includes(c)) free.push(c + 1);
    }
    steps.push({
      kind: "result",
      title: "Infinitely many solutions",
      description: `RREF has ${outcome.pivotCols.length} pivot column(s) but n = ${n}, so ${free.length} free variable(s) remain (x${SUB(free[0])}${free.length > 1 ? "..x" + SUB(free[free.length - 1]) : ""}). Setting free variables to 0 gives the particular solution x = ( ${x.map((v) => fmt(v, 6)).join(", ")} ).`,
      snapshot: snap(M, { dividers }),
    });
    return {
      status: "infinite-solutions",
      message: `rank(A) = rank([A|b]) = ${outcome.pivotCols.length} < ${n}: infinitely many solutions. A particular solution (free variables = 0) is shown.`,
      solution: x,
      steps,
    };
  }

  const x = M.map((row) => row[n]);
  steps.push({
    kind: "result",
    title: "Solution from RREF",
    description: `The coefficient block is now the identity, so x = ( ${x.map((v) => fmt(v, 8)).join(", ")} ).`,
    detail: "RREF reached: [I|b] and the right block is the solution.",
    snapshot: snap(M, { dividers }),
  });
  return {
    status: "solved",
    message: "Gauss-Jordan elimination reached reduced row echelon form.",
    solution: x,
    steps,
  };
}

/**
 * Matrix inversion method: reduce [A|I] to [I|A^-1], then x = A^-1 b.
 */
export function solveInversion(A: number[][], b: number[]): DirectResult {
  const n = b.length;
  const I = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );
  const M = A.map((row, i) => [...row, ...I[i]]);
  const dividers = [n - 1];
  const outcome = gaussJordanReduce(M, n, 2 * n, dividers, false);
  const steps = outcome.steps;

  if (outcome.pivotCols.length < n) {
    steps.push({
      kind: "result",
      title: "Singular matrix",
      description: `Only ${outcome.pivotCols.length} of ${n} columns could be pivoted, so A is singular and A\u207B\u00B9 does not exist.`,
      snapshot: snap(M, { dividers }),
    });
    return {
      status: "singular",
      message:
        "A is singular: the Matrix Inversion method cannot be applied (det(A) = 0).",
      solution: null,
      steps,
    };
  }

  const inverse = M.map((row) => row.slice(n));
  steps.push({
    kind: "result",
    title: "Inverse obtained",
    description: `A is now the identity, so the right block is A\u207B\u00B9.`,
    snapshot: snap(M, { dividers }),
  });

  // x = A^-1 * b, one equation per component.
  const x = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    const terms: string[] = [];
    for (let j = 0; j < n; j++) {
      s += inverse[i][j] * b[j];
      terms.push(`(${fmt(inverse[i][j], 6)})\u00B7${fmt(b[j], 6)}`);
    }
    x[i] = s;
    steps.push({
      kind: "multiply",
      title: `Compute x${SUB(i + 1)} = A\u207B\u00B9 row ${i + 1} \u00B7 b`,
      description: `x${SUB(i + 1)} = ${terms.join(" + ")} = ${fmt(x[i], 8)}`,
      detail: "Each component of x is a weighted sum of the constants b.",
      snapshot: snap(M, {
        refRow: i,
        changedRows: [i],
        dividers,
      }),
    });
  }

  steps.push({
    kind: "result",
    title: "Solution",
    description: `x = A\u207B\u00B9b = ( ${x.map((v) => fmt(v, 8)).join(", ")} )`,
    snapshot: snap(M, { dividers }),
  });

  return {
    status: "solved",
    message: "Matrix inversion method solved the system via x = A\u207B\u00B9b.",
    solution: x,
    steps,
    inverse,
  };
}

/**
 * Silent Gauss-Jordan inversion used by the condition-number estimate.
 */
export function invertGaussJordan(
  A: number[][],
): { inverse: number[][] } | { singular: true } {
  const n = A.length;
  const I = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );
  const M = A.map((row, i) => [...row, ...I[i]]);
  const eps = pivotTolerance(A);
  let pivotRow = 0;
  for (let col = 0; col < n && pivotRow < n; col++) {
    let p = pivotRow;
    for (let i = pivotRow + 1; i < n; i++) {
      if (Math.abs(M[i][col]) > Math.abs(M[p][col])) p = i;
    }
    if (Math.abs(M[p][col]) < eps) return { singular: true };
    if (p !== pivotRow) {
      const tmp = M[pivotRow];
      M[pivotRow] = M[p];
      M[p] = tmp;
    }
    const pv = M[pivotRow][col];
    for (let j = 0; j < 2 * n; j++) M[pivotRow][j] /= pv;
    for (let i = 0; i < n; i++) {
      if (i === pivotRow) continue;
      const m = M[i][col];
      if (m === 0) continue;
      for (let j = 0; j < 2 * n; j++) M[i][j] -= m * M[pivotRow][j];
    }
    pivotRow++;
  }
  return { inverse: M.map((row) => row.slice(n)) };
}
