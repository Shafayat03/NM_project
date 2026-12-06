/**
 * Ready-made sample systems for testing and demonstration.
 */

export interface SampleSystem {
  id: string;
  name: string;
  description: string;
  tags: string[];
  matrix: string[][];
  vector: string[];
}

export const SAMPLES: SampleSystem[] = [
  {
    id: "classic",
    name: "Well-conditioned 3x3",
    description:
      "Strictly diagonally dominant system with the exact solution x = (1, 1, 1). Converges quickly for every method.",
    tags: ["Unique solution", "Diagonally dominant"],
    matrix: [["10", "1", "2"], ["1", "8", "3"], ["2", "3", "9"]],
    vector: ["13", "12", "14"],
  },
  {
    id: "pivoting",
    name: "Zero pivot (needs row swap)",
    description:
      "The first pivot is zero, so partial pivoting must swap rows. Exact solution x = (5/3, 2).",
    tags: ["Pivoting demo", "Unique solution"],
    matrix: [["0", "2"], ["3", "1"]],
    vector: ["4", "7"],
  },
  {
    id: "inconsistent",
    name: "Inconsistent system",
    description:
      "Two parallel constraints (1 and 1 summing to 2 and 3). rank(A) < rank([A|b]), so no solution exists.",
    tags: ["No solution"],
    matrix: [["1", "1"], ["1", "1"]],
    vector: ["2", "3"],
  },
  {
    id: "infinite",
    name: "Infinitely many solutions",
    description:
      "The second equation is twice the first. rank(A) = rank([A|b]) = 1 < 2, so one free variable remains.",
    tags: ["Rank deficient"],
    matrix: [["1", "1"], ["2", "2"]],
    vector: ["2", "4"],
  },
  {
    id: "dominant4",
    name: "Dominant 4x4 (iterative-friendly)",
    description:
      "Strictly diagonally dominant 4x4 system with x = (1, 2, 3, 4). Ideal for Jacobi and Gauss-Seidel convergence.",
    tags: ["Jacobi converges", "Gauss-Seidel converges"],
    matrix: [["6", "1", "0", "1"], ["1", "7", "1", "0"], ["0", "1", "8", "1"], ["1", "0", "1", "9"]],
    vector: ["12", "18", "30", "40"],
  },
  {
    id: "hilbert",
    name: "Hilbert matrix 4x4 (ill-conditioned)",
    description:
      "The classic ill-conditioned Hilbert matrix. Small residuals can still hide large forward errors - great for error analysis.",
    tags: ["Ill-conditioned", "Error analysis"],
    matrix: [
      ["1", "0.5", "0.3333333333", "0.25"],
      ["0.5", "0.3333333333", "0.25", "0.2"],
      ["0.3333333333", "0.25", "0.2", "0.1666666667"],
      ["0.25", "0.2", "0.1666666667", "0.1428571429"],
    ],
    vector: ["2.0833333333", "1.2833333333", "0.95", "0.7595238096"],
  },
];

export function getSample(id: string): SampleSystem | undefined {
  return SAMPLES.find((s) => s.id === id);
}

/**
 * Generates a random strictly diagonally dominant system with an integer
 * solution, so every method (including Jacobi and Gauss-Seidel) converges.
 */
export function generateRandomSystem(n: number): {
  matrix: string[][];
  vector: string[];
} {
  const xTrue = Array.from({ length: n }, () =>
    Math.floor(Math.random() * 10) - 4,
  );
  const A: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) {
      if (i === j) {
        row.push(0); // placeholder, filled after row sum is known
      } else {
        row.push(Math.floor(Math.random() * 5) - 2);
      }
    }
    const offSum = row.reduce((acc, v) => acc + Math.abs(v), 0);
    row[i] = offSum + 1 + Math.floor(Math.random() * 5);
    A.push(row);
  }
  const b = A.map((row) => row.reduce((acc, v, j) => acc + v * xTrue[j], 0));
  return {
    matrix: A.map((row) => row.map((v) => String(v))),
    vector: b.map((v) => String(v)),
  };
}
