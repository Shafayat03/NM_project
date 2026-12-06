/**
 * Shared types for the Interactive Linear System Solver and Visualizer.
 * These contracts are used by both the REST API (backend) and the React UI (frontend).
 */

export type MethodId =
  | "gaussian"
  | "gauss-jordan"
  | "matrix-inversion"
  | "jacobi"
  | "gauss-seidel";

export interface MethodMeta {
  id: MethodId;
  name: string;
  short: string;
  category: "direct" | "iterative";
  tagline: string;
}

export const METHODS: MethodMeta[] = [
  {
    id: "gaussian",
    name: "Gaussian Elimination",
    short: "Gaussian",
    category: "direct",
    tagline: "Partial pivoting, upper triangular form, back substitution",
  },
  {
    id: "gauss-jordan",
    name: "Gauss-Jordan Elimination",
    short: "Gauss-Jordan",
    category: "direct",
    tagline: "Row operations to reduced row echelon form (RREF)",
  },
  {
    id: "matrix-inversion",
    name: "Matrix Inversion Method",
    short: "Inversion",
    category: "direct",
    tagline: "Computes A\u207B\u00B9 then solves x = A\u207B\u00B9b",
  },
  {
    id: "jacobi",
    name: "Jacobi Iterative Method",
    short: "Jacobi",
    category: "iterative",
    tagline: "Uses values from the previous iteration until convergence",
  },
  {
    id: "gauss-seidel",
    name: "Gauss-Seidel Iterative Method",
    short: "Gauss-Seidel",
    category: "iterative",
    tagline: "Updates values one by one, using the newest values available",
  },
];

export function getMethod(id: MethodId): MethodMeta {
  return METHODS.find((m) => m.id === id) ?? METHODS[0];
}

export type SolveStatus =
  | "solved"
  | "converged"
  | "max-iterations"
  | "diverged"
  | "singular"
  | "no-solution"
  | "infinite-solutions"
  | "zero-diagonal";

export type SystemType = "unique" | "no-solution" | "infinite-solutions";

/** A snapshot of a matrix at one step of a direct method. */
export interface MatrixSnapshot {
  /** Display strings for every entry. Rows x (n+1) for augmented, rows x 2n for inversion. */
  matrix: string[][];
  /** The pivot cell used in this step (0-based). */
  pivot?: { row: number; col: number };
  /** Rows that were modified by this operation (0-based). */
  changedRows?: number[];
  /** The source/pivot row used in the operation, e.g. Rk in "Ri <- Ri - m*Rk" (0-based). */
  refRow?: number;
  /** Column indices after which a vertical divider is drawn (0-based column index). */
  dividers?: number[];
}

export interface SolveStep {
  kind:
    | "init"
    | "pivot"
    | "eliminate"
    | "scale"
    | "back-substitute"
    | "multiply"
    | "result";
  title: string;
  description: string;
  /** Optional formula breakdown, e.g. "m = a21 / a11 = 2 / 4 = 0.5". */
  detail?: string;
  snapshot: MatrixSnapshot;
}

export interface IterationRecord {
  /** Iteration number (0 = initial guess). */
  k: number;
  x: number[];
  /** ||x_k - x_{k-1}||_inf ; null for k = 0. */
  stepError: number | null;
  /** ||x_k - x_exact||_inf ; null when the exact solution is unavailable. */
  trueError: number | null;
}

export type DominanceLevel = "strict" | "weak" | "none";

export interface DiagonalDominance {
  level: DominanceLevel;
  description: string;
}

export interface ErrorAnalysis {
  /** ||Ax - b||_2 */
  absoluteResidual: number | null;
  /** ||Ax - b||_2 / ||b||_2 */
  relativeResidual: number | null;
  /** ||x - x_exact||_2 when the exact solution is known (unique). */
  forwardError: number | null;
  /** Normwise relative backward error: ||r||_2 / (||A||_inf * ||x||_2 + ||b||_2) */
  backwardError: number | null;
  /** Infinity-norm condition number estimate ||A||_inf * ||A^-1||_inf. */
  conditionNumber: number | null;
  conditionSingular: boolean;
  normAInf: number;
  /** Per-equation residual r = Ax - b. */
  residualVector: number[] | null;
  diagonalDominance: DiagonalDominance;
  systemType: SystemType;
  rankA: number;
  rankAug: number;
}

export interface ExactInfo {
  type: SystemType;
  /** Exact solution as fraction strings, e.g. "5/3". Null when not unique. */
  solution: string[] | null;
  decimalSolution: number[] | null;
  /** Particular solution (free variables set to 0) for infinite-solution systems. */
  particular: string[] | null;
  particularDecimal: number[] | null;
  /** 1-based indices of free variables for infinite-solution systems. */
  freeVariables: number[];
  rankA: number;
  rankAug: number;
}

export interface SolveResponse {
  ok: true;
  method: MethodId;
  n: number;
  status: SolveStatus;
  statusMessage: string;
  solution: number[] | null;
  exact: ExactInfo;
  /** Step-by-step snapshots for direct methods; empty for iterative ones. */
  steps: SolveStep[];
  /** Iteration history for iterative methods; empty for direct ones. */
  iterations: IterationRecord[];
  /** Asymptotic convergence factor estimate for iterative methods. */
  convergenceFactor: number | null;
  analysis: ErrorAnalysis;
  timeMs: number;
  optionsUsed: {
    tolerance: number;
    maxIterations: number;
    x0: number[] | null;
  };
}

export interface CompareEntry {
  method: MethodId;
  category: "direct" | "iterative";
  status: SolveStatus;
  statusMessage: string;
  solution: number[] | null;
  /** Elimination steps for direct methods, iterations for iterative ones. */
  stepsOrIterations: number;
  timeMs: number;
  absoluteResidual: number | null;
  relativeResidual: number | null;
  forwardError: number | null;
}

export interface CompareResponse {
  ok: true;
  n: number;
  exact: ExactInfo;
  entries: CompareEntry[];
  fastest: MethodId | null;
  mostAccurate: MethodId | null;
}

export interface CellError {
  row: number;
  col: number;
  value: string;
  message: string;
}

export interface SolveOptionsInput {
  x0?: string[];
  tolerance?: number;
  maxIterations?: number;
}

export interface SolveRequest {
  matrix: string[][];
  vector: string[];
  method: MethodId;
  options?: SolveOptionsInput;
}

export interface ApiErrorResponse {
  ok: false;
  error: "invalid-input" | "internal";
  message: string;
  cellErrors?: CellError[];
}
