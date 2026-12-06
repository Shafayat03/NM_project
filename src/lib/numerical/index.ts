/**
 * Solver orchestrator: request parsing/validation, method dispatch,
 * error analysis assembly and the all-methods comparison.
 */

import { analyze, buildExactInfo } from "./analysis";
import { solveGaussian, solveGaussJordan, solveInversion } from "./direct";
import { solveGaussSeidel, solveJacobi } from "./iterative";
import { clamp, fmt } from "./format";
import { exactSolve, parseRational, rToNumber, type Rational } from "./rational";
import { getMethod } from "./types";
import type {
  CellError,
  CompareEntry,
  CompareResponse,
  ExactInfo,
  MethodId,
  SolveRequest,
  SolveResponse,
} from "./types";

export class SolverInputError extends Error {
  cellErrors: CellError[];
  constructor(message: string, cellErrors: CellError[] = []) {
    super(message);
    this.name = "SolverInputError";
    this.cellErrors = cellErrors;
  }
}

interface ParsedSystem {
  n: number;
  A: number[][];
  b: number[];
  Ar: Rational[][];
  br: Rational[];
}

const MIN_N = 1;
const MAX_N = 10;

function parseSystem(matrix: string[][], vector: string[]): ParsedSystem {
  const n = vector.length;
  if (
    !Array.isArray(matrix) ||
    !Array.isArray(vector) ||
    n < MIN_N ||
    n > MAX_N ||
    matrix.length !== n
  ) {
    throw new SolverInputError(
      `Expected a ${MIN_N}x${MIN_N} to ${MAX_N}x${MAX_N} square matrix with a matching constant vector.`,
    );
  }

  const cellErrors: CellError[] = [];
  const Ar: Rational[][] = [];
  const A: number[][] = [];

  for (let r = 0; r < n; r++) {
    const row = matrix[r];
    if (!Array.isArray(row) || row.length !== n) {
      throw new SolverInputError(
        `Row ${r + 1} must contain exactly ${n} coefficient(s).`,
      );
    }
    const rowR: Rational[] = [];
    const rowF: number[] = [];
    for (let c = 0; c < n; c++) {
      const value = String(row[c] ?? "");
      const parsed = parseRational(value);
      if (!parsed || !Number.isFinite(rToNumber(parsed))) {
        cellErrors.push({
          row: r,
          col: c,
          value,
          message: `"${value || "empty"}" is not a valid number`,
        });
        rowR.push({ n: 0n, d: 1n });
        rowF.push(0);
      } else {
        rowR.push(parsed);
        rowF.push(rToNumber(parsed));
      }
    }
    Ar.push(rowR);
    A.push(rowF);
  }

  const br: Rational[] = [];
  const b: number[] = [];
  for (let r = 0; r < n; r++) {
    const value = String(vector[r] ?? "");
    const parsed = parseRational(value);
    if (!parsed || !Number.isFinite(rToNumber(parsed))) {
      cellErrors.push({
        row: r,
        col: -1,
        value,
        message: `"${value || "empty"}" is not a valid number`,
      });
      br.push({ n: 0n, d: 1n });
      b.push(0);
    } else {
      br.push(parsed);
      b.push(rToNumber(parsed));
    }
  }

  if (cellErrors.length > 0) {
    throw new SolverInputError(
      `${cellErrors.length} invalid entr${cellErrors.length === 1 ? "y" : "ies"} detected in the matrix or vector.`,
      cellErrors,
    );
  }

  return { n, A, b, Ar, br };
}

const VALID_METHODS: MethodId[] = [
  "gaussian",
  "gauss-jordan",
  "matrix-inversion",
  "jacobi",
  "gauss-seidel",
];

interface NormalizedOptions {
  tolerance: number;
  maxIterations: number;
  x0: number[];
}

function normalizeOptions(
  req: SolveRequest,
  n: number,
): NormalizedOptions {
  const raw = req.options ?? {};
  const tolerance =
    typeof raw.tolerance === "number" && Number.isFinite(raw.tolerance) && raw.tolerance > 0
      ? clamp(raw.tolerance, 1e-15, 1e-1)
      : 1e-8;
  const maxIterations =
    typeof raw.maxIterations === "number" &&
    Number.isFinite(raw.maxIterations) &&
    raw.maxIterations >= 1
      ? clamp(Math.floor(raw.maxIterations), 1, 10000)
      : 100;

  let x0 = new Array<number>(n).fill(0);
  if (Array.isArray(raw.x0) && raw.x0.length === n) {
    const parsed = raw.x0.map((v) => parseRational(String(v ?? "")));
    if (parsed.every((p): p is Rational => p !== null)) {
      x0 = parsed.map(rToNumber);
    }
  }
  return { tolerance, maxIterations, x0 };
}

/** Rejects solutions containing non-finite entries (overflow to Infinity/NaN). */
function finiteOrNull(x: number[] | null): number[] | null {
  if (!x) return null;
  return x.every((v) => Number.isFinite(v)) ? x : null;
}

export function runSolve(req: SolveRequest): SolveResponse {
  if (!VALID_METHODS.includes(req.method)) {
    throw new SolverInputError(`Unknown method "${String(req.method)}".`);
  }
  const { n, A, b, Ar, br } = parseSystem(req.matrix, req.vector);
  const exactResult = exactSolve(Ar, br);
  const exact: ExactInfo = exactResult
    ? buildExactInfo(exactResult, n)
    : {
        type: "unique",
        solution: null,
        decimalSolution: null,
        particular: null,
        particularDecimal: null,
        freeVariables: [],
        rankA: n,
        rankAug: n,
      };
  const opts = normalizeOptions(req, n);

  const started = performance.now();
  let status: SolveResponse["status"];
  let statusMessage: string;
  let solution: number[] | null = null;
  let steps: SolveResponse["steps"] = [];
  let iterations: SolveResponse["iterations"] = [];
  let convergenceFactor: number | null = null;

  switch (req.method) {
    case "gaussian": {
      const r = solveGaussian(A, b);
      status = r.status;
      statusMessage = r.message;
      solution = r.solution;
      steps = r.steps;
      break;
    }
    case "gauss-jordan": {
      const r = solveGaussJordan(A, b);
      status = r.status;
      statusMessage = r.message;
      solution = r.solution;
      steps = r.steps;
      break;
    }
    case "matrix-inversion": {
      const r = solveInversion(A, b);
      status = r.status;
      statusMessage = r.message;
      solution = r.solution;
      steps = r.steps;
      break;
    }
    case "jacobi": {
      const r = solveJacobi(A, b, {
        x0: opts.x0,
        tolerance: opts.tolerance,
        maxIterations: opts.maxIterations,
        exactX: exact.decimalSolution,
      });
      status = r.status;
      statusMessage = r.message;
      solution = r.solution;
      iterations = r.iterations;
      convergenceFactor = r.convergenceFactor;
      break;
    }
    case "gauss-seidel": {
      const r = solveGaussSeidel(A, b, {
        x0: opts.x0,
        tolerance: opts.tolerance,
        maxIterations: opts.maxIterations,
        exactX: exact.decimalSolution,
      });
      status = r.status;
      statusMessage = r.message;
      solution = r.solution;
      iterations = r.iterations;
      convergenceFactor = r.convergenceFactor;
      break;
    }
  }
  const timeMs = performance.now() - started;

  // Guard against overflow to Infinity/NaN (e.g. extreme inputs): JSON cannot
  // carry non-finite numbers, so convert them to an explicit no-solution.
  const hadOverflow = solution !== null && !solution.every(Number.isFinite);
  if (hadOverflow) {
    solution = null;
    statusMessage += " The computed solution exceeded the representable floating-point range.";
  }

  const analysis = analyze(A, b, solution, exact);

  return {
    ok: true,
    method: req.method,
    n,
    status,
    statusMessage,
    solution,
    exact,
    steps,
    iterations,
    convergenceFactor,
    analysis,
    timeMs,
    optionsUsed: {
      tolerance: opts.tolerance,
      maxIterations: opts.maxIterations,
      x0: req.method === "jacobi" || req.method === "gauss-seidel" ? opts.x0 : null,
    },
  };
}

export function runCompare(req: SolveRequest): CompareResponse {
  // Note: req.method is irrelevant here (all five methods always run) and is
  // intentionally not validated.
  const { n, A, b, Ar, br } = parseSystem(req.matrix, req.vector);
  const exactResult = exactSolve(Ar, br);
  const exact: ExactInfo = exactResult
    ? buildExactInfo(exactResult, n)
    : {
        type: "unique",
        solution: null,
        decimalSolution: null,
        particular: null,
        particularDecimal: null,
        freeVariables: [],
        rankA: n,
        rankAug: n,
      };
  const opts = normalizeOptions(req, n);

  const methods: MethodId[] = [
    "gaussian",
    "gauss-jordan",
    "matrix-inversion",
    "jacobi",
    "gauss-seidel",
  ];

  const entries: CompareEntry[] = methods.map((m) => {
    const meta = getMethod(m);
    const started = performance.now();
    try {
      let status: CompareEntry["status"] = "solved";
      let message = "";
      let solution: number[] | null = null;
      let count = 0;

      if (meta.category === "direct") {
        const r =
          m === "gaussian"
            ? solveGaussian(A, b)
            : m === "gauss-jordan"
              ? solveGaussJordan(A, b)
              : solveInversion(A, b);
        status = r.status;
        message = r.message;
        solution = r.solution;
        count = r.steps.length;
      } else {
        const r =
          m === "jacobi"
            ? solveJacobi(A, b, {
                x0: opts.x0,
                tolerance: opts.tolerance,
                maxIterations: opts.maxIterations,
                exactX: exact.decimalSolution,
              })
            : solveGaussSeidel(A, b, {
                x0: opts.x0,
                tolerance: opts.tolerance,
                maxIterations: opts.maxIterations,
                exactX: exact.decimalSolution,
              });
        status = r.status;
        message = r.message;
        solution = r.solution;
        count = Math.max(0, r.iterations.length - 1);
      }
      const timeMs = performance.now() - started;
      solution = finiteOrNull(solution);

      let abs: number | null = null;
      let rel: number | null = null;
      let fwd: number | null = null;
      if (solution) {
        const ax = A.map((row) =>
          row.reduce((acc, v, j) => acc + v * solution[j], 0),
        );
        const r = ax.map((v, i) => v - b[i]);
        const normR = Math.sqrt(r.reduce((acc, v) => acc + v * v, 0));
        const normB = Math.sqrt(b.reduce((acc, v) => acc + v * v, 0));
        abs = normR;
        rel = normB > 0 ? normR / normB : normR;
        if (exact.type === "unique" && exact.decimalSolution) {
          fwd = Math.sqrt(
            solution.reduce(
              (acc, v, i) =>
                acc + (v - (exact.decimalSolution as number[])[i]) ** 2,
              0,
            ),
          );
        }
      }

      return {
        method: m,
        category: meta.category,
        status,
        statusMessage: message,
        solution,
        stepsOrIterations: count,
        timeMs,
        absoluteResidual: abs,
        relativeResidual: rel,
        forwardError: fwd,
      };
    } catch (e) {
      return {
        method: m,
        category: meta.category,
        status: "singular",
        statusMessage:
          e instanceof Error ? e.message : "The method failed unexpectedly.",
        solution: null,
        stepsOrIterations: 0,
        timeMs: performance.now() - started,
        absoluteResidual: null,
        relativeResidual: null,
        forwardError: null,
      };
    }
  });

  const withSolution = entries.filter((e) => e.solution !== null);
  const fastest =
    withSolution.length > 0
      ? withSolution.reduce((best, e) => (e.timeMs < best.timeMs ? e : best))
          .method
      : null;
  const mostAccurate =
    withSolution.filter((e) => e.relativeResidual !== null).length > 0
      ? withSolution
          .filter((e): e is CompareEntry & { relativeResidual: number } =>
            e.relativeResidual !== null,
          )
          .reduce((best, e) => (e.relativeResidual < best.relativeResidual ? e : best))
          .method
      : null;

  return {
    ok: true,
    n,
    exact,
    entries,
    fastest,
    mostAccurate,
  };
}

/** Small helper kept for debugging/inspection in server logs. */
export function formatSolution(x: number[] | null): string {
  return x ? x.map((v) => fmt(v, 6)).join(", ") : "-";
}
