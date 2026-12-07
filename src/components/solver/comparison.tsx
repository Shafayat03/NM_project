"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Loader2, PlayCircle, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "./iteration-view";
import { getMethod, type CompareEntry, type CompareResponse } from "@/lib/numerical/types";
import { fmt, fmtExp } from "@/lib/numerical/format";
import { cn } from "@/lib/utils";

const BAR_COLORS = ["#5A2E7A", "#A855F7", "#C9B9D9", "#FBBF24", "#A7C4A0"];

interface ComparisonPanelProps {
  compare: CompareResponse | null;
  comparing: boolean;
  onRunAll: () => void;
}

export function ComparisonPanel({
  compare,
  comparing,
  onRunAll,
}: ComparisonPanelProps) {
  if (!compare) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-lg border border-dashed py-12 px-6 text-center">
        <PlayCircle className="h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
        <div>
          <p className="font-medium">No comparison data yet</p>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            Run all five methods on the current system to compare their
            running time, iteration count, residual error and accuracy side
            by side.
          </p>
        </div>
        <Button onClick={onRunAll} disabled={comparing}>
          {comparing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Running all methods...
            </>
          ) : (
            <>
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Run All &amp; Compare
            </>
          )}
        </Button>
      </div>
    );
  }

  const { entries, fastest, mostAccurate } = compare;
  const chartData = entries.map((e) => ({
    name: getMethod(e.method).short,
    method: e.method,
    time: Math.round(e.timeMs * 1000) / 1000,
    steps: e.stepsOrIterations,
  }));

  return (
    <div className="space-y-5">
      <div className="overflow-x-auto rounded-lg border solver-scroll">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Method</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">
                Steps / Iterations
              </TableHead>
              <TableHead className="text-right">Time (ms)</TableHead>
              <TableHead className="text-right font-mono text-xs">
                {"\u2016r\u2016\u2082"}
              </TableHead>
              <TableHead className="text-right font-mono text-xs">
                Rel. {"\u2016r\u2016\u2082"}
              </TableHead>
              <TableHead className="text-right font-mono text-xs">
                Fwd. err.
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((e: CompareEntry) => {
              const m = getMethod(e.method);
              return (
                <TableRow
                  key={e.method}
                  className={cn(
                    (e.method === fastest || e.method === mostAccurate) &&
                      "bg-primary/5",
                  )}
                >
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      {m.name}
                      {e.method === fastest && (
                        <Badge className="bg-primary text-primary-foreground gap-1 border-transparent text-[10px]">
                          <Trophy className="h-3 w-3" /> fastest
                        </Badge>
                      )}
                      {e.method === mostAccurate && (
                        <Badge className="bg-primary/80 text-primary-foreground gap-1 border-transparent text-[10px]">
                          <Trophy className="h-3 w-3" /> most accurate
                        </Badge>
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[10px]">
                      {e.category === "direct" ? "Direct" : "Iterative"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={e.status} />
                  </TableCell>
                  <TableCell className="text-center font-mono">
                    {e.stepsOrIterations}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {e.timeMs.toFixed(3)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {e.absoluteResidual === null
                      ? "-"
                      : fmtExp(e.absoluteResidual)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {e.relativeResidual === null
                      ? "-"
                      : fmtExp(e.relativeResidual)}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {e.forwardError === null ? "-" : fmtExp(e.forwardError)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Running time (ms)
          </p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => v.toFixed(1)}
                  width={46}
                />
                <Tooltip
                  formatter={(v) => [`${v} ms`, "time"]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="time" radius={[4, 4, 0, 0]}>
                  {chartData.map((d, i) => (
                    <Cell
                      key={d.method}
                      fill={BAR_COLORS[i % BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-lg border bg-card p-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Steps / iterations
          </p>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} width={40} allowDecimals={false} />
                <Tooltip
                  formatter={(v) => [v, "count"]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="steps" radius={[4, 4, 0, 0]}>
                  {chartData.map((d, i) => (
                    <Cell
                      key={d.method}
                      fill={BAR_COLORS[(i + 2) % BAR_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        For direct methods the step count includes pivot searches, row
        operations and back substitution; for iterative methods it is the
        number of iteration cycles. Residual and forward-error columns are
        shown in scientific notation. {compare.exact.type === "unique" &&
          "The exact rational solution is used as the forward-error reference."}
      </p>
    </div>
  );
}

export function ComparisonSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-48 w-full" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-52 w-full" />
      </div>
    </div>
  );
}
