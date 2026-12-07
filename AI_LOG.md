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

## 2026-12-07 — Dashboard UI, Theme Support & Excerpt DTO
- **Prompt**: Build the Notion/Linear-inspired Dashboard UI (`src/features/dashboard/`), app shell (`src/components/layout/`), light/dark/system theme (`next-themes`), minimal clean `excerpt` list DTO support, and placeholder `/documents/[id]` page.
- **Outputs**:
  - **Backend Excerpt Update**: Added `excerpt: string` to `DocumentListItemDTO` and `DocumentListSourceItem` in [src/domain/types.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/domain/types.ts), updated `IDocumentRepository` & `PrismaDocumentRepository` + `document.mapper.ts` to select `content` for list queries, and added pure `extractExcerpt` in [src/services/utils/excerpt.util.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/services/utils/excerpt.util.ts) so `DocumentService` returns a 120-char plain-text excerpt without sending `content` in list responses.
  - **Layout & Theme**: Added [src/components/theme-provider.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/components/theme-provider.tsx), [src/components/layout/theme-toggle.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/components/layout/theme-toggle.tsx), [src/components/layout/app-navbar.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/components/layout/app-navbar.tsx), Inter font + `suppressHydrationWarning` + `TooltipProvider` + `Toaster` in [src/app/layout.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/app/layout.tsx), and updated CSS variables & reduced-motion support in [src/app/globals.css](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/app/globals.css).
  - **Dashboard Feature**: Implemented pure helpers (`src/features/dashboard/utils/document-helpers.ts`), race-safe optimistic hook (`src/features/dashboard/hooks/use-documents.ts`), and components (`UserSwitcher`, `RoleBadge`, `DocumentActionsMenu`, `DocumentCard`, `DocumentListRow`, `DocumentSkeletons`, `EmptyState`, `ImportFileDialog`, `RenameDocumentDialog`, `DeleteDocumentDialog`, `DashboardToolbar`, `DashboardView`), wired in [src/app/page.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/app/page.tsx) and placeholder [src/app/documents/[id]/page.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/app/documents/%5Bid%5D/page.tsx).
- **Manual Fixes / Decisions**:
  - Adapted triggers (`DropdownMenuTrigger`, `TooltipTrigger`, `Button`) to `@base-ui/react`'s `render` prop API used by the project's `shadcn` `base-nova` components.
  - Added `usersError` recovery state in `DashboardView` so initial user fetch failures render an error state with Retry rather than hanging on skeletons.
  - Verified `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass cleanly; live Chrome DevTools verification was skipped per user choice after Chrome remote debugging was unavailable.

## 2026-12-07 — Document Editor Page, Tiptap v3 & Autosave
- **Prompt**: Replace placeholder `src/app/documents/[id]/page.tsx` with the full Tiptap rich-text editor page, formatting toolbar, serialized autosave state machine, inline title editing, read-only VIEWER mode, shared format helpers, and snapshot-on-manual-save verification.
- **Outputs**:
  - **Shared Utilities & Snapshot Fix**: Moved `formatRelativeTime`, `formatExactDate`, and `getInitials` to [src/lib/format/date.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/format/date.ts) and `RoleBadge` to [src/components/shared/role-badge.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/components/shared/role-badge.tsx); updated dashboard imports. Removed `SIGNIFICANT_CONTENT_DELTA` auto-snapshotting in [src/services/document.service.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/services/document.service.ts) so only `createSnapshot: true` (manual save), import, and restore create `DocumentVersion` entries.
  - **Editor Feature (`src/features/editor/`)**: Added scoped [editor.css](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/editor.css), pure helpers ([editor-helpers.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/utils/editor-helpers.ts)), Tiptap v3 extensions ([editor-extensions.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/extensions/editor-extensions.ts) without duplicate Underline), serialized [use-document-autosave.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/hooks/use-document-autosave.ts), [use-document-editor.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/hooks/use-document-editor.ts), toolbar (`ToolbarButton`, `HeadingSelect`, `EditorToolbar` using `useEditorState`), `RichTextEditor` (`immediatelyRender: false`), `EditorHeader` + empty `<EditorHeaderActions />` slot, `ViewerBanner`, `EditorStatusBar`, `EditorErrorScreen`/`EditorLoadingSkeleton`, and `EditorScreen`, wired into [src/app/documents/[id]/page.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/app/documents/%5Bid%5D/page.tsx).
- **Manual Fixes / Decisions**:
  - Verified `@tiptap/starter-kit@3.35.2` already registers `Underline`; omitted `@tiptap/extension-underline` to prevent duplicate-extension warnings.
  - Serialized autosaves via a `followUpSnapshot` pattern after `finally` so `inFlightRef` never clears prematurely during chained saves.
  - Live browser verification was blocked because Chrome remote debugging (`DevToolsActivePort`) is unavailable; verified `tsc --noEmit`, `npm run lint`, `npm run build`, and service-layer RBAC/snapshot checks via `tsx`.

## 2026-12-07 — Sharing UI, Presence Indicators & Live Role Sync
- **Prompt**: Build the Sharing UI (`src/features/sharing/`), real-time polling presence indicators (`src/features/collaboration/`), live `effectiveRole` presence sync, `<EditorHeaderActions />` integration, and Dashboard focus/visibility refresh.
- **Outputs**:
  - **Backend Live Role Sync**: Added `PresenceHeartbeatDTO` (`collaborators` + `effectiveRole`) to [src/domain/types.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/domain/types.ts), updated `CollaborationService.heartbeatPresence` in [src/services/collaboration.service.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/services/collaboration.service.ts), [presence/route.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/app/api/documents/%5Bid%5D/presence/route.ts), and `presenceApi.heartbeat` (with `AbortSignal`) in [src/lib/api-client.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/api-client.ts).
  - **Sharing Feature (`src/features/sharing/`)**: Added pure helpers ([share-helpers.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/sharing/utils/share-helpers.ts)), optimistic/rollback hook ([use-document-shares.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/sharing/hooks/use-document-shares.ts)), keyboard-accessible autocomplete form ([invite-member-form.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/sharing/components/invite-member-form.tsx)), member rows ([share-member-row.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/sharing/components/share-member-row.tsx)), and `ShareControl` dialog ([share-dialog.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/sharing/components/share-dialog.tsx)) enforcing `canManageShares(role)` vs read-only mode.
  - **Collaboration Feature (`src/features/collaboration/`)**: Added 3s visibility-aware polling with 10s failure backoff, `AbortController`, 403/404 `onAccessLost`, and live `onRoleChanged` in [use-document-presence.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/collaboration/hooks/use-document-presence.ts), plus deduplicated avatar stack + `+N` dropdown popover in [presence-avatars.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/collaboration/components/presence-avatars.tsx).
  - **Integration**: Wired `<PresenceAvatars />` and `<ShareControl />` into [editor-header-actions.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/components/editor-header-actions.tsx), live role sync + access-lost in [use-document-editor.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/hooks/use-document-editor.ts) & [editor-screen.tsx](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/editor/components/editor-screen.tsx), and focus/visibility silent refresh in [use-documents.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/dashboard/hooks/use-documents.ts).
- **Manual Fixes / Decisions**:
  - Used `DropdownMenu` (already installed via `@base-ui/react/menu`) for the `+N` collaborator overflow popover instead of installing an extra `popover` package.
  - Verified `tsc --noEmit`, `npm run lint`, `npm run build`, and service-layer presence/live-role/RBAC checks cleanly.

## 2026-12-07 — Version History & Restore, Comments Sidebar, and Markdown/PDF Export
- **Prompt**: Build Version History & Restore (`src/features/history/`), Comments sidebar with Resolve (`src/features/comments/`), Markdown + Print-PDF Export (`src/features/export/`), responsive header action slot + `<768px` overflow menu, and minimal backend adjustments.
- **Outputs**:
  - **Backend Adjustments**: Added `VersionSummaryDTO` (lightweight, omitting `content`) and `findSummariesByDocumentId(id, 50)` in `IVersionRepository`/`PrismaVersionRepository`; added `listVersions`/`getVersion` in `DocumentService`; updated `restoreVersion` to create a `"Before restore"` snapshot of the current document state before restoring; added `GET /api/documents/[id]/versions` & `GET /api/documents/[id]/versions/[versionId]`; added `findByDocumentId` in `ICommentRepository`/`PrismaCommentRepository`, `listComments` and `1–2000` char validation in `CollaborationService`, and `GET /api/documents/[id]/comments`; updated `versionsApi` and `commentsApi` in [src/lib/api-client.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/api-client.ts).
  - **Version History (`src/features/history/`)**: Added `describeVersion`, `useVersionHistory`, read-only Tiptap `VersionPreview` (using shared [src/styles/editor.css](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/styles/editor.css) & [src/lib/tiptap/extensions.ts](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/lib/tiptap/extensions.ts), zero `dangerouslySetInnerHTML`), and `VersionHistorySheet` with `AlertDialog` confirmation and `flushPending` -> restore -> `applyRestoredDocument` external sync.
  - **Comments (`src/features/comments/`)**: Added `validateCommentBody`/`filterComments`/`countComments`, `useComments` (mounted once at `EditorScreen` level; 5s poll open / 10s background, visibility pause, optimistic add & resolve/reopen), `CommentItem` (`whitespace-pre-wrap` plain text), and responsive `CommentsPanel` (docked desktop sidebar + mobile `Sheet`).
  - **Export (`src/features/export/`)**: Added pure `html-to-markdown.ts` (`turndown` with `<u>` rule, H1 prepend, filename sanitization, Blob download), [print.css](file:///d:/amir/data/programing/my%20projects/ajaia-docs/src/features/export/print.css), and `ExportMenu` (`window.print()` with `beforeprint`/`afterprint` title swap).
  - **Header Integration**: Ordered `EditorHeaderActions` (`PresenceAvatars | Comments | History | Export | Share`) with `<768px` `"..."` overflow menu.
- **Architectural Tradeoffs**:
  - *Document-level comments vs inline anchors*: Chose document-level comments rather than ProseMirror inline selection anchors, eliminating range-drift corruption across concurrent edits and full-document version restores while keeping comment CRUD simple and reliable.
  - *Print-based PDF (`window.print()` + `@media print`) vs server-side PDF rendering*: Chose browser print CSS over running headless Chromium/Puppeteer on the server, avoiding heavy container image bloat and native binary dependencies at the cost of relying on the browser's "Save as PDF" dialog.
