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

## 2026-12-07 — Clean Architecture & SOLID Refactoring
- **Prompt**: Refactor backend into a strict Clean Layered Architecture (`src/domain/`, `src/repositories/`, `src/services/`, `src/lib/api-handler.ts`, thin API routes), scaffold `src/lib/api-client.ts` + `src/features/`, and enforce layer rules in `.agent/rules/project-skills.md`.
- **Outputs**:
  - **Domain (`src/domain/`)**: Created pure DTOs, `Role`, `AppError` hierarchy in `src/domain/types.ts` and pure RBAC policy functions (`canView`, `canEdit`, `canDelete`, `canManageShares`, `canComment` + assertions) in `src/domain/policies/document-policy.ts` with zero framework/Prisma imports.
  - **Repositories (`src/repositories/`)**: Defined `IUserRepository`, `IDocumentRepository`, `IShareRepository`, `IVersionRepository`, `ICommentRepository`, `IPresenceRepository` in `interfaces.ts` and implemented concrete Prisma repositories in `src/repositories/prisma/`.
  - **Services (`src/services/`)**: Implemented `DocumentService`, `ShareService`, `ImportService`, and `CollaborationService` plus Strategy-pattern `.md`/`.txt` parsing in `src/lib/file-parser.ts`.
  - **Controllers & Frontend Scaffolding**: Added `withErrorHandler` in `src/lib/api-handler.ts`, refactored all 11 API routes into thin controllers, created typed `src/lib/api-client.ts` (`usersApi`, `documentsApi`, `sharesApi`, `versionsApi`, `commentsApi`, `presenceApi`), scaffolded `src/features/{dashboard,editor,sharing,collaboration}`, and updated `.agent/rules/project-skills.md`.
- **Reasoning & Tradeoffs**:
  - *Reasoning*: Decoupling pure domain policies and service orchestration from Prisma and Next.js HTTP handlers enables fast, dependency-free Vitest unit testing of RBAC and business logic while keeping API routes concise and uniform.
  - *Tradeoff*: Adding explicit DTOs, repository interfaces, and service wrappers introduces a modest amount of indirection compared to inline Prisma calls in route handlers, which is worthwhile for testability, maintainability, and strict boundary enforcement.

## 2026-12-07 — Architectural Audit, Mappers, Naming Conventions & DI Container
- **Prompt**: Perform an architectural audit and hardening pass: zero Prisma leakage, explicit domain mappers, `@@map` snake_case tables + FK indexes, strict naming conventions, `@/lib/container` composition root, and updated `.agent/rules/project-skills.md`.
- **Outputs**:
  - Updated [prisma/schema.prisma](file:///d:/amir/data/programing/my%20projects/ajaia-docs/prisma/schema.prisma) with `@@map` snake_case tables (`users`, `documents`, `document_shares`, `document_versions`, `comments`, `document_presence`) and foreign-key indexes.
  - Organized `src/domain/errors/app.errors.ts`, `src/domain/policies/document.policy.ts`, and `src/domain/types.ts` with zero framework/Prisma imports.
  - Split repository interfaces into `src/repositories/interfaces/*.repository.interface.ts`, explicit Prisma-to-DTO mappers into `src/repositories/prisma/mappers/*.mapper.ts`, and concrete repositories into `src/repositories/prisma/prisma-*.repository.ts`.
  - Organized Strategy-pattern parsers (`IFileParser`, `MarkdownFileParser`, `PlainTextFileParser`, `FileParserRegistry`) under `src/services/parsers/`, services under `src/services/*.service.ts`, and wired all dependencies in [src/lib/container.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/container.ts).
  - Updated all API routes and `src/lib/auth.ts` to consume services from `@/lib/container`, and documented the full architecture in `.agent/rules/project-skills.md`.
- **Verification**:
  - `npx prisma generate`, `npx prisma db push --accept-data-loss`, `npx prisma db seed`, `npx tsc --noEmit`, and `npm run lint` all passed cleanly.

## 2026-12-07 — Final Structural Polish (Prisma Root & Infrastructure Layer)
- **Prompt**: Move Prisma generated client into `prisma/generated/client`, move repository contracts into `src/domain/repositories/`, move concrete Prisma repositories and mappers into `src/infrastructure/persistence/`, and update `.agent/rules/project-skills.md`.
- **Outputs**:
  - Updated `prisma/schema.prisma` (`output = "./generated/client"`), `.gitignore` (`/prisma/generated`), `src/lib/prisma.ts`, and `prisma/seed.ts`.
  - Moved `I*Repository` interfaces into `src/domain/repositories/` and concrete Prisma repositories + mappers into `src/infrastructure/persistence/{repositories,mappers}/`.
  - Updated `src/lib/container.ts`, service imports, and `.agent/rules/project-skills.md`.
- **Verification**: `npx prisma generate`, `npx tsc --noEmit`, `npm run lint`, and `npx prisma db seed` all passed cleanly with zero Prisma leakage outside `src/lib/prisma.ts` and `src/infrastructure/persistence/`.
