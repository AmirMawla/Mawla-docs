import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { healthService } from "@/lib/container";

export const GET = withErrorHandler(async () => {
  const { ok } = await healthService.check();
  if (!ok) {
    return NextResponse.json(
      { status: "error", error: "Database unreachable" },
      { status: 503 }
    );
  }
  return NextResponse.json({ status: "ok", database: "connected" });
});
