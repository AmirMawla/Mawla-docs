# Mawlio

A collaborative rich-text document workspace built with **Next.js 15 (App Router)**, **React 19**, **TypeScript (strict)**, **Tailwind CSS v4**, **shadcn/ui**, **Tiptap v3**, **Yjs CRDT WebSockets**, **PostgreSQL 16 (Prisma 7)**, **Auth.js v5**, and **ImageKit**. Engineered around strict Clean Layered Architecture with Role-Based Access Control (`OWNER`, `EDITOR`, `VIEWER`), live multi-user co-editing with avatar cursor carets, automatic US Letter multi-page layout, interactive image controls, version history snapshots, comments, and Markdown/PDF import & export.

---

## Live Access & Authentication

- **Production / Vercel URL:** `https://ajaia-docs-xi-two.vercel.app` *(Serverless deployment uses HTTP presence fallback; run `docker compose up --build` or `npm run dev` locally for persistent WebSocket co-editing and live avatar carets.)*
- **Real Authentication (`Auth.js v5`):** Sign up with email & password, sign in with **Google OAuth**, request SHA-256 single-use password reset tokens (`Forgot password`), or sign in with the seeded workspace test accounts (`AjaiaDocs123!`) created by `prisma/seed.ts`:

| User | Email | Seeded Password | Pre-Seeded Role & Workspace Access |
| :--- | :--- | :--- | :--- |
| **Amir Abdelmawla** | `amir@ajaia.ai` | `AjaiaDocs123!` | **OWNER** of *Q4 AI Product Roadmap*, *Engineering Architecture & Tradeoffs*, and *Private Scratchpad & Sprint Notes*. |
| **Sara Hassan** | `sara@ajaia.ai` | `AjaiaDocs123!` | **EDITOR** on *Q4 AI Product Roadmap* (has 2 seeded versions and 2 comments). |
| **Omar Khaled** | `omar@ajaia.ai` | `AjaiaDocs123!` | **VIEWER** on *Q4 AI Product Roadmap*; **EDITOR** on *Engineering Architecture & Tradeoffs*. |

---

## Real-Time Collaboration & WebSockets

Unlike polling-only prototypes, **Mawlio** includes a unified **HTTP + Authenticated WebSocket server** ([`server.ts`](server.ts) + [`ws-collab-server.ts`](src/infrastructure/collab/ws-collab-server.ts)) plus an automatic **Serverless Yjs HTTP Sync** layer (`/api/documents/[id]/collab/sync`) so real-time editing and live avatar carets work everywhere:

- **Same-Port HTTP + WS Upgrade Server:** Serves Next.js App Router HTTP requests and upgrades `/ws/docs/:documentId` WebSocket connections on port `3000` (`ws` `{ noServer: true }`), compiled via `esbuild` into `dist-server/server.mjs` and `.next/standalone/server.mjs` for Docker standalone production.
- **Session Auth & Server-Enforced RBAC on Socket:** [`authenticateWsCookie`](src/infrastructure/collab/ws-auth.ts) decrypts Auth.js v5 JWE cookies (`authjs.session-token` / `__Secure-authjs.session-token`) on upgrade, verifies membership (`OWNER` / `EDITOR` / `VIEWER`), rejects unauthorized sockets (`401` / `403` / `404`), and inspects incoming binary Yjs frames to drop `SyncStep2` / `Update` mutations sent by `VIEWER` connections on the server.
- **Conflict-Free Yjs CRDT Editing (`yjs` + `@tiptap/extension-collaboration`):** Merges simultaneous keystrokes, formatting, and image changes across multiple open sessions cleanly with independent per-user Undo/Redo stacks (`StarterKit` `undoRedo: false`). Authoritative single-writer `room-init` (`canSeed`) coordination prevents duplicate content seeding when multiple users open an existing document simultaneously.
- **Compact Image-Only Live Carets (`@tiptap/extension-collaboration-caret`):** Shows a thin `2px` colored cursor line topped with a compact `18px × 18px` circular user avatar badge (and translucent selection highlight) at each collaborator's exact writing position without obstructing surrounding lines.
- **Immediate Presence Join/Leave & Live Event Push:** Closing a browser tab/window immediately triggers Yjs `Awareness` state removal in `ws.on("close")`, updating the other user's header to `"Only you"` in milliseconds. REST mutations (title edits, saves, comments, version restores, role upgrades/downgrades, and access revocations) push instantaneously over custom control frames (`WS_MESSAGE_CONTROL = 4`) via [`collab-events.ts`](src/lib/collab-events.ts).
- **Dual-Mode Serverless Fallback (`HttpCollabProvider`):** When `NEXT_PUBLIC_COLLAB_WS_ENABLED="false"` (automatically configured on Vercel), clients switch seamlessly to `HttpCollabProvider` over `/api/documents/[id]/collab/sync`, syncing Yjs CRDT deltas, `y-protocols/awareness` live carets, presence, and RBAC roles cleanly through PostgreSQL.

---

## Core & Extended Features

| Feature | Implementation in **Mawlio** |
| :--- | :--- |
| **Authentication & Security** | Auth.js v5 (`Credentials` with `bcryptjs` 12-round hashing + `Google` OAuth via `@auth/prisma-adapter`), route protection in [`middleware.ts`](src/middleware.ts), Forgot/Reset password flow (`PasswordResetToken` with SHA-256 hashed 1h tokens), and safe Sign-Out redirect normalization. |
| **Profile & Media Storage (ImageKit)** | Dedicated `/profile` page (`ProfileView`) for updating display name, changing/setting password, and uploading/removing profile photos (`profile-pictures` folder, max 2 MB JPG/PNG/WebP, automatic old `imageFileId` cleanup). Universal `<UserAvatar>` displays user photos across navbar, cards, sharing, comments, versions, and live carets. |
| **Rich-Text Editor & US Letter Pagination** | Tiptap v3 (`H1`–`H3`, Bold, Italic, Underline, Bullet/Ordered lists, Blockquote, Horizontal Rule, Undo/Redo) paired with [`PaginationExtension`](src/lib/tiptap/pagination-extension.ts) for Google-Docs-style US Letter (`8.5" × 11"` / `816 × 1056px`) multi-page reflow, discrete page gaps, page footers (`Page k of N`), and live page count in `EditorStatusBar`. |
| **Interactive Document Images** | Upload images into documents via ImageKit (`documents/${documentId}`, max 5 MB) persisted in `DocumentImage`. [`ResizableImageNode`](src/features/editor/components/resizable-image-node.tsx) adds corner drag-to-resize handles, `25% / 50% / 75% / 100%` presets, `Left / Center / Right` alignment, alt-text editing, and delete controls, validated safely in [`SanitizeHtmlContentSanitizer`](src/infrastructure/security/sanitize-html.sanitizer.ts). |
| **Autosave & Version History** | Serialized 1.5s debounced autosave with retry backoff, manual *Save version* milestone snapshots, read-only Tiptap preview sheet, and non-destructive one-click restore (automatically preserves `"Before restore"`). |
| **Dashboard & File Import** | Searchable grid/list dashboard split into *All*, *Owned by me*, and *Shared with me* tabs, inline rename, owner-only delete, 120-char plain-text excerpts, and `.md`/`.txt` file upload import (up to 2 MB via Strategy parsers). |
| **Real-Time User Search & Sharing (RBAC)** | Owner-only Share modal with live debounced platform user search (`GET /api/users/search`), strict registered-user selection (prevents inviting non-existent emails), live `EDITOR` / `VIEWER` toggling, and instant revoke. |
| **Comments & Direct PDF/MD Export** | Document-level comment sidebar with Open/Resolved filter, live comment sync, client-side Markdown download (`turndown`), and direct US Letter PDF download (`jspdf` in `html-to-pdf.ts`) + `@media print` CSS. |
| **Async Email Queue (AMQPS + SMTP)** | RabbitMQ (`amqps://`) email publisher (`AmqpsEmailPublisher`), standalone worker ([`scripts/email-worker.ts`](scripts/email-worker.ts)), and Nodemailer HTML templates for welcome, password reset, and document-shared emails (with direct fallback when `RABBITMQ_URL` is unset). |
| **Theming & Refined UI** | Deep Emerald-Teal editorial palette (`#0f766e` light / `#2dd4bf` dark), calm slate dark paper canvas, single icon-only `ThemeToggle`, custom SVG `BrandMark`, and elevated document editor header. |

---

## Tech Stack

| Layer / Tool | Choice | Purpose |
| :--- | :--- | :--- |
| **Framework & Runtime** | Next.js `15.5.29` (App Router), React `19`, custom Node server | Full-stack SSR/API routing plus unified HTTP + WebSocket entrypoint (`server.ts`). |
| **Language** | TypeScript (`strict: true`) | End-to-end type safety across domain contracts, services, API client, and UI slices. |
| **UI & Styling** | Tailwind CSS v4, `shadcn/ui` (`@base-ui/react`), `lucide-react`, `sonner`, `next-themes` | Responsive accessible primitives, icon-only dark/light toggle, and toast feedback. |
| **Editor & Real-Time** | Tiptap `3.35.2`, `yjs`, `y-websocket`, `y-protocols`, `ws`, `lib0` | CRDT multi-user editing, avatar cursor carets, interactive image nodes, and US Letter visual pagination. |
| **Auth & Security** | Auth.js v5 (`next-auth`), `@auth/prisma-adapter`, `bcryptjs`, `sanitize-html` | Credentials + Google OAuth JWE sessions, server RBAC, and strict HTML/image attribute sanitization. |
| **Database & ORM** | PostgreSQL 16 + Prisma `7.10.1` (`@prisma/adapter-pg`) | Relational persistence (`users`, `accounts`, `sessions`, `password_reset_tokens`, `documents`, `document_images`, `document_shares`, `document_versions`, `comments`, `document_presence`). |
| **Media & Async Messaging** | `imagekit` (`6.0.0`), `amqplib`, `nodemailer` | Cloud image storage/transformations and AMQPS email worker queue. |
| **Import & Export** | `marked`, `turndown`, `jspdf` | `.md`/`.txt` import parsing, Markdown export, and direct US Letter PDF generation. |
| **Testing & Containers** | Vitest `5.1.2`, `@vitest/coverage-v8`, `jsdom`, Docker Compose | Unit/architecture/WebSocket tests and reproducible `postgres:16-alpine` + `node:22-alpine` containers. |

---

## Local Setup & Run Instructions

### Prerequisites
- **Option 1 (Docker):** Docker & Docker Compose
- **Option 2 (Manual):** Node.js `20+` (built on Node `22`/`24`), npm, and PostgreSQL 16 (via `docker compose up -d db` or cloud Postgres)

### Option 1: One-Command Docker (Recommended — Full WebSocket + DB Stack)

```bash
docker compose up -d --build
```

Docker starts `ajaia_docs_db` (`postgres:16-alpine`), builds Next.js + `server.mjs`, pushes the Prisma schema, seeds sample data, and serves HTTP + WebSockets on **`http://localhost:3000`**.

### Option 2: Manual Local Setup

1. Start PostgreSQL: `docker compose up -d db`
2. Copy `.env.example` to `.env` (`cp .env.example .env`) and fill in secrets (`AUTH_SECRET`, `JWT_SECRET`, optional `GOOGLE_OAUTH_*`, `IMAGEKIT_*`, `RABBITMQ_URL`, `SMTP_*`).
3. Install dependencies and generate Prisma Client:
   ```bash
   npm install
   npx prisma generate
   ```
4. Push schema and seed initial accounts/documents:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```
5. Start the unified HTTP + WebSocket development server:
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`**. *(Optional email queue consumer: `npm run worker:email`.)*

---

## Automated Testing & Verification

```bash
npm test
npm run typecheck
npm run lint
```

### Observed Verification Results
- **`npm run typecheck` (`tsc --noEmit`):** Passed (`0` errors).
- **`npm run lint` (`eslint`):** Passed (`0` errors, `0` warnings).
- **`npm test` (`vitest run`):** **27 test files passed (72 tests passed)** covering domain policies, services (auth, profile, media, document, share, import, user, collaboration, health), WebSocket auth/RBAC protocol (`ws-collab.test.ts`), pagination & image carets (`tiptap-pagination-caret.test.ts`), HTML sanitizer (`sanitize-html.sanitizer.test.ts`), Auth.js redirect safety (`auth-redirect.test.ts`), ImageKit adapter, AMQPS publisher, and Clean Architecture boundary checks (`layer-boundaries.test.ts`).
- **Integration Suite (`tests/api/sharing-flow.integration.test.ts`):** **1 file / 2 tests skipped** automatically when `DATABASE_URL_TEST` is unset (total **28 test files / 74 tests**).

---

## Project Structure

```text
mawlio/
├── server.ts                        # Unified Next.js HTTP + authenticated WebSocket entrypoint
├── prisma/
│   ├── schema.prisma                # PostgreSQL schema (Auth, Profiles, Docs, Images, Shares, Versions, Comments, Presence)
│   └── seed.ts                      # Idempotent seed (3 accounts with passwords/avatars, 3 docs, shares, versions, comments)
├── public/avatars/                  # Crisp portrait SVGs (amir, sara, omar, default-user)
├── scripts/
│   ├── build-collab-server.mjs      # Bundles server.ts -> dist-server/server.mjs & .next/standalone/server.mjs
│   ├── email-worker.ts              # Standalone AMQPS RabbitMQ email consumer
│   └── vercel-build.mjs             # Vercel build hook running prisma generate + db push + next build
├── src/
│   ├── domain/                      # Pure DTOs, AppError hierarchy, RBAC policies, repository/service interfaces
│   ├── services/                    # Application services (Auth, Profile, Media, Document, Share, Import, Collaboration, User, Health)
│   ├── infrastructure/              # Prisma repos/mappers, ImageKit adapter, AMQPS/SMTP messaging, HTML sanitizer, WS collab server
│   ├── lib/                         # DI container, lazy prisma proxy, api-client, api-handler, auth helpers, Tiptap extensions & pagination
│   ├── app/                         # App Router pages ((auth), /, /profile, /documents/[id]) & REST endpoints (/api/**)
│   ├── components/                  # BrandMark, UserAvatar, ThemeToggle, AppNavbar, RoleBadge & shadcn/ui primitives
│   └── features/                    # Vertical slices (auth, profile, dashboard, editor, sharing, collaboration, history, comments, export)
├── tests/                           # 28 Vitest suites (domain, services, infrastructure, features, lib, architecture, api integration)
└── docs/                            # ARCHITECTURE.md, AI_WORKFLOW.md, AI_LOG.md, SUBMISSION.md, VIDEO_SCRIPT.md
```

---

## Known Limitations & Tradeoffs

- **Serverless vs. Persistent WebSockets:** Vercel Serverless Functions do not host long-lived WebSocket rooms, so Vercel deployments automatically set `NEXT_PUBLIC_COLLAB_WS_ENABLED="false"` and fall back cleanly to HTTP polling presence and autosave, whereas Docker / Node (`server.ts` / `server.mjs`) enable full real-time Yjs CRDT synchronization and live cursor carets.
- **Single-Node Room State:** In-memory Yjs rooms in `ws-collab-server.ts` run on a single Node instance (synced to PostgreSQL on save/restore); horizontal multi-instance scaling would add a Redis pub/sub Yjs adapter.
- **Document-Level Comments:** Comments attach at document scope rather than inline ProseMirror text-range anchors so threads remain stable across concurrent edits and version restores.
- **Import Scope:** Document file uploads support `.md` and `.txt` up to `2 MB` (while document image uploads support JPG/PNG/WebP up to `5 MB` via ImageKit).
