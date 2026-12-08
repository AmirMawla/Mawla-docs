import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { createServer } from "node:http";
import next from "next";
import { attachCollabWebSocketServer } from "./src/infrastructure/collab/ws-collab-server";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || (dev ? "localhost" : "0.0.0.0");
const port = Number.parseInt(process.env.PORT || "3000", 10) || 3000;

function loadStandaloneConfig(dir: string) {
  if (dev) return undefined;
  const reqFilesPath = path.join(dir, ".next", "required-server-files.json");
  if (!fs.existsSync(reqFilesPath)) return undefined;
  try {
    const raw = fs.readFileSync(reqFilesPath, "utf8");
    const parsed = JSON.parse(raw) as { config?: Record<string, unknown> };
    if (parsed.config && !process.env.__NEXT_PRIVATE_STANDALONE_CONFIG) {
      process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(
        parsed.config
      );
    }
    return parsed.config;
  } catch {
    return undefined;
  }
}

async function main() {
  const dir = process.cwd();
  const conf = loadStandaloneConfig(dir);

  const app = next({
    dev,
    dir,
    hostname,
    port,
    ...(conf ? { conf: conf as Parameters<typeof next>[0]["conf"] } : {}),
  });
  const handle = app.getRequestHandler();

  await app.prepare();

  const server = createServer((req, res) => {
    void handle(req, res);
  });

  const closeCollab = attachCollabWebSocketServer(server);

  const shutdown = () => {
    closeCollab();
    server.close(() => {
      process.exit(0);
    });
  };

  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);

  server.listen(port, hostname, () => {
    console.log(
      `> Ajaia Docs HTTP + WebSocket server ready on http://${hostname}:${port} [${dev ? "dev" : "prod"}]`
    );
  });
}

main().catch((err) => {
  console.error("[server] Fatal startup error:", err);
  process.exit(1);
});
