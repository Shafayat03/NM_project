"use client";

import * as React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { METHODS } from "@/lib/numerical/types";

const DETAILS: Record<string, { principle: string; algorithm: string; notes: string }> = {
  gaussian: {
    principle:
      "Gaussian elimination transforms the augmented matrix [A|b] into an upper triangular form using elementary row operations, then recovers the unknowns with back substitution.",
    algorithm:
      "For each column, the row with the largest absolute value in that column (from the pivot row downward) is swapped into the pivot position - partial pivoting. Entries below each pivot are then eliminated with row operations Ri <- Ri - m*Rk, where the multiplier m = a_ik / a_kk. Once the matrix is upper triangular, back substitution computes x_n first and works upward.",
    notes:
      "Partial pivoting keeps multipliers bounded by 1 in magnitude, which controls round-off error growth. It needs about n^3/3 multiplications for the elimination phase.",
  },
  "gauss-jordan": {
    principle:
      "Gauss-Jordan pushes row operations all the way to reduced row echelon form (RREF), so the coefficient part becomes the identity matrix and the answer can be read off directly.",
    algorithm:
      "Each pivot row is scaled to make the pivot 1, then every other row (not only the ones below) is cleared in the pivot column. Rank and consistency information falls out naturally: if a row becomes 0 = nonzero the system is inconsistent, and pivot columns fewer than n signal free variables and infinitely many solutions.",
    notes:
      "About 50% more arithmetic than plain Gaussian elimination, but it directly detects unique, none and infinitely many solutions and produces the inverse matrix when applied to [A|I].",
  },
  "matrix-inversion": {
    principle:
      "If A is invertible, the solution of Ax = b is x = A^-1 b. The inverse is obtained by row-reducing [A|I]: the elementary operations that turn A into I turn I into A^-1.",
    algorithm:
      "Gauss-Jordan elimination is applied to the augmented [A|I] matrix with partial pivoting. When the left block reaches the identity, the right block holds A^-1. The solution is then the matrix-vector product x = A^-1 b, computed row by row as a weighted sum of the constants.",
    notes:
      "Conceptually simple but the most expensive of the direct methods, and it only exists for square nonsingular matrices. It is most useful when solving many systems with the same A.",
  },
  jacobi: {
    principle:
      "The Jacobi method solves each equation for its own unknown, using only values from the previous iteration on the right-hand side.",
    algorithm:
      "Starting from an initial guess x0, each iteration computes x_i^(k+1) = (b_i - sum of a_ij * x_j^(k) for j != i) / a_ii. Iteration stops when ||x^(k+1) - x^(k)|| drops below the tolerance, and divergence is detected when the error blows up.",
    notes:
      "Convergence is guaranteed for strictly diagonally dominant matrices, and more generally when the spectral radius of the iteration matrix D^-1(L+U) is below 1. Convergence is typically slower than Gauss-Seidel.",
  },
  "gauss-seidel": {
    principle:
      "Gauss-Seidel is the 'latest information' variant of Jacobi: as soon as a component is updated in an iteration, all subsequent computations within that same iteration use the new value.",
    algorithm:
      "Each iteration sweeps the equations in order, computing x_i^(k+1) = (b_i - sum over j<i of a_ij * x_j^(k+1) - sum over j>i of a_ij * x_j^(k)) / a_ii, then measures the step error ||x^(k+1) - x^(k)||.",
    notes:
      "Usually converges about twice as fast as Jacobi and can converge for some systems where Jacobi diverges. Like Jacobi, strict diagonal dominance guarantees convergence.",
  },
};

export function MethodReference() {
  return (
    <Accordion type="single" collapsible className="w-full">
      {METHODS.map((m, i) => (
        <AccordionItem key={m.id} value={m.id}>
          <AccordionTrigger className="text-sm font-semibold">
            <span className="flex items-center gap-2">
              <span className="text-muted-foreground font-mono text-xs">
                {i + 1}.
              </span>
              {m.name}
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-2 text-sm text-muted-foreground">
            <p>{DETAILS[m.id].principle}</p>
            <p>{DETAILS[m.id].algorithm}</p>
            <p className="text-xs border-l-2 border-primary/50 pl-3 py-1">
              {DETAILS[m.id].notes}
            </p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
