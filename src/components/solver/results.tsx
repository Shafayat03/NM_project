"use client";

import * as React from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Film,
  Gauge,
  Info,
  ListOrdered,
  Sigma,
  Timer,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sub } from "@/lib/numerical/format";
import {
  getMethod,
  type CompareResponse,
  type SolveResponse,
} from "@/lib/numerical/types";
import { StepPlayer } from "./step-player";
import { IterationView, StatusBadge } from "./iteration-view";
import { ErrorAnalysisPanel } from "./error-analysis";
import { ComparisonPanel } from "./comparison";

interface ResultsPanelProps {
  result: SolveResponse | null;
  compare: CompareResponse | null;
  comparing: boolean;
  onRunAll: () => void;
  matrix: number[][];
  vector: number[];
}

export function ResultsPanel({
  result,
  compare,
  comparing,
  onRunAll,
  matrix,
  vector,
}: ResultsPanelProps) {
  const [tab, setTab] = React.useState("steps");

  // When a comparison arrives without a solve result, jump to the comparison tab.
  React.useEffect(() => {
    if (!result && compare) setTab("comparison");
  }, [result, compare]);

  if (!result && !compare) return null;

  const method = result ? getMethod(result.method) : null;
  const isIterative = result ? method!.category === "iterative" : false;
  const hasSolution = result?.solution != null;

  return (
    <div className="space-y-6">
      {result && (
        <Card aria-live="polite">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-lg">{method!.name}</CardTitle>
              <StatusBadge status={result.status} />
              <Badge variant="outline" className="gap-1">
                <Timer className="h-3 w-3" aria-hidden="true" />
                {result.timeMs.toFixed(2)} ms
              </Badge>
              {isIterative && (
                <Badge variant="outline" className="gap-1">
                  <ListOrdered className="h-3 w-3" aria-hidden="true" />
                  {Math.max(0, result.iterations.length - 1)} iterations
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {result.statusMessage}
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 lg:grid-cols-2">
            {/* Computed solution */}
            <div className="rounded-lg border bg-muted/20 p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Computed solution
              </p>
              {hasSolution && result.solution ? (
                <div className="flex flex-wrap gap-1.5">
                  {result.solution.map((v, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-md bg-background border px-2 py-1 font-mono text-sm"
                      title={`x${sub(i + 1)}`}
                    >
                      <span className="text-muted-foreground text-xs">
                        x{sub(i + 1)} =
                      </span>
                      <span className="font-semibold">{v.toFixed(6)}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                  No numeric solution from this method for this system.
                </p>
              )}
            </div>

            {/* Exact solution */}
            <div className="rounded-lg border bg-muted/20 p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Sigma className="h-3.5 w-3.5" aria-hidden="true" />
                Exact solution (rational arithmetic)
              </p>
              {result.exact.type === "unique" && result.exact.solution ? (
                <div className="flex flex-wrap gap-1.5">
                  {result.exact.solution.map((s, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-md bg-background border px-2 py-1 font-mono text-sm"
                    >
                      <span className="text-muted-foreground text-xs">
                        x{sub(i + 1)} =
                      </span>
                      <span className="font-semibold">{s}</span>
                      {result.exact.decimalSolution && (
                        <span className="text-muted-foreground text-xs">
                          ({result.exact.decimalSolution[i].toFixed(6)})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : result.exact.type === "infinite-solutions" &&
                result.exact.particular ? (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1.5">
                    {result.exact.particular.map((s, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-md bg-background border px-2 py-1 font-mono text-sm"
                      >
                        <span className="text-muted-foreground text-xs">
                          x{sub(i + 1)} =
                        </span>
                        <span className="font-semibold">{s}</span>
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Particular solution with free variable
                    {result.exact.freeVariables.length > 1 ? "s" : ""} x
                    {sub(result.exact.freeVariables[0] ?? 0)}
                    {result.exact.freeVariables.length > 1 &&
                      `..x${sub(
                        result.exact.freeVariables[
                          result.exact.freeVariables.length - 1
                        ],
                      )}`}{" "}
                    set to zero - infinitely many solutions exist.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-destructive flex items-center gap-1.5">
                  <Info className="h-4 w-4" aria-hidden="true" />
                  The system is inconsistent: no solution exists.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList
          className="grid w-full grid-cols-3"
          aria-label="Result views"
        >
          <TabsTrigger value="steps" className="gap-1.5">
            <Film className="h-4 w-4 hidden sm:inline" aria-hidden="true" />
            {isIterative ? "Iteration History" : "Step-by-Step"}
          </TabsTrigger>
          <TabsTrigger
            value="analysis"
            className="gap-1.5"
            disabled={!result}
          >
            <Gauge className="h-4 w-4 hidden sm:inline" aria-hidden="true" />
            Error Analysis
          </TabsTrigger>
          <TabsTrigger value="comparison" className="gap-1.5">
            <BarChart3
              className="h-4 w-4 hidden sm:inline"
              aria-hidden="true"
            />
            Comparison
          </TabsTrigger>
        </TabsList>

        <TabsContent value="steps" className="mt-4">
          {result ? (
            isIterative ? (
              <IterationView
                key={`${result.method}-${result.iterations.length}-${result.timeMs}`}
                records={result.iterations}
                n={result.n}
                status={result.status}
                convergenceFactor={result.convergenceFactor}
                hasExact={result.exact.type === "unique"}
              />
            ) : (
              <StepPlayer
                key={`${result.method}-${result.steps.length}-${result.timeMs}`}
                steps={result.steps}
                inversion={result.method === "matrix-inversion"}
              />
            )
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Solve the system first to see the step-by-step walkthrough.
            </p>
          )}
        </TabsContent>

        <TabsContent value="analysis" className="mt-4">
          {result ? (
            <ErrorAnalysisPanel
              analysis={result.analysis}
              exact={result.exact}
              hasSolution={hasSolution}
              matrix={matrix}
              vector={vector}
              solution={result.solution}
            />
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Solve the system first to see the error analysis.
            </p>
          )}
        </TabsContent>

        <TabsContent value="comparison" className="mt-4">
          <ComparisonPanel
            compare={compare}
            comparing={comparing}
            onRunAll={onRunAll}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
