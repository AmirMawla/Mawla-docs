import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { collabSyncService } from "@/lib/container";

export const POST = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const body = (await request.json().catch(() => null)) as {
      clientId?: unknown;
      epoch?: unknown;
      sinceSeq?: unknown;
      updateBase64?: unknown;
      awarenessBase64?: unknown;
      isSeed?: unknown;
    } | null;

    if (!body) {
      throw new ValidationError("Invalid JSON body");
    }
    if (typeof body.clientId !== "string" || !body.clientId.trim()) {
      throw new ValidationError("clientId must be a non-empty string");
    }
    if (
      body.epoch !== undefined &&
      (typeof body.epoch !== "number" || !Number.isInteger(body.epoch) || body.epoch < 0)
    ) {
      throw new ValidationError("epoch must be a non-negative integer");
    }
    if (
      body.sinceSeq !== undefined &&
      (typeof body.sinceSeq !== "number" || !Number.isInteger(body.sinceSeq) || body.sinceSeq < 0)
    ) {
      throw new ValidationError("sinceSeq must be a non-negative integer");
    }
    if (body.updateBase64 !== undefined && typeof body.updateBase64 !== "string") {
      throw new ValidationError("updateBase64 must be a string");
    }
    if (
      body.awarenessBase64 !== undefined &&
      typeof body.awarenessBase64 !== "string"
    ) {
      throw new ValidationError("awarenessBase64 must be a string");
    }
    if (body.isSeed !== undefined && typeof body.isSeed !== "boolean") {
      throw new ValidationError("isSeed must be a boolean");
    }

    const result = await collabSyncService.sync({
      documentId: id,
      userId: user.id,
      clientId: body.clientId,
      epoch: typeof body.epoch === "number" ? body.epoch : 0,
      sinceSeq: typeof body.sinceSeq === "number" ? body.sinceSeq : 0,
      updateBase64: body.updateBase64,
      awarenessBase64: body.awarenessBase64,
      isSeed: body.isSeed === true,
    });

    return NextResponse.json(result);
  }
);

export const DELETE = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    const url = new URL(request.url);
    const clientId = url.searchParams.get("clientId") ?? undefined;

    await collabSyncService.leave(id, user.id, clientId);
    return NextResponse.json({ left: true });
  }
);
