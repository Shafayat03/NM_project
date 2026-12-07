"use client";

import * as React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePlayer } from "@/lib/player";
import { fmt, fmtExp, sub } from "@/lib/numerical/format";
import type { IterationRecord, SolveStatus } from "@/lib/numerical/types";
import { cn } from "@/lib/utils";

const SPEEDS = [
  { label: "0.5x", ms: 2800 },
  { label: "1x", ms: 1400 },
  { label: "2x", ms: 700 },
  { label: "4x", ms: 350 },
];

const clampErr = (v: number | null) =>
  v === null || !Number.isFinite(v) ? null : Math.max(v, 1e-17);

const STATUS_META: Record<
  SolveStatus,
  { label: string; className: string; icon: React.ReactNode }
> = {
  converged: {
    label: "Converged",
    className: "bg-primary text-primary-foreground",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  solved: {
    label: "Solved",
    className: "bg-primary text-primary-foreground",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  "max-iterations": {
    label: "Iteration limit reached",
    className: "bg-amber-500/20 text-amber-700 dark:text-[#FBBF24]",
    icon: <Clock className="h-3.5 w-3.5" />,
  },
  diverged: {
    label: "Diverged",
    className: "bg-destructive text-white",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
  singular: {
    label: "Singular",
    className: "bg-destructive text-white",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
  "no-solution": {
    label: "No solution",
    className: "bg-destructive text-white",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
  "infinite-solutions": {
    label: "Infinite solutions",
    className: "bg-amber-500/20 text-amber-700 dark:text-[#FBBF24]",
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
  },
  "zero-diagonal": {
    label: "Zero diagonal",
    className: "bg-destructive text-white",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
};

export function StatusBadge({ status }: { status: SolveStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge className={cn(meta.className, "gap-1 border-transparent")}>
      {meta.icon}
      {meta.label}
    </Badge>
  );
}

interface IterationViewProps {
  records: IterationRecord[];
  n: number;
  status: SolveStatus;
  convergenceFactor: number | null;
  hasExact: boolean;
}

/**
 * Iteration history for Jacobi / Gauss-Seidel: a synchronized convergence
 * chart + table, driven by the same playback controls.
 */
export function IterationView({
  records,
  n,
  status,
  convergenceFactor,
  hasExact,
}: IterationViewProps) {
  const [speedIdx, setSpeedIdx] = React.useState(1);
  const player = usePlayer(Math.max(1, records.length), SPEEDS[speedIdx].ms);
  const tableRef = React.useRef<HTMLDivElement>(null);

  const chartData = React.useMemo(() => {
    return records.slice(0, player.index + 1).map((r) => ({
      k: r.k,
      stepError: clampErr(r.stepError),
      trueError: clampErr(r.trueError),
    }));
  }, [records, player.index]);

  // Keep the highlighted row visible during playback.
  React.useEffect(() => {
    if (!player.playing || !tableRef.current) return;
    const row = tableRef.current.querySelector(
      `tr[data-iter="${player.index}"]`,
    );
    row?.scrollIntoView({ block: "nearest" });
  }, [player.index, player.playing]);

  const hasTrue = hasExact && records.some((r) => r.trueError !== null);

  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 px-6 text-center">
        <StatusBadge status={status} />
        <p className="text-sm text-muted-foreground max-w-md">
          The method stopped before producing any iteration - no iteration
          history to visualize. Check the status message above and the error
          analysis tab for details.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={status} />
        {records.length > 0 && (
          <span className="text-sm text-muted-foreground">
            {records.length - 1} iteration{records.length === 2 ? "" : "s"}
          </span>
        )}
        {convergenceFactor !== null && (
          <span className="text-sm text-muted-foreground">
            Convergence factor ≈{" "}
            <span className="font-mono text-foreground">
              {fmt(convergenceFactor, 4)}
            </span>
          </span>
        )}
      </div>

      {/* Convergence chart */}
      <div className="rounded-lg border bg-card p-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
          Convergence (log scale)
        </p>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="k"
                tick={{ fontSize: 11 }}
                label={{
                  value: "iteration k",
                  position: "insideBottom",
                  offset: -2,
                  fontSize: 11,
                }}
                height={38}
              />
              <YAxis
                scale="log"
                domain={["auto", "auto"]}
                tickFormatter={fmtExp}
                tick={{ fontSize: 11 }}
                width={58}
              />
              <Tooltip
                formatter={(v) => (typeof v === "number" ? v.toExponential(3) : v)}
                labelFormatter={(k) => `iteration ${k}`}
                contentStyle={{ fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="stepError"
                name={"\u2016x\u2096 - x\u2096\u208B\u2081\u2016\u221E"}
                stroke="#7C3AED"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              {hasTrue && (
                <Line
                  type="monotone"
                  dataKey="trueError"
                  name={"\u2016x\u2096 - x*\u2016\u221E"}
                  stroke="#d97706"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Playback controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" onClick={player.reset} aria-label="Reset playback">
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={player.prev} disabled={player.index === 0} aria-label="Previous iteration">
          <SkipBack className="h-4 w-4" />
        </Button>
        <Button size="icon" onClick={player.toggle} aria-label={player.playing ? "Pause" : "Play"}>
          {player.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <Button variant="outline" size="icon" onClick={player.next} disabled={player.atEnd} aria-label="Next iteration">
          <SkipForward className="h-4 w-4" />
        </Button>
        <Select value={String(speedIdx)} onValueChange={(v) => setSpeedIdx(Number(v))}>
          <SelectTrigger className="w-[90px] h-9" aria-label="Playback speed">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SPEEDS.map((s, i) => (
              <SelectItem key={s.label} value={String(i)}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground font-mono ml-auto">
          Iteration {player.index} / {records.length - 1}
        </span>
      </div>
      <Progress value={((player.index + 1) / records.length) * 100} aria-label="Iteration progress" />

      {/* Iteration table */}
      <div
        ref={tableRef}
        className="rounded-lg border max-h-80 overflow-y-auto solver-scroll"
      >
        <Table>
          <TableHeader className="sticky top-0 bg-background z-10">
            <TableRow>
              <TableHead className="w-14 text-center">k</TableHead>
              {Array.from({ length: n }, (_, i) => (
                <TableHead key={i} className="text-center font-mono">
                  x{sub(i + 1)}
                </TableHead>
              ))}
              <TableHead className="text-center font-mono">
                {"\u2016\u0394x\u2016\u221E"}
              </TableHead>
              {hasTrue && (
                <TableHead className="text-center font-mono">
                  {"\u2016x\u2096 - x*\u2016\u221E"}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((r, i) => (
              <TableRow
                key={r.k}
                data-iter={i}
                onClick={() => player.goto(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    player.goto(i);
                  }
                }}
                tabIndex={0}
                aria-label={`Go to iteration ${r.k}`}
                className={cn(
                  "cursor-pointer font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  i === player.index && "bg-primary/10",
                )}
              >
                <TableCell className="text-center font-semibold">{r.k}</TableCell>
                {r.x.map((v, j) => (
                  <TableCell key={j} className="text-center">
                    {fmt(v, 8)}
                  </TableCell>
                ))}
                <TableCell className="text-center text-muted-foreground">
                  {r.stepError === null ? "-" : fmt(r.stepError, 4)}
                </TableCell>
                {hasTrue && (
                  <TableCell className="text-center text-muted-foreground">
                    {r.trueError === null ? "-" : fmt(r.trueError, 4)}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        Click any row to jump to that iteration. The chart grows as the
        playback advances so you can watch the error fall iteration by
        iteration.
      </p>
    </div>
  );
}
