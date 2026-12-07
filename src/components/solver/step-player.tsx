"use client";

import * as React from "react";
import {
  ChevronsRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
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
import { usePlayer } from "@/lib/player";
import { sub } from "@/lib/numerical/format";
import type { SolveStep } from "@/lib/numerical/types";
import { MatrixView } from "./step-matrix";
import { cn } from "@/lib/utils";

const SPEEDS = [
  { label: "0.5x", ms: 2800 },
  { label: "1x", ms: 1400 },
  { label: "2x", ms: 700 },
  { label: "4x", ms: 350 },
];

const KIND_LABELS: Record<SolveStep["kind"], string> = {
  init: "Start",
  pivot: "Pivot",
  eliminate: "Elimination",
  scale: "Scale",
  "back-substitute": "Back substitution",
  multiply: "Multiplication",
  result: "Solution",
};

const KIND_COLORS: Record<SolveStep["kind"], string> = {
  init: "bg-secondary text-secondary-foreground",
  pivot: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  eliminate: "bg-[#A7C4A0]/30 text-[#4a6b45] dark:bg-[#FBBF24]/20 dark:text-[#FBBF24]",
  scale: "bg-primary/10 text-primary",
  "back-substitute": "bg-primary/10 text-primary",
  multiply: "bg-primary/10 text-primary",
  result: "bg-primary text-primary-foreground",
};

interface StepPlayerProps {
  steps: SolveStep[];
  inversion: boolean;
}

export function StepPlayer({ steps, inversion }: StepPlayerProps) {
  const [speedIdx, setSpeedIdx] = React.useState(1);
  const player = usePlayer(steps.length, SPEEDS[speedIdx].ms);
  const step = steps[player.index];

  const headers = React.useMemo(() => {
    if (!steps.length) return [];
    const width = steps[0].snapshot.matrix[0]?.length ?? 0;
    if (inversion) {
      const n = width / 2;
      return [
        ...Array.from({ length: n }, (_, i) => `x${sub(i + 1)}`),
        ...Array.from({ length: n }, (_, i) => `e${sub(i + 1)}`),
      ];
    }
    return [
      ...Array.from({ length: width - 1 }, (_, i) => `x${sub(i + 1)}`),
      "b",
    ];
  }, [steps, inversion]);

  if (!step) return null;

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={player.reset}
          aria-label="Reset playback"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={player.prev}
          disabled={player.index === 0}
          aria-label="Previous step"
        >
          <SkipBack className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          onClick={player.toggle}
          aria-label={player.playing ? "Pause" : "Play"}
          className="h-9 w-9"
        >
          {player.playing ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={player.next}
          disabled={player.atEnd}
          aria-label="Next step"
        >
          <SkipForward className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={player.end}
          disabled={player.atEnd}
          aria-label="Jump to final step"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>

        <Select
          value={String(speedIdx)}
          onValueChange={(v) => setSpeedIdx(Number(v))}
        >
          <SelectTrigger
            className="w-[90px] h-9"
            aria-label="Playback speed"
          >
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
          Step {player.index + 1} / {steps.length}
        </span>
      </div>

      <Progress
        value={((player.index + 1) / steps.length) * 100}
        aria-label="Step progress"
      />

      {/* Step description */}
      <div className="rounded-lg border bg-muted/30 p-4">
        <div className="flex items-center gap-2 flex-wrap mb-1.5">
          <Badge className={cn(KIND_COLORS[step.kind], "border-transparent")}>
            {KIND_LABELS[step.kind]}
          </Badge>
          <span className="text-sm font-semibold">{step.title}</span>
        </div>
        <p className="font-mono text-sm sm:text-base">{step.description}</p>
        {step.detail && (
          <p className="text-xs text-muted-foreground font-mono mt-1.5">
            {step.detail}
          </p>
        )}
      </div>

      {/* Matrix snapshot */}
      <div className="overflow-x-auto pb-1 flex justify-center">
        <MatrixView
          snapshot={step.snapshot}
          headers={headers}
          stepKey={player.index}
        />
      </div>

      {/* Step chips */}
      <div className="flex gap-1 flex-wrap" role="tablist" aria-label="Steps">
        {steps.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => player.goto(i)}
            aria-label={`Go to step ${i + 1}: ${s.title}`}
            aria-current={i === player.index}
            className={cn(
              "h-7 min-w-7 px-1.5 rounded-md text-[11px] font-mono transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              i === player.index
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent",
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
