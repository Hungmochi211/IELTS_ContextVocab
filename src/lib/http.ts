import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { FileValidationError } from "@/lib/storage";
import { ServiceError } from "@/services/lesson.service";

export function handleRouteError(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed.",
        details: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 422 }
    );
  }
  if (err instanceof FileValidationError) {
    return NextResponse.json(
      { error: err.message },
      { status: err.statusCode }
    );
  }
  if (err instanceof ServiceError) {
    return NextResponse.json(
      { error: err.message },
      { status: err.statusCode }
    );
  }
  console.error("[API Error]", err);
  const message =
    err instanceof Error ? err.message : "Internal server error.";
  return NextResponse.json({ error: message }, { status: 500 });
}
