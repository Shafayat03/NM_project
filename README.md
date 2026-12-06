# Interactive Linear System Solver and Visualizer

**Numerical Methods Project - Team Null**
Department of Computer Science and Engineering, International Islamic University Chittagong (IIUC)

A web application that solves systems of linear equations (Ax = b) with five classical
numerical methods and visualizes every pivot, row operation and iteration step by step -
with exact-solution verification, error analysis and performance comparison.

## Submitted By (Team Null)

| Name | Student ID |
| --- | --- |
| Mohammed Fahad Bin Ibrahim | C233021 |
| Turjo Chowdhury | C233029 |
| Muhammed Fahim Abrar | C231117 |
| Mohammad Shafayat Karim | C233003 |

**Submitted To:** Prof. Mohammed Shamsul Alam, Professor, Dept. of CSE, IIUC

## Features

### Input Management
- Editable coefficient matrix A and constant vector b (2x2 up to 6x6)
- Values accept integers, decimals, fractions (`3/4`) and scientific notation (`1e-3`)
- Per-cell input validation with visual highlighting of invalid entries
- Six ready-made sample systems (pivoting demo, inconsistent, rank-deficient,
  ill-conditioned Hilbert matrix, and more)
- CSV import - rows formatted as `a11,a12,...,a1n,b1`
- Random generator that always produces strictly diagonally dominant systems
  with an integer solution

### Numerical Computation (all five methods from the proposal)
1. **Gaussian Elimination with Partial Pivoting** - largest-|entry| pivot selection,
   row swaps, elimination and back substitution
2. **Gauss-Jordan Elimination** - full reduction to RREF; classifies unique /
   none / infinitely many solutions and reports rank(A) vs rank([A|b])
3. **Matrix Inversion Method** - row-reduces [A|I] to obtain A^-1, then x = A^-1b
4. **Jacobi Iterative Method** - previous-iteration values, tolerance and
   max-iteration controls
5. **Gauss-Seidel Iterative Method** - in-sweep updates using the newest values

### Interactive Visualization
- Step-by-step playback for direct methods: every pivot, swap, scale and
  elimination operation with the matrix snapshot highlighted
- Controls to play, pause, step forward/back, jump and reset (0.5x-4x speed)
- Iteration table + convergence chart (log-scale) for Jacobi / Gauss-Seidel,
  driven by the same synchronized playback engine
- Live-growing convergence chart showing ||x_k - x_(k-1)|| and ||x_k - x*||

### Error Analysis and Validation
- Absolute and relative residual (||Ax - b|| based)
- Forward error against the **exact solution computed with rational arithmetic**
  (BigInt fractions) - a true reference, not another float approximation
- Normwise backward error
- Condition number estimate cond_infinity(A) = ||A|| * ||A^-1||
- Diagonal dominance classification (strict / weak / none)
- System classification (unique / no solution / infinitely many) with ranks
- Per-equation verification table (Ax vs b with residual checks)

### Performance Comparison
- One click runs all five methods on the same system
- Table of status, step/iteration counts, running time, residuals and forward error
- Bar charts for running time and step counts, fastest / most-accurate badges

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React (Next.js 16 App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts, Framer Motion, next-themes |
| Backend | Next.js REST API routes (`/api/solve`, `/api/compare`) serving JSON |
| Validation | Strict server-side request validation with per-cell error reporting (the role Pydantic plays in the original proposal) |
| Numerical core | TypeScript implementations of all five methods plus an exact rational-arithmetic solver |

> Note on the stack: the proposal mentioned React + Python/FastAPI. The delivered
> application keeps the same client-server architecture (React UI + REST API +
> JSON responses + strict input validation), implemented with Next.js API routes
> in TypeScript so the whole project runs with a single `npm run dev` command.

## Running the Project

```bash
npm install        # or: bun install
npm run dev        # or: bun run dev
```

Open http://localhost:3000 in a browser.

## API

### `POST /api/solve`

```json
{
  "matrix": [["10","1","2"],["1","8","3"],["2","3","9"]],
  "vector": ["13","12","14"],
  "method": "gaussian",
  "options": { "x0": ["0","0","0"], "tolerance": 1e-8, "maxIterations": 100 }
}
```

- `method`: `gaussian` | `gauss-jordan` | `matrix-inversion` | `jacobi` | `gauss-seidel`
- Matrix/vector entries are strings so decimals and fractions keep full precision
- Returns: status, solution, exact rational solution, step snapshots (direct methods),
  iteration history (iterative methods), full error analysis and timing
- Invalid entries return HTTP 400 with per-cell error details

### `POST /api/compare`

Same body (method ignored). Runs all five methods and returns their status, timing,
step/iteration counts, residuals and forward error, plus the exact solution reference.

## Project Structure

```
src/
  app/
    page.tsx                  # main application page
    api/solve/route.ts        # solve endpoint
    api/compare/route.ts      # all-methods comparison endpoint
  components/
    solver/                   # matrix input, method panel, step player,
                              # iteration view, error analysis, comparison
  lib/
    numerical/
      rational.ts             # exact BigInt rational arithmetic + exact solver
      direct.ts               # Gaussian / Gauss-Jordan / Matrix Inversion
      iterative.ts            # Jacobi / Gauss-Seidel
      analysis.ts             # residuals, errors, condition number, dominance
      linalg.ts               # norms and helpers
      types.ts                # shared API contracts
    samples.ts                # sample systems + random generator
```

## Applications

- Solving engineering problems and electrical circuit analysis
- Scientific and mathematical calculations
- Teaching and learning numerical analysis
- Understanding the strengths and limits of numerical algorithms
