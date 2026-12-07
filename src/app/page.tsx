"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  BookOpenText,
  Calculator,
  Dices,
  Eraser,
  FileUp,
  FlaskConical,
  Github,
  GraduationCap,
  Loader2,
  Play,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ThemeToggle } from "@/components/theme-toggle";
import { MatrixInput } from "@/components/solver/matrix-input";
import { MethodPanel } from "@/components/solver/method-panel";
import { ResultsPanel } from "@/components/solver/results";
import { MethodReference } from "@/components/solver/method-reference";
import { getMethod, type ApiErrorResponse, type CompareResponse, type MethodId, type SolveResponse } from "@/lib/numerical/types";
import { parseRational } from "@/lib/numerical/rational";
import { SAMPLES, generateRandomSystem, getSample } from "@/lib/samples";

const MAX_SIZE = 6;

function resize2d(prev: string[][], size: number, fill: string): string[][] {
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => prev[r]?.[c] ?? fill),
  );
}

function resize1d(prev: string[], size: number, fill: string): string[] {
  return Array.from({ length: size }, (_, i) => prev[i] ?? fill);
}

const CLASSIC = SAMPLES[0];

export default function Page() {
  const [n, setN] = React.useState(CLASSIC.matrix.length);
  const [matrix, setMatrix] = React.useState<string[][]>(CLASSIC.matrix);
  const [vector, setVector] = React.useState<string[]>(CLASSIC.vector);
  const [invalid, setInvalid] = React.useState<Set<string>>(new Set());
  const [method, setMethod] = React.useState<MethodId>("gaussian");
  const [x0, setX0] = React.useState<string[]>(["0", "0", "0"]);
  const [tolerance, setTolerance] = React.useState("1e-8");
  const [maxIterations, setMaxIterations] = React.useState("100");
  const [solving, setSolving] = React.useState(false);
  const [comparing, setComparing] = React.useState(false);
  const [result, setResult] = React.useState<SolveResponse | null>(null);
  const [compare, setCompare] = React.useState<CompareResponse | null>(null);
  const resultsRef = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const numericMatrix = React.useMemo(
    () =>
      matrix.map((row) =>
        row.map((v) => {
          const r = parseRational(v);
          return r ? Number(r.n) / Number(r.d) : 0;
        }),
      ),
    [matrix],
  );
  const numericVector = React.useMemo(
    () =>
      vector.map((v) => {
        const r = parseRational(v);
        return r ? Number(r.n) / Number(r.d) : 0;
      }),
    [vector],
  );

  const applySample = React.useCallback((id: string) => {
    const s = getSample(id);
    if (!s) return;
    setN(s.matrix.length);
    setMatrix(s.matrix);
    setVector(s.vector);
    setInvalid(new Set());
    setResult(null);
    setCompare(null);
    toast.success(`Loaded sample: ${s.name}`, {
      description: s.description,
    });
  }, []);

  const handleSizeChange = (value: string) => {
    const size = Number(value);
    setN(size);
    setMatrix((prev) => resize2d(prev, size, ""));
    setVector((prev) => resize1d(prev, size, ""));
    setInvalid(new Set());
  };

  React.useEffect(() => {
    setX0((prev) => resize1d(prev, n, "0"));
  }, [n]);

  const handleRandom = () => {
    const g = generateRandomSystem(n);
    setMatrix(g.matrix);
    setVector(g.vector);
    setInvalid(new Set());
    setResult(null);
    setCompare(null);
    toast.info("Random strictly diagonally dominant system generated", {
      description: "All five methods converge on this system.",
    });
  };

  const handleClear = () => {
    setMatrix(resize2d([], n, ""));
    setVector(resize1d([], n, ""));
    setInvalid(new Set());
    setResult(null);
    setCompare(null);
  };

  const collectInvalidCells = () => {
    const bad = new Set<string>();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!parseRational(matrix[r]?.[c] ?? "")) bad.add(`${r},${c}`);
      }
      if (!parseRational(vector[r] ?? "")) bad.add(`b,${r}`);
    }
    return bad;
  };

  const scrollToResults = () => {
    requestAnimationFrame(() =>
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  const buildRequestBody = (m: MethodId) => ({
    matrix,
    vector,
    method: m,
    options: {
      x0,
      tolerance: Number(tolerance),
      maxIterations: Number(maxIterations),
    },
  });

  const handleSolve = async () => {
    const bad = collectInvalidCells();
    if (bad.size > 0) {
      setInvalid(bad);
      toast.error("Invalid entries detected", {
        description: "Every cell must contain a number, fraction (3/4) or scientific notation (1e-3).",
      });
      return;
    }
    setSolving(true);
    try {
      const res = await fetch("/api/solve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildRequestBody(method)),
      });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        const err = data as ApiErrorResponse;
        toast.error(err.message || "The solver could not process this system.");
        return;
      }
      const solved = data as SolveResponse;
      setResult(solved);
      setInvalid(new Set());
      toast.success(`${getMethod(solved.method).name} finished`, {
        description: solved.statusMessage,
      });
      scrollToResults();
    } catch {
      toast.error("Network error", {
        description: "Could not reach the solver API. Is the server running?",
      });
    } finally {
      setSolving(false);
    }
  };

  const handleRunAll = async () => {
    const bad = collectInvalidCells();
    if (bad.size > 0) {
      setInvalid(bad);
      toast.error("Invalid entries detected", {
        description: "Every cell must contain a number, fraction (3/4) or scientific notation (1e-3).",
      });
      return;
    }
    setComparing(true);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildRequestBody(method)),
      });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        const err = data as ApiErrorResponse;
        toast.error(err.message || "The comparison could not be computed.");
        return;
      }
      setCompare(data as CompareResponse);
      toast.success("All five methods completed");
      scrollToResults();
    } catch {
      toast.error("Network error", {
        description: "Could not reach the comparison API. Is the server running?",
      });
    } finally {
      setComparing(false);
    }
  };

  const handleCsvImport = async (file: File) => {
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith("#"));
      if (lines.length === 0) throw new Error("empty");
      let rows = lines.map((l) => l.split(/[,\s;]+/).filter(Boolean));
      // Skip a header row when the first line is not numeric.
      const firstIsNumeric = rows[0].every((cell) => parseNumericSafe(cell));
      if (!firstIsNumeric) rows = rows.slice(1);
      const m = rows.length;
      const L = rows[0]?.length ?? 0;
      if (m < 1 || m > MAX_SIZE) {
        throw new Error(`Expected 1 to ${MAX_SIZE} rows, got ${m}`);
      }
      if (L !== m + 1) {
        throw new Error(
          `Each row must contain ${m + 1} values (n coefficients + 1 constant), found ${L}`,
        );
      }
      const csvMatrix = rows.map((row) => row.slice(0, m));
      const csvVector = rows.map((row) => row[m]);
      const bad = new Set<string>();
      csvMatrix.forEach((row, r) =>
        row.forEach((cell, c) => {
          if (!parseRational(cell)) bad.add(`${r},${c}`);
        }),
      );
      csvVector.forEach((cell, r) => {
        if (!parseRational(cell)) bad.add(`b,${r}`);
      });
      setN(m);
      setMatrix(csvMatrix);
      setVector(csvVector);
      setInvalid(bad);
      if (bad.size > 0) {
        toast.warning("CSV imported with invalid cells", {
          description: `${bad.size} cell(s) could not be parsed and are highlighted.`,
        });
      } else {
        toast.success(`Imported ${m}x${m} system from CSV`);
      }
      setResult(null);
      setCompare(null);
    } catch (e) {
      toast.error("CSV import failed", {
        description:
          e instanceof Error && e.message !== "empty"
            ? e.message
            : "Expected a header-free CSV with rows like: a11,a12,...,a1n,b1",
      });
    }
  };

  const selectedMethod = getMethod(method);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto max-w-7xl px-4 h-14 flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Calculator className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight truncate">
              Linear System Solver
            </p>
            <p className="text-[11px] text-muted-foreground leading-tight hidden sm:block">
              Numerical Methods Project - Team Null
            </p>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <a
              href="https://github.com/Shafayat03/NM_project"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-accent transition-colors"
              aria-label="View source on GitHub"
            >
              <Github
                className="h-4.5 w-4.5 text-[#5A2E7A] dark:text-[#E9D5FF]"
                aria-hidden="true"
              />
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b bg-gradient-to-b from-primary/8 via-primary/4 to-transparent">
        <div className="mx-auto max-w-7xl px-4 py-10">
          <Badge variant="outline" className="mb-3 gap-1.5">
            <FlaskConical className="h-3 w-3" aria-hidden="true" />
            Numerical Methods Project - Team Null
          </Badge>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight max-w-3xl text-balance">
            Interactive Linear System Solver and Visualizer
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
            Enter a system of linear equations, solve it with five classical
            numerical methods, and watch every pivot, row operation and
            iteration unfold step by step - with full error analysis and
            performance comparison.
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {SAMPLES.length > 0 && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                Ax = b
              </Badge>
            )}
            <Badge variant="outline" className="text-[11px]">Gaussian Elimination</Badge>
            <Badge variant="outline" className="text-[11px]">Gauss-Jordan</Badge>
            <Badge variant="outline" className="text-[11px]">Matrix Inversion</Badge>
            <Badge variant="outline" className="text-[11px]">Jacobi</Badge>
            <Badge variant="outline" className="text-[11px]">Gauss-Seidel</Badge>
          </div>
        </div>
      </section>

      {/* Main */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 space-y-6">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Input */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-primary dark:text-[#E9D5FF]" aria-hidden="true" />
                System Input
              </CardTitle>
              <CardDescription>
                Enter the coefficient matrix A and the constant vector b of
                Ax = b. Values accept integers, decimals, fractions (3/4) and
                scientific notation (1e-3).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={String(n)}
                  onValueChange={handleSizeChange}
                >
                  <SelectTrigger
                    className="w-[130px]"
                    aria-label="Matrix size"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[2, 3, 4, 5, 6].map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        {s} x {s} system
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select onValueChange={applySample}>
                  <SelectTrigger
                    className="w-[180px]"
                    aria-label="Load a sample system"
                  >
                    <SelectValue placeholder="Load sample..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SAMPLES.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                >
                  <FileUp
                    className="h-4 w-4 text-[#C9B9D9] dark:text-[#E9D5FF]"
                    aria-hidden="true"
                  />
                  Import CSV
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.txt,text/csv,text/plain"
                  className="sr-only"
                  aria-hidden="true"
                  tabIndex={-1}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleCsvImport(f);
                    e.target.value = "";
                  }}
                />

                <Button variant="outline" size="sm" onClick={handleRandom}>
                  <Dices
                    className="h-4 w-4 text-[#C9B9D9] dark:text-[#E9D5FF]"
                    aria-hidden="true"
                  />
                  Random
                </Button>
                <Button variant="outline" size="sm" onClick={handleClear}>
                  <Eraser
                    className="h-4 w-4 text-[#C9B9D9] dark:text-[#E9D5FF]"
                    aria-hidden="true"
                  />
                  Clear
                </Button>
              </div>

              <MatrixInput
                n={n}
                matrix={matrix}
                vector={vector}
                invalid={invalid}
                onCellChange={(r, c, v) =>
                  setMatrix((prev) => {
                    const next = prev.map((row) => [...row]);
                    next[r][c] = v;
                    return next;
                  })
                }
                onVectorChange={(r, v) =>
                  setVector((prev) => {
                    const next = [...prev];
                    next[r] = v;
                    return next;
                  })
                }
              />

              <p className="text-xs text-muted-foreground">
                Tip: use the sample menu to explore pivoting, inconsistent and
                ill-conditioned systems, or import a CSV whose rows look like
                <span className="font-mono"> a11,a12,...,a1n,b1</span>.
              </p>
            </CardContent>
          </Card>

          {/* Method */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpenText
                  className="h-4 w-4 text-primary dark:text-[#E9D5FF]"
                  aria-hidden="true"
                />
                Numerical Method
              </CardTitle>
              <CardDescription>
                Pick one of the five methods. Iterative methods expose
                tolerance and iteration controls.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <MethodPanel
                method={method}
                onMethodChange={setMethod}
                n={n}
                x0={x0}
                onX0Change={(i, v) =>
                  setX0((prev) => {
                    const next = [...prev];
                    next[i] = v;
                    return next;
                  })
                }
                tolerance={tolerance}
                onToleranceChange={setTolerance}
                maxIterations={maxIterations}
                onMaxIterationsChange={setMaxIterations}
              />

              <div className="space-y-2 pt-1">
                <Button
                  className="w-full"
                  onClick={handleSolve}
                  disabled={solving}
                >
                  {solving ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Solving...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Solve with {selectedMethod.short}
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleRunAll}
                  disabled={comparing}
                >
                  {comparing ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Comparing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      Run All Methods &amp; Compare
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results */}
        <div ref={resultsRef} className="scroll-mt-20">
          <ResultsPanel
            result={result}
            compare={compare}
            comparing={comparing}
            onRunAll={handleRunAll}
            matrix={numericMatrix}
            vector={numericVector}
          />
        </div>

        {/* Method reference */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap
                className="h-4 w-4 text-primary dark:text-[#E9D5FF]"
                aria-hidden="true"
              />
              About the Methods
            </CardTitle>
            <CardDescription>
              A short reference for each of the five implemented numerical
              methods - useful while studying the step-by-step output.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MethodReference />
          </CardContent>
        </Card>
      </main>

      {/* Footer - sticks to the bottom on short pages */}
      <footer className="mt-auto border-t bg-muted/40 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-7xl px-4 py-8 grid gap-8 md:grid-cols-3">
          <div>
            <p className="font-semibold text-sm">Interactive Linear System Solver and Visualizer</p>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              A web application that solves systems of linear equations with
              five numerical methods and visualizes every step. Department of
              Computer Science and Engineering, International Islamic
              University Chittagong (IIUC).
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              Built with Next.js, TypeScript, Tailwind CSS and Recharts.
            </p>
          </div>
          <div>
            <p className="font-semibold text-sm mb-2">Submitted By - Team Null</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>Mohammed Fahad Bin Ibrahim - C233021</li>
              <li>Turjo Chowdhury - C233029</li>
              <li>Muhammed Fahim Abrar - C231117</li>
              <li>Mohammad Shafayat Karim - C233003</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-sm mb-2">Submitted To</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Prof. Mohammed Shamsul Alam
              <br />
              Professor, Dept. of CSE, IIUC
            </p>
            <p className="text-xs text-muted-foreground mt-3">
              Course: Numerical Methods
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function parseNumericSafe(s: string): boolean {
  return parseRational(s) !== null;
}
