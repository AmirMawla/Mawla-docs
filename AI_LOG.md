# AI Activity Log

## 2026-12-07 — Project Initialization
- **Prompt**: Initialize a production-ready Next.js 15 (App Router) project with TypeScript, Tailwind CSS, ESLint, `.agent/rules/project-skills.md`, Tiptap + Prisma + Vitest dependencies, `shadcn/ui` components, and `.env`/`.env.example`.
- **Outputs**:
  - Created `.agent/rules/project-skills.md` (`trigger: always_on`) defining core stack, RBAC (`OWNER`, `EDITOR`, `VIEWER`), `shadcn/ui` aesthetic, Tiptap SSR (`immediatelyRender: false`) & read-only rules, and `AI_LOG.md` maintenance.
  - Scaffolded Next.js `15.5.29` (`--src-dir --import-alias "@/*"`), installed `@tiptap/*`, `marked`, `turndown`, `lucide-react`, `@prisma/client`, `prisma`, `vitest`, `@types/turndown`, and initialized `shadcn/ui` with 13 components.
- **Manual Fixes / Decisions**:
  - `create-next-app` rejected `.` because `.agent/` already existed; scaffolded in a temporary subdirectory and moved files to root.
  - Upgraded `@types/node` to `^24` to match the Node v24 runtime and satisfy `vitest` peer dependencies, and pinned `prisma` to `^7.10.1` to match `@prisma/client`.

## 2026-12-07 — Docker & PostgreSQL Local Architecture
- **Prompt**: Configure Docker & Docker Compose support (`postgres:16-alpine` `db` service + multi-stage `Dockerfile` `app` service), `.dockerignore`, local `.env` connection string, and verify PostgreSQL health.
- **Outputs**:
  - Created multi-stage `Dockerfile` (`node:20-alpine` `deps` -> `builder` -> `runner` with non-root `nextjs` user) and `.dockerignore`.
  - Created `docker-compose.yml` with `db` (`postgres:16-alpine`, `postgres_data` volume, `pg_isready` healthcheck on port `5432`) and `app` (depends on `db` `service_healthy`, runs Prisma schema push/migrate + seed if present, exposes port `3000`).
  - Updated `.env` and `.env.example` to `postgresql://ajaia_user:ajaia_password@localhost:5432/ajaia_docs?schema=public`.
- **Manual Fixes / Decisions**:
  - Ensured `Dockerfile` creates `prisma/` before conditional `npx prisma generate` so builds succeed both before and after the Prisma schema is authored.
  - Verified `docker compose up -d db --wait` brings `ajaia_docs_db` to `healthy` and `pg_isready` reports `accepting connections`.
