export interface AppEnv {
  DATABASE_URL: string;
  NODE_ENV: string;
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

  return {
    DATABASE_URL: databaseUrl as string,
    NODE_ENV: env.NODE_ENV ?? "development",
  };
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = validateEnv();
  }
  return cachedEnv;
}
