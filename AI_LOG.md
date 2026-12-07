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

## 2026-12-07 — PostgreSQL Schema & Seeding (Prisma 7)
- **Prompt**: Design and apply PostgreSQL schema (`Role`, `User`, `Document`, `DocumentShare`, `DocumentVersion`, `Comment`, `DocumentPresence`), create `src/lib/prisma.ts` singleton, and implement idempotent `prisma/seed.ts`.
- **Outputs**:
  - Authored [prisma/schema.prisma](file:///d:/amir/data/programing/my%20projects/ajaia-docs/prisma/schema.prisma) with `Role` enum (`OWNER`, `EDITOR`, `VIEWER`), cascade deletes, and unique constraints on `DocumentShare(documentId, userId)` and `DocumentPresence(documentId, userId)`.
  - Created hot-reload-safe singleton in [src/lib/prisma.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/prisma.ts) using `@prisma/adapter-pg`.
  - Created idempotent [prisma/seed.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/prisma/seed.ts) seeding 3 users (Amir, Sara, Omar), 3 rich-text documents, 3 shares, 3 version snapshots, and 2 comments (1 open, 1 resolved).
  - Configured `"prisma": { "seed": "npx tsx prisma/seed.ts" }` in `package.json` and `migrations.seed` in `prisma7.config.ts`.
- **Manual Fixes / Decisions**:
  - Installed `@prisma/adapter-pg`, `pg`, `@types/pg`, `dotenv`, and `tsx` as required by Prisma 7's `prisma-client` generator and `prisma7.config.ts`.
  - Verified `npx prisma generate`, `npx prisma db push`, repeated `npx prisma db seed` idempotency, and PostgreSQL table/row counts.

## 2026-12-07 — Backend API Layer, RBAC & File Import Parser
- **Prompt**: Implement session/auth helper, RBAC guards (`OWNER`, `EDITOR`, `VIEWER`), `.txt`/`.md` file import parser, and all Next.js App Router API routes for users, session, documents, shares, version restore, comments, and presence.
- **Outputs**:
  - Created [src/lib/errors.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/errors.ts), [src/lib/auth.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/auth.ts) (`x-user-id` header, `ajaia_user_id` cookie, `amir@ajaia.ai` fallback), and [src/lib/permissions.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/permissions.ts) (`getUserDocumentRole`, `requireAccess`, `requireEditAccess`, `requireOwnerAccess`).
  - Created [src/lib/file-parser.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/file-parser.ts) supporting `.txt` and `.md` up to 2MB, Markdown-to-HTML via `marked` with sanitization, and HTML-escaped `<p>` conversion for `.txt`.
  - Implemented 11 App Router route files covering `/api/users`, `/api/session`, `/api/documents`, `/api/documents/import`, `/api/documents/[id]`, `/api/documents/[id]/shares`, `/api/documents/[id]/shares/[userId]`, `/api/documents/[id]/versions/[versionId]/restore`, `/api/documents/[id]/comments`, `/api/documents/[id]/comments/[commentId]`, and `/api/documents/[id]/presence`.
- **Manual Fixes / Decisions**:
  - Differentiated `404 Document not found` from `403 Forbidden` inside `resolveDocumentRoleOrThrow` while keeping `getUserDocumentRole` returning `null` when missing or unauthorized.
