import { NextResponse } from "next/server";
import { runCompare, SolverInputError } from "@/lib/numerical";
import type { SolveRequest } from "@/lib/numerical/types";

/**
 * POST /api/compare
 * Runs all five numerical methods on the same system and returns their
 * timing, iteration counts, residuals and accuracy for comparison.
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
      throw new SolverInputError("Missing compare request payload.");
    }
    const result = runCompare(req);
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
    console.error("[/api/compare] unexpected error:", e);
    return NextResponse.json(
      {
        ok: false,
        error: "internal",
        message: "The comparison encountered an unexpected error.",
      },
      { status: 500 },
    );
  }
}
