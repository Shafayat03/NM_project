"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { sub } from "@/lib/numerical/format";
import { cn } from "@/lib/utils";

interface MatrixInputProps {
  n: number;
  matrix: string[][];
  vector: string[];
  invalid: Set<string>;
  onCellChange: (row: number, col: number, value: string) => void;
  onVectorChange: (row: number, value: string) => void;
}

/**
 * Editable coefficient matrix A (n x n) and constant vector b (n x 1),
 * rendered with classic matrix brackets and a divider before the b column.
 */
export function MatrixInput({
  n,
  matrix,
  vector,
  invalid,
  onCellChange,
  onVectorChange,
}: MatrixInputProps) {
  const gridCols = `repeat(${n}, 3.6rem) 10px 3.6rem`;

  const invalidClass = (key: string) =>
    invalid.has(key)
      ? "border-destructive text-destructive focus-visible:ring-destructive/50"
      : "";

  return (
    <div className="overflow-x-auto pb-1" role="group" aria-label="System input">
      <div className="flex items-stretch min-w-max mx-auto py-1">
        <div
          aria-hidden="true"
          className="w-1.5 rounded-l-md border-y-2 border-l-2 border-foreground/50"
        />
        <div className="px-1.5 sm:px-2">
          {/* Column headers */}
          <div
            className="grid gap-1 mb-1 items-end"
            style={{ gridTemplateColumns: gridCols }}
          >
            {Array.from({ length: n }, (_, c) => (
              <span
                key={`h${c}`}
                className="text-xs text-muted-foreground text-center font-mono"
              >
                x{sub(c + 1)}
              </span>
            ))}
            <span aria-hidden="true" />
            <span className="text-xs text-muted-foreground text-center font-mono">
              b
            </span>
          </div>

          {/* Rows */}
          {Array.from({ length: n }, (_, r) => (
            <div
              key={`r${r}`}
              className="grid gap-1 items-center"
              style={{ gridTemplateColumns: gridCols }}
            >
              {Array.from({ length: n }, (_, c) => (
                <Input
                  key={`c${r}-${c}`}
                  value={matrix[r]?.[c] ?? ""}
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label={`Coefficient A row ${r + 1} column ${c + 1}`}
                  onChange={(e) => onCellChange(r, c, e.target.value)}
                  className={cn(
                    "h-9 text-center font-mono text-sm px-1",
                    invalidClass(`${r},${c}`),
                  )}
                />
              ))}
              <div
                aria-hidden="true"
                className="w-px self-stretch bg-foreground/30 my-1"
              />
              <Input
                value={vector[r] ?? ""}
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                aria-label={`Constant b row ${r + 1}`}
                onChange={(e) => onVectorChange(r, e.target.value)}
                className={cn(
                  "h-9 text-center font-mono text-sm px-1 bg-muted/40",
                  invalidClass(`b,${r}`),
                )}
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="w-1.5 rounded-r-md border-y-2 border-r-2 border-foreground/50"
        />
      </div>
    </div>
  );
}
