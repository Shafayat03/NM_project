/**
 * Error analysis and validation: residuals, forward/backward error,
 * condition estimation, diagonal dominance and system classification.
 */

import { invertGaussJordan } from "./direct";
import { matNormInf, matVec, vecNorm2 } from "./linalg";
import type {
  DiagonalDominance,
  ErrorAnalysis,
  ExactInfo,
} from "./types";
import type { ExactResult } from "./rational";
import { rToNumber } from "./rational";

function diagonalDominance(A: number[][]): DiagonalDominance {
  let strict = true;
  let weak = true;
  for (let i = 0; i < A.length; i++) {
    const off = A[i].reduce((acc, v, j) => (j === i ? acc : acc + Math.abs(v)), 0);
    const d = Math.abs(A[i][i]);
    if (!(d > off)) strict = false;
    if (!(d >= off)) weak = false;
  }
  if (strict) {
    return {
      level: "strict",
      description:
        "Every diagonal entry strictly exceeds the sum of the other entries in its row.",
    };
  }
  if (weak) {
    return {
      level: "weak",
      description:
        "Every diagonal entry is at least as large as the sum of the others (weak dominance).",
    };
  }
  return {
    level: "none",
    description:
      "At least one diagonal entry is smaller than the sum of the other entries in its row.",
  };
}

export function buildExactInfo(
  exact: ExactResult,
  n: number,
): ExactInfo {
  if (exact.type === "unique") {
    const decimals = exact.x.map(rToNumber);
    const allFinite = decimals.every((v) => Number.isFinite(v));
    return {
      type: "unique",
      solution: exact.x.map((r) => r.d === 1n ? r.n.toString() : `${r.n}/${r.d}`),
      decimalSolution: allFinite ? decimals : null,
      particular: null,
      particularDecimal: null,
      freeVariables: [],
      rankA: n,
      rankAug: n,
    };
  }
  if (exact.type === "no-solution") {
    return {
      type: "no-solution",
      solution: null,
      decimalSolution: null,
      particular: null,
      particularDecimal: null,
      freeVariables: [],
      rankA: exact.rankA,
      rankAug: exact.rankAug,
    };
  }
  return {
    type: "infinite-solutions",
    solution: null,
    decimalSolution: null,
    particular: exact.particular.map((r) =>
      r.d === 1n ? r.n.toString() : `${r.n}/${r.d}`,
    ),
    particularDecimal: exact.particular.every((r) =>
      Number.isFinite(rToNumber(r)),
    )
      ? exact.particular.map(rToNumber)
      : null,
    freeVariables: exact.freeVars,
    rankA: exact.rankA,
    rankAug: exact.rankA,
  };
}

export function analyze(
  A: number[][],
  b: number[],
  x: number[] | null,
  exactInfo: ExactInfo,
): ErrorAnalysis {
  const normAInf = matNormInf(A);
  const normB2 = vecNorm2(b);

  let residualVector: number[] | null = null;
  let absoluteResidual: number | null = null;
  let relativeResidual: number | null = null;
  let backwardError: number | null = null;
  let forwardError: number | null = null;

  if (x !== null) {
    const ax = matVec(A, x);
    residualVector = ax.map((v, i) => v - b[i]);
    absoluteResidual = vecNorm2(residualVector);
    relativeResidual = normB2 > 0 ? absoluteResidual / normB2 : absoluteResidual;
    const denom = normAInf * vecNorm2(x) + normB2;
    backwardError = denom > 0 ? absoluteResidual / denom : 0;
    if (exactInfo.type === "unique" && exactInfo.decimalSolution) {
      forwardError = vecNorm2(
        x.map((v, i) => v - (exactInfo.decimalSolution as number[])[i]),
      );
    }
  }

  // Condition number via the computed inverse (infinity-norm estimate).
  let conditionNumber: number | null = null;
  let conditionSingular = false;
  const inv = invertGaussJordan(A);
  if ("singular" in inv) {
    conditionSingular = true;
  } else {
    conditionNumber =
      normAInf * matNormInf(inv.inverse);
  }

  return {
    absoluteResidual,
    relativeResidual,
    forwardError,
    backwardError,
    conditionNumber,
    conditionSingular,
    normAInf,
    residualVector,
    diagonalDominance: diagonalDominance(A),
    systemType: exactInfo.type,
    rankA: exactInfo.rankA,
    rankAug: exactInfo.rankAug,
  };
}
