export interface AppEnv {
  DATABASE_URL: string;
  NODE_ENV: string;
  AUTH_SECRET?: string;
  JWT_SECRET?: string;
  FRONTEND_URL: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRIT?: string;
  GOOGLE_OAUTH_CALLBACK_URL?: string;
  RABBITMQ_URL?: string;
  EMAIL_QUEUE_NAME: string;
  SMTP_HOST?: string;
  SMTP_PORT: number;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  EMAIL_FROM?: string;
  SMTP_FROM?: string;
  IMAGEKIT_PUBLIC_KEY?: string;
  IMAGEKIT_PRIVATE_KEY?: string;
  IMAGEKIT_URL_ENDPOINT?: string;
}

function optionalTrimmed(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function validateEnv(
  env: Record<string, string | undefined> = process.env
): AppEnv {
  const missing: string[] = [];

  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    missing.push("DATABASE_URL");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}`
    );
  }

  const parsedPort = Number(env.SMTP_PORT);
  const smtpPort =
    Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;

  return {
    DATABASE_URL: databaseUrl as string,
    NODE_ENV: env.NODE_ENV ?? "development",
    AUTH_SECRET: optionalTrimmed(env.AUTH_SECRET) ?? optionalTrimmed(env.JWT_SECRET),
    JWT_SECRET: optionalTrimmed(env.JWT_SECRET),
    FRONTEND_URL:
      optionalTrimmed(env.FRONTEND_URL) ??
      optionalTrimmed(env.NEXTAUTH_URL) ??
      "http://localhost:3000",
    GOOGLE_OAUTH_CLIENT_ID: optionalTrimmed(env.GOOGLE_OAUTH_CLIENT_ID),
    GOOGLE_OAUTH_CLIENT_SECRIT:
      optionalTrimmed(env.GOOGLE_OAUTH_CLIENT_SECRIT) ??
      optionalTrimmed(env.GOOGLE_OAUTH_CLIENT_SECRET),
    GOOGLE_OAUTH_CALLBACK_URL: optionalTrimmed(env.GOOGLE_OAUTH_CALLBACK_URL),
    RABBITMQ_URL: optionalTrimmed(env.RABBITMQ_URL),
    EMAIL_QUEUE_NAME:
      optionalTrimmed(env.EMAIL_QUEUE_NAME) ?? "email_queue",
    SMTP_HOST: optionalTrimmed(env.SMTP_HOST),
    SMTP_PORT: smtpPort,
    SMTP_USER: optionalTrimmed(env.SMTP_USER),
    SMTP_PASS: optionalTrimmed(env.SMTP_PASS),
    EMAIL_FROM: optionalTrimmed(env.EMAIL_FROM),
    SMTP_FROM: optionalTrimmed(env.SMTP_FROM) ?? optionalTrimmed(env.EMAIL_FROM),
    IMAGEKIT_PUBLIC_KEY: optionalTrimmed(env.IMAGEKIT_PUBLIC_KEY),
    IMAGEKIT_PRIVATE_KEY: optionalTrimmed(env.IMAGEKIT_PRIVATE_KEY),
    IMAGEKIT_URL_ENDPOINT: optionalTrimmed(env.IMAGEKIT_URL_ENDPOINT),
  };
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = validateEnv();
  }
  return cachedEnv;
}
