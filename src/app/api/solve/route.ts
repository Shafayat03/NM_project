import { NextResponse } from "next/server";
import { runSolve, SolverInputError } from "@/lib/numerical";
import type { SolveRequest } from "@/lib/numerical/types";

/**
 * POST /api/solve
 * Solves Ax = b with the requested numerical method and returns the
 * solution, step-by-step snapshots, iteration history and error analysis.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "invalid-input",
        message: "Request body must be valid JSON.",
      },
      { status: 400 },
    );
  }

  try {
    const req = body as SolveRequest;
    if (!req || typeof req !== "object") {
      throw new SolverInputError("Missing solve request payload.");
    }
    const result = runSolve(req);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof SolverInputError) {
      return NextResponse.json(
        {
          ok: false,
          error: "invalid-input",
          message: e.message,
          cellErrors: e.cellErrors,
        },
        { status: 400 },
      );
    }
    console.error("[/api/solve] unexpected error:", e);
    return NextResponse.json(
      {
        ok: false,
        error: "internal",
        message: "The solver encountered an unexpected error.",
      },
      { status: 500 },
    );
  }
}
