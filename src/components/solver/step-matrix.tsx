"use client";

import * as React from "react";
import { motion } from "framer-motion";
import type { MatrixSnapshot } from "@/lib/numerical/types";
import { cn } from "@/lib/utils";

interface MatrixViewProps {
  snapshot: MatrixSnapshot;
  headers?: string[];
  stepKey: string | number;
}

/**
 * Renders a read-only matrix snapshot with brackets, optional column
 * dividers (e.g. between A and b, or A and I) and step highlighting.
 */
export function MatrixView({ snapshot, headers, stepKey }: MatrixViewProps) {
  const rows = snapshot.matrix;
  const width = rows[0]?.length ?? 0;
  const dividers = React.useMemo(
    () => new Set(snapshot.dividers ?? []),
    [snapshot.dividers],
  );

  const gridCols = `repeat(${width + dividers.size}, minmax(3.2rem, auto))`;

  const cellFor = (r: number, c: number) => {
    const isPivot = snapshot.pivot?.row === r && snapshot.pivot?.col === c;
    const changed = snapshot.changedRows?.includes(r);
    const isRef = snapshot.refRow === r && !isPivot;
    return cn(
      "rounded-md px-1.5 py-1.5 text-center font-mono text-xs sm:text-sm min-w-[3rem] transition-colors",
      isPivot
        ? "bg-primary text-primary-foreground font-bold ring-2 ring-primary/40"
        : changed
          ? "bg-[#A7C4A0]/40 dark:bg-primary/15 text-foreground"
          : isRef
            ? "bg-amber-500/15 dark:bg-[#FBBF24]/15 text-foreground"
            : "bg-muted/50 text-foreground",
    );
  };

  const headerGrid = () => (
    <div className="grid gap-1 mb-1" style={{ gridTemplateColumns: gridCols }}>
      {Array.from({ length: width }, (_, c) => (
        <React.Fragment key={`h-${c}`}>
          <span className="text-[11px] text-muted-foreground text-center font-mono">
            {headers?.[c] ?? ""}
          </span>
          {dividers.has(c) && <span aria-hidden="true" />}
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <motion.div
      key={stepKey}
      initial={{ opacity: 0.4, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="flex items-stretch min-w-max"
    >
      <div
        aria-hidden="true"
        className="w-1.5 rounded-l-md border-y-2 border-l-2 border-foreground/60"
      />
      <div className="px-1.5 sm:px-2">
        {headers && headers.length === width && headerGrid()}
        {rows.map((row, r) => (
          <div
            key={`row-${r}`}
            className="grid gap-1 items-center"
            style={{ gridTemplateColumns: gridCols }}
          >
            {row.map((val, c) => (
              <React.Fragment key={`cell-${r}-${c}`}>
                <div className={cellFor(r, c)}>{val}</div>
                {dividers.has(c) && (
                  <div
                    aria-hidden="true"
                    className="w-px self-stretch bg-foreground/40 my-1"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="w-1.5 rounded-r-md border-y-2 border-r-2 border-foreground/60"
      />
    </motion.div>
  );
}
