"use client";

import * as React from "react";
import {
  ArrowLeftRight,
  LayoutGrid,
  RefreshCcw,
  Repeat,
  Triangle,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sub } from "@/lib/numerical/format";
import { METHODS, type MethodId } from "@/lib/numerical/types";
import { cn } from "@/lib/utils";

const METHOD_ICONS: Record<MethodId, LucideIcon> = {
  gaussian: Triangle,
  "gauss-jordan": LayoutGrid,
  "matrix-inversion": ArrowLeftRight,
  jacobi: Repeat,
  "gauss-seidel": RefreshCcw,
};

interface MethodPanelProps {
  method: MethodId;
  onMethodChange: (m: MethodId) => void;
  n: number;
  x0: string[];
  onX0Change: (i: number, v: string) => void;
  tolerance: string;
  onToleranceChange: (v: string) => void;
  maxIterations: string;
  onMaxIterationsChange: (v: string) => void;
}

export function MethodPanel({
  method,
  onMethodChange,
  n,
  x0,
  onX0Change,
  tolerance,
  onToleranceChange,
  maxIterations,
  onMaxIterationsChange,
}: MethodPanelProps) {
  const selected = METHODS.find((m) => m.id === method)!;
  const isIterative = selected.category === "iterative";

  return (
    <div className="space-y-4">
      <div
        className="grid gap-2"
        role="radiogroup"
        aria-label="Numerical method"
      >
        {METHODS.map((m) => {
          const Icon = METHOD_ICONS[m.id];
          const active = m.id === method;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onMethodChange(m.id)}
              className={cn(
                "flex items-center gap-3 rounded-lg border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "border-primary bg-primary/5 ring-2 ring-primary/25"
                  : "bg-card hover:border-primary/40 hover:bg-accent/50",
              )}
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-[#C9B9D9] dark:text-[#E9D5FF]",
                )}
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold leading-tight">
                    {m.name}
                  </span>
                  <Badge
                    variant="secondary"
                    className="text-[10px] px-1.5 py-0"
                  >
                    {m.category === "direct" ? "Direct" : "Iterative"}
                  </Badge>
                </span>
                <span className="block text-xs text-muted-foreground leading-snug mt-0.5">
                  {m.tagline}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {isIterative && (
        <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Iteration settings
          </div>
          <div className="space-y-2">
            <Label className="text-xs">
              Initial guess x{"\u2080"}
            </Label>
            <div
              className="grid gap-1.5 flex-wrap"
              style={{ gridTemplateColumns: `repeat(${n}, 3.4rem)` }}
            >
              {Array.from({ length: n }, (_, i) => (
                <Input
                  key={`x0-${i}`}
                  value={x0[i] ?? "0"}
                  inputMode="decimal"
                  aria-label={`Initial guess x${sub(i + 1)}`}
                  onChange={(e) => onX0Change(i, e.target.value)}
                  className="h-8 text-center font-mono text-xs px-1"
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="tolerance" className="text-xs">
                Tolerance
              </Label>
              <Input
                id="tolerance"
                value={tolerance}
                inputMode="decimal"
                onChange={(e) => onToleranceChange(e.target.value)}
                className="h-8 font-mono text-xs"
                placeholder="1e-8"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max-iterations" className="text-xs">
                Max iterations
              </Label>
              <Input
                id="max-iterations"
                value={maxIterations}
                inputMode="numeric"
                onChange={(e) => onMaxIterationsChange(e.target.value)}
                className="h-8 font-mono text-xs"
                placeholder="100"
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            Iterative methods are guaranteed to converge for strictly
            diagonally dominant systems. Check the error analysis panel for
            dominance and condition information.
          </p>
        </div>
      )}
    </div>
  );
}
