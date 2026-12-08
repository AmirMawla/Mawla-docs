import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/domain/errors/app.errors";
import { hashResetToken } from "@/services/auth.service";
import { buildServices } from "../helpers/fake-repositories";

describe("AuthService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("registers a new user with hashed password, deterministic color, and queues welcome email", async () => {
    const { authService, emailQueue, userRepo } = buildServices();

    const user = await authService.registerUser({
      name: "  Lina Mansour  ",
      email: "  LINA@AJAIA.AI  ",
      password: "StrongPassword123!",
    });

    expect(user.name).toBe("Lina Mansour");
    expect(user.email).toBe("lina@ajaia.ai");
    expect(user.avatarColor).toMatch(/^#[0-9a-f]{6}$/i);

    const authRecord = await userRepo.findAuthByEmail("lina@ajaia.ai");
    expect(authRecord?.passwordHash).toBeTruthy();
    expect(authRecord?.passwordHash).not.toBe("StrongPassword123!");

    expect(emailQueue.welcomeEmails).toEqual([
      { to: "lina@ajaia.ai", name: "Lina Mansour" },
    ]);

    const verified = await authService.verifyCredentials(
      "lina@ajaia.ai",
      "StrongPassword123!"
    );
    expect(verified?.id).toBe(user.id);

    const wrongPass = await authService.verifyCredentials(
      "lina@ajaia.ai",
      "WrongPassword!"
    );
    expect(wrongPass).toBeNull();
  });

  it("rejects duplicate emails and short passwords during registration", async () => {
    const { authService } = buildServices();

    await expect(
      authService.registerUser({
        name: "Amir",
        email: "amir@ajaia.ai",
        password: "StrongPassword123!",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      authService.registerUser({
        name: "Short",
        email: "new@ajaia.ai",
        password: "short",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("requests and completes password reset with SHA-256 hashed tokens and 1-hour expiry", async () => {
    const { authService, emailQueue, store } = buildServices();

    // Unknown email returns generic response without queuing email
    const unknownRes = await authService.requestPasswordReset(
      "nobody@ajaia.ai"
    );
    expect(unknownRes.success).toBe(true);
    expect(emailQueue.resetEmails).toHaveLength(0);

    // Known user generates reset token, stores SHA-256 hash, publishes link
    const knownRes = await authService.requestPasswordReset("sara@ajaia.ai");
    expect(knownRes.success).toBe(true);
    expect(emailQueue.resetEmails).toHaveLength(1);

    const resetLink = emailQueue.resetEmails[0].resetLink;
    const rawToken = new URL(resetLink).searchParams.get("token");
    expect(rawToken).toBeTruthy();
    expect(rawToken).toHaveLength(64);

    // Stored token in DB is SHA-256 hash, not raw token
    expect(store.resetTokens).toHaveLength(1);
    expect(store.resetTokens[0].token).toBe(hashResetToken(rawToken!));

    // Completing reset updates password and consumes token
    const resetResult = await authService.resetPassword(
      rawToken!,
      "NewSecurePass123!"
    );
    expect(resetResult.success).toBe(true);
    expect(store.resetTokens).toHaveLength(0);

    const verified = await authService.verifyCredentials(
      "sara@ajaia.ai",
      "NewSecurePass123!"
    );
    expect(verified?.email).toBe("sara@ajaia.ai");

    // Reusing consumed token fails
    await expect(
      authService.resetPassword(rawToken!, "AnotherPass123!")
    ).rejects.toThrow(ValidationError);
  });

  it("rejects expired password reset tokens", async () => {
    const { authService, emailQueue, store } = buildServices();

    await authService.requestPasswordReset("sara@ajaia.ai");
    const rawToken = new URL(emailQueue.resetEmails[0].resetLink).searchParams.get(
      "token"
    )!;

    // Advance past 1 hour expiry
    vi.advanceTimersByTime(61 * 60 * 1000);

    await expect(
      authService.resetPassword(rawToken, "ValidNewPass123!")
    ).rejects.toThrow(ValidationError);
    expect(store.resetTokens).toHaveLength(0);
  });
});
