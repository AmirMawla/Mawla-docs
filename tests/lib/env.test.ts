import { describe, expect, it } from "vitest";
import { validateEnv } from "@/lib/env";

describe("validateEnv", () => {
  it("returns validated config with Elevate messaging/OAuth defaults when DATABASE_URL is present", () => {
    const env = validateEnv({
      DATABASE_URL: "postgresql://u:p@localhost:5432/db",
      NODE_ENV: "test",
      JWT_SECRET: "jwt-secret",
      GOOGLE_OAUTH_CLIENT_ID: "google-id",
      GOOGLE_OAUTH_CLIENT_SECRIT: "google-secrit",
      RABBITMQ_URL: "amqps://user:pass@rmq.example.com/vhost",
      EMAIL_QUEUE_NAME: "email_queue",
      EMAIL_FROM: "noreply@ajaia.ai",
      IMAGEKIT_PUBLIC_KEY: "public_test",
      IMAGEKIT_PRIVATE_KEY: "private_test",
      IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/test",
    });

    expect(env).toMatchObject({
      DATABASE_URL: "postgresql://u:p@localhost:5432/db",
      NODE_ENV: "test",
      AUTH_SECRET: "jwt-secret",
      JWT_SECRET: "jwt-secret",
      FRONTEND_URL: "http://localhost:3000",
      GOOGLE_OAUTH_CLIENT_ID: "google-id",
      GOOGLE_OAUTH_CLIENT_SECRIT: "google-secrit",
      RABBITMQ_URL: "amqps://user:pass@rmq.example.com/vhost",
      EMAIL_QUEUE_NAME: "email_queue",
      SMTP_PORT: 587,
      EMAIL_FROM: "noreply@ajaia.ai",
      SMTP_FROM: "noreply@ajaia.ai",
      IMAGEKIT_PUBLIC_KEY: "public_test",
      IMAGEKIT_PRIVATE_KEY: "private_test",
      IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/test",
    });
  });

  it("throws a clear error listing missing DATABASE_URL without leaking values", () => {
    expect(() => validateEnv({ DATABASE_URL: "   " })).toThrow(
      "Missing required environment variable(s): DATABASE_URL"
    );
  });
});
