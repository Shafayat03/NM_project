"use client";

import * as React from "react";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { fmt, fmtExp, sub } from "@/lib/numerical/format";
import type { ErrorAnalysis, ExactInfo } from "@/lib/numerical/types";
import { cn } from "@/lib/utils";

function MetricTooltip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Definition"
          className="text-muted-foreground/70 hover:text-muted-foreground focus-visible:outline-none"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64 text-xs leading-snug">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

function MetricCard({
  title,
  tooltip,
  value,
  hint,
  tone = "default",
}: {
  title: string;
  tooltip: string;
  value: React.ReactNode;
  hint?: string;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  const toneClass = {
    default: "text-foreground",
    good: "text-[#4a6b45] dark:text-[#A7C4A0]",
    warn: "text-amber-600 dark:text-[#FBBF24]",
    bad: "text-destructive",
  }[tone];
  return (
    <Card className="py-4 gap-2">
      <CardHeader className="px-4">
        <CardTitle className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          {title}
          <MetricTooltip text={tooltip} />
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4">
        <div
          className={cn(
            "text-xl font-mono font-semibold truncate",
            toneClass,
          )}
        >
          {value}
        </div>
        {hint && (
          <p className="text-[11px] text-muted-foreground mt-1 leading-snug">
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

interface ErrorAnalysisPanelProps {
  analysis: ErrorAnalysis;
  exact: ExactInfo;
  hasSolution: boolean;
  matrix: number[][];
  vector: number[];
  solution: number[] | null;
}

export function ErrorAnalysisPanel({
  analysis,
  exact,
  hasSolution,
  matrix,
  vector,
  solution,
}: ErrorAnalysisPanelProps) {
  const abs = analysis.absoluteResidual;
  const rel = analysis.relativeResidual;
  const cond = analysis.conditionNumber;

  const dominanceMeta = {
    strict: {
      label: "Strict",
      className: "bg-primary text-primary-foreground",
      note: "Jacobi and Gauss-Seidel convergence is guaranteed.",
    },
    weak: {
      label: "Weak",
      className: "bg-amber-500/20 text-amber-700 dark:text-[#FBBF24]",
      note: "Convergence possible but not guaranteed.",
    },
    none: {
      label: "None",
      className: "bg-destructive/15 text-destructive",
      note: "Not diagonally dominant - iterative methods may diverge.",
    },
  }[analysis.diagonalDominance.level];

  const systemMeta = {
    unique: {
      label: "Unique solution",
      className: "bg-primary text-primary-foreground",
      note: "rank(A) = rank([A|b]) = n",
    },
    "no-solution": {
      label: "No solution (inconsistent)",
      className: "bg-destructive text-white",
      note: "rank(A) < rank([A|b])",
    },
    "infinite-solutions": {
      label: "Infinitely many solutions",
      className: "bg-amber-500/20 text-amber-700 dark:text-[#FBBF24]",
      note: "rank(A) = rank([A|b]) < n",
    },
  }[exact.type];

  const n = matrix.length;
  const axVector = React.useMemo(() => {
    if (!solution) return null;
    return matrix.map((row) =>
      row.reduce((acc, v, j) => acc + v * (solution[j] ?? 0), 0),
    );
  }, [matrix, solution]);

  return (
    <TooltipProvider delayDuration={100}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            title="Absolute residual"
            tooltip="The Euclidean norm of r = Ax - b. It measures how far the computed solution misses satisfying the equations."
            value={abs === null ? "-" : fmt(abs, 6)}
            tone={abs !== null && abs < 1e-6 ? "good" : "default"}
          />
          <MetricCard
            title="Relative residual"
            tooltip="||Ax - b|| / ||b||. A scale-independent measure of the residual."
            value={rel === null ? "-" : fmt(rel, 6)}
            tone={rel !== null && rel < 1e-8 ? "good" : "default"}
          />
          <MetricCard
            title="Forward error"
            tooltip="||x - x*|| where x* is the exact solution computed with rational arithmetic from your inputs."
            value={
              analysis.forwardError === null
                ? exact.type === "unique"
                  ? "-"
                  : "n/a"
                : fmt(analysis.forwardError, 6)
            }
            hint={
              exact.type === "unique"
                ? "Reference: exact rational solution"
                : "Exact solution unavailable (system is not uniquely solvable)"
            }
            tone={
              analysis.forwardError !== null && analysis.forwardError < 1e-8
                ? "good"
                : analysis.forwardError !== null && analysis.forwardError > 1e-2
                  ? "warn"
                  : "default"
            }
          />
          <MetricCard
            title="Backward error"
            tooltip="||r|| / (||A|| * ||x|| + ||b||): how much the input would have to change for the computed x to be exact."
            value={
              analysis.backwardError === null
                ? "-"
                : fmt(analysis.backwardError, 6)
            }
          />
          <MetricCard
            title={"Condition number cond\u221E(A)"}
            tooltip={
              "Estimated as ||A||\u221E \u00B7 ||A\u207B\u00B9||\u221E. Large values mean the problem amplifies input errors - results may be unreliable."
            }
            value={
              analysis.conditionSingular
                ? "\u221E (singular)"
                : cond === null
                  ? "-"
                  : fmtExp(cond)
            }
            tone={
              analysis.conditionSingular
                ? "bad"
                : cond !== null && cond > 1e4
                  ? "warn"
                  : "default"
            }
            hint={
              !analysis.conditionSingular && cond !== null && cond > 1e4
                ? "Ill-conditioned: interpret results with care"
                : undefined
            }
          />
          <MetricCard
            title="Diagonal dominance"
            tooltip="Whether |a_ii| exceeds the sum of the other entries in each row. Strict dominance guarantees convergence of Jacobi and Gauss-Seidel."
            value={
              <Badge
                className={cn(dominanceMeta.className, "border-transparent")}
              >
                {dominanceMeta.label}
              </Badge>
            }
            hint={dominanceMeta.note}
          />
          <MetricCard
            title="System classification"
            tooltip="Computed exactly with rational arithmetic: rank(A) versus rank of the augmented matrix [A|b]."
            value={
              <Badge
                className={cn(systemMeta.className, "border-transparent")}
              >
                {systemMeta.label}
              </Badge>
            }
            hint={`${systemMeta.note}  |  rank(A) = ${analysis.rankA}, rank([A|b]) = ${analysis.rankAug}`}
          />
        </div>

        {/* Per-equation verification */}
        <div className="rounded-lg border">
          <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Verification per equation (r = Ax - b)
            </p>
            {!hasSolution && (
              <span className="text-xs text-muted-foreground">
                No solution vector available
              </span>
            )}
          </div>
          {hasSolution && solution && axVector && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">Equation</TableHead>
                  <TableHead className="text-center font-mono text-xs">
                    (Ax){"\u1D62"}
                  </TableHead>
                  <TableHead className="text-center font-mono text-xs">
                    b{"\u1D62"}
                  </TableHead>
                  <TableHead className="text-center font-mono text-xs">
                    r{"\u1D62"} = (Ax){"\u1D62"} - b{"\u1D62"}
                  </TableHead>
                  <TableHead className="w-16 text-center">Check</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-mono text-xs">
                {analysis.residualVector?.map((r, i) => {
                  const ok = Math.abs(r) < 1e-6;
                  return (
                    <TableRow key={i}>
                      <TableCell className="font-semibold">
                        Eq. {i + 1}
                        <span className="sr-only">
                          of {n}
                        </span>
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        {fmt(axVector[i], 8)}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        {fmt(vector[i], 8)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-center",
                          Math.abs(r) >= 1e-3 ? "text-destructive" : "",
                        )}
                      >
                        {fmt(r, 6)}
                      </TableCell>
                      <TableCell className="text-center">
                        {ok ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[#4a6b45] dark:text-[#A7C4A0] inline"
                            aria-label="small residual"
                          />
                        ) : (
                          <XCircle
                            className="h-4 w-4 text-amber-500 inline"
                            aria-label="notable residual"
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
