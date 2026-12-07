import { NextRequest, NextResponse } from "next/server";
import { describe, expect, it } from "vitest";
import {
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";

function createDummyContext() {
  return { params: Promise.resolve({}) };
}

function createDummyRequest() {
  return new NextRequest("http://localhost:3000/api/test");
}

describe("withErrorHandler", () => {
  it.each([
    [new ValidationError("Bad input"), 400, "Bad input"],
    [new UnauthorizedError("No session"), 401, "No session"],
    [new ForbiddenError("Not allowed"), 403, "Not allowed"],
    [new NotFoundError("Missing doc"), 404, "Missing doc"],
  ])("maps %s to HTTP %i", async (error, expectedStatus, expectedMessage) => {
    const handler = withErrorHandler(async () => {
      throw error;
    });

    const response = await handler(createDummyRequest(), createDummyContext());
    expect(response.status).toBe(expectedStatus);
    expect(await response.json()).toEqual({ error: expectedMessage });
  });

  it("maps unknown errors to 500 with a generic message and no stack leak", async () => {
    const handler = withErrorHandler(async () => {
      throw new Error("SELECT * FROM secret_table failed at line 42");
    });

    const response = await handler(createDummyRequest(), createDummyContext());
    expect(response.status).toBe(500);
    const body = (await response.json()) as { error: string };
    expect(body).toEqual({ error: "Internal server error" });
    expect(JSON.stringify(body)).not.toContain("secret_table");
  });

  it("passes through successful responses unchanged", async () => {
    const handler = withErrorHandler(async () =>
      NextResponse.json({ ok: true }, { status: 201 })
    );

    const response = await handler(createDummyRequest(), createDummyContext());
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
  });
});
