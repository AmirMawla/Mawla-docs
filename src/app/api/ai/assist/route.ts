import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { aiAssistantService } from "@/lib/container";
import type {
  AiAssistAction,
  AiLanguage,
  AiTone,
} from "@/services/ai-assistant.service";

export const POST = withErrorHandler(async (request) => {
  await getCurrentUser(request);

  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    text?: unknown;
    prompt?: unknown;
    tone?: unknown;
    language?: unknown;
  } | null;

  if (!body || typeof body.action !== "string") {
    throw new ValidationError("action is required");
  }

  const output = await aiAssistantService.assist({
    action: body.action as AiAssistAction,
    text: typeof body.text === "string" ? body.text : "",
    prompt: typeof body.prompt === "string" ? body.prompt : undefined,
    tone: typeof body.tone === "string" ? (body.tone as AiTone) : undefined,
    language:
      typeof body.language === "string"
        ? (body.language as AiLanguage)
        : undefined,
  });

  return NextResponse.json(output);
});
