# Ajaia Docs

A lightweight collaborative rich-text document editor built with **Next.js 15 (App Router)**, **TypeScript (strict)**, **Tailwind CSS v4**, **shadcn/ui**, **Tiptap v3**, and **PostgreSQL (Prisma 7)**. Designed around strict Clean Layered Architecture with Role-Based Access Control (`OWNER`, `EDITOR`, `VIEWER`), point-in-time version snapshots, document comments, live collaborator presence, and `.md`/`.txt` import & export.

---

## Seeded Demo Accounts & 60-Second Walkthrough

All workspace data is seeded idempotently by `prisma/seed.ts`. There is no password gate—use the **Demo Account Switcher** in the top-right navigation bar (or open **Demo guide**) to impersonate any team member via the `ajaia_user_id` cookie (defaults to `amir@ajaia.ai` if unset).

| User | Email | Role & Pre-Seeded Document Access |
| :--- | :--- | :--- |
| **Amir Abdelmawla** | `amir@ajaia.ai` | **OWNER** of all 3 seeded documents: *Q4 AI Product Roadmap*, *Engineering Architecture & Tradeoffs*, and *Private Scratchpad & Sprint Notes*. |
| **Sara Hassan** | `sara@ajaia.ai` | **EDITOR** on *Q4 AI Product Roadmap* (has 2 seeded versions and 2 comments: 1 open, 1 resolved). No access to Amir's other 2 documents. |
| **Omar Khaled** | `omar@ajaia.ai` | **VIEWER** (read-only) on *Q4 AI Product Roadmap*; **EDITOR** on *Engineering Architecture & Tradeoffs* (1 initial version); no access to *Private Scratchpad & Sprint Notes*. |

### 60-Second Review Walkthrough

1. **Dashboard & Import (as Amir — `OWNER`)**: Open `/`. Browse **Owned by me** and **Shared with me**, create or rename a document, or click **Import** to upload a `.md` or `.txt` file (files over 2 MB or unsupported formats like `.pdf` are rejected with a validation error).
2. **Rich Text & Snapshots**: Open **Q4 AI Product Roadmap**. Format text (`H1`–`H3`, bold, italic, underline, lists, blockquote), watch debounced autosave (`1.5s`), and click **Save version** to create a named snapshot.
3. **Sharing & RBAC**: Click **Share** to invite a teammate by email, change a collaborator's role (`EDITOR` ↔ `VIEWER`), or revoke access.
4. **Role Isolation (switch to Omar — `omar@ajaia.ai`)**: Use the top-right **Demo Account Switcher** to switch to Omar. Re-open *Q4 AI Product Roadmap* and verify the read-only **Viewer** banner (toolbar disabled, Restore hidden, comments allowed), and confirm *Private Scratchpad & Sprint Notes* is hidden (`403 Forbidden` if accessed directly).
5. **Live Presence, History, Comments & Export**: Open the same document in two browser windows (or profiles) to observe live collaborator avatars via 3-second polling and immediate role updates, inspect & restore a version snapshot, add/resolve comments, and export via **Export -> Download as Markdown (.md)** or **Download as PDF**.

---

## Core & Stretch Features

| Requirement | Implementation in `ajaia-docs` |
| :--- | :--- |
| **Document Dashboard** | Searchable grid/list views split into *Owned by me* and *Shared with me*, inline rename, owner-only delete, and clean 120-char plain-text excerpts (`extractExcerpt`). |
| **Rich-Text Editor & Autosave** | Tiptap v3 (`StarterKit` + `Placeholder`, `immediatelyRender: false`), H1–H3 + paragraph selector, bold/italic/underline, bullet/ordered lists, blockquote, undo/redo, word/character count, and serialized 1.5s debounced autosave with retry backoff. |
| **File Upload Import** | Multipart upload (`POST /api/documents/import`) via Strategy-pattern parsers (`MarkdownFileParser`, `PlainTextFileParser`). **Supported file types: `.txt` and `.md` up to 2 MB.** Unsupported extensions and oversized files return `400 ValidationError`. |
| **Role-Based Access Control** | Server-enforced `OWNER`, `EDITOR`, and `VIEWER` policies (`src/domain/policies/document.policy.ts`) on every API route and echoed in UI state. |
| **Sharing Management** | Owner-only Share modal (`ShareControl`) with email autocomplete against workspace users, role toggling (`EDITOR` / `VIEWER`), and instant revoke. |
| **Live Presence & Role Sync** | Stateless HTTP heartbeat (`POST /api/documents/[id]/presence`) polled every 3s while tab is visible (15s active window), displaying active collaborator avatars and syncing live role downgrades or revocations. |
| **Version History & Restore** | *Save version* manual snapshots + non-destructive one-click restore (`POST .../restore`), which automatically preserves current state as a `"Before restore"` snapshot before applying the target version. |
| **Comments & Resolve** | Document-level comments sidebar (5s open / 10s background polling), optimistic comment creation (1–2,000 chars), Open/Resolved filter tabs, and one-click resolve/reopen. |
| **Export (Markdown & PDF)** | Client-side `.md` download via `turndown` (preserving headings, lists, and `<u>` underline tags) and browser Print CSS PDF export (`window.print()` with `@media print`). |
| **Theme & Responsive UX** | Notion/Linear-inspired `shadcn/ui` styling, light/dark/system theme switcher (`next-themes`), keyboard shortcuts, and mobile sheet/overflow drawers. |

---

## Tech Stack

| Layer / Tool | Choice | Why |
| :--- | :--- | :--- |
| **Framework** | Next.js `15.5.29` (App Router) & React `19` | Full-stack TypeScript routing, standalone Docker output, and App Router API controllers in a single deployable unit. |
| **Language** | TypeScript (`strict: true`) | End-to-end type safety across DTOs, repository interfaces, services, and `api-client.ts`. |
| **UI & Styling** | Tailwind CSS v4, `shadcn/ui` (`@base-ui/react`), `lucide-react`, `sonner` | Accessible Radix/Base UI primitives with minimal Notion/Linear typography and crisp dark/light theming. |
| **Rich-Text Editor** | Tiptap `^3.35.2` (`@tiptap/react`, `starter-kit`, `placeholder`) | Extensible ProseMirror editing with SSR-safe initialization (`immediatelyRender: false`) and clean HTML serialization. |
| **Database & ORM** | PostgreSQL 16 + Prisma `^7.10.1` (`@prisma/adapter-pg`) | Strong relational integrity (cascades, unique `(documentId, userId)` constraints, FK indexes) and explicit domain mapping. |
| **Parsing & Security** | `marked`, `turndown`, `sanitize-html` | Reliable Markdown ↔ HTML conversion paired with server-side tag/attribute allowlist sanitization. |
| **Testing** | Vitest `^5.1.2`, `@vitest/coverage-v8`, `jsdom` | Fast dependency-free unit tests for domain policies, services, utilities, and automated layer-boundary assertions. |
| **Containers** | Docker & Docker Compose | Reproducible one-command local startup (`postgres:16-alpine` + multi-stage `node:22-alpine` app image). |

---

## Local Setup & Run Instructions

### Prerequisites
- **Option 1 (Docker):** Docker & Docker Compose
- **Option 2 (Manual):** Node.js `20+` (built on Node `22`/`24`), npm, and Docker (for local PostgreSQL 16) or an external PostgreSQL connection string

### Option 1: One-Command Docker

```bash
docker compose up --build
```

The `db` container starts `postgres:16-alpine` with a healthcheck, and the `app` container builds the Next.js standalone server, pushes the Prisma schema, seeds the 3 demo users and sample documents, and serves the app on **`http://localhost:3000`**.

To run in detached mode:

```bash
docker compose up -d --build
```

### Option 2: Manual Local Setup

1. **Start PostgreSQL:**
   ```bash
   docker compose up -d db
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` (default points to the local Docker Postgres container on port `5432`):
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*
3. **Install dependencies and generate Prisma Client:**
   ```bash
   npm install
   npx prisma generate
   ```
4. **Push schema and seed demo data:**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```
5. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`**.

---

## Automated Testing & Verification

Run the test suite, typechecker, and linter:

```bash
npm test
npm run typecheck
npm run lint
```

### Observed Test Results

Running `npm test` (`vitest run`) executes unit, domain policy, service, utility, and architectural boundary suites (using in-memory fake repositories for service tests):

- **Unit & Architecture Suites:** **17 test files passed (49 tests passed)**
- **Integration Suite (`tests/api/sharing-flow.integration.test.ts`):** **1 file / 2 tests skipped** automatically when `DATABASE_URL_TEST` is unset (total **18 test files / 51 tests**).

To run the real PostgreSQL RBAC & sharing integration test (`tests/api/sharing-flow.integration.test.ts`):

```bash
docker compose exec db createdb -U ajaia_user ajaia_docs_test
```
Set `DATABASE_URL_TEST="postgresql://ajaia_user:ajaia_password@localhost:5432/ajaia_docs_test?schema=public"` in `.env` (or your shell), push the schema against it, and run:

```bash
npm run test:integration
```

For coverage metrics on pure domain, service, parser, and utility modules:

```bash
npm run test:coverage
```

---

## Project Structure

```text
ajaia-docs/
├── prisma/
│   ├── schema.prisma                # PostgreSQL schema (User, Document, Share, Version, Comment, Presence)
│   └── seed.ts                      # Idempotent demo workspace seed (3 users, 3 docs, shares, versions, comments)
├── src/
│   ├── domain/                      # Pure domain entities/DTOs, AppError hierarchy, RBAC policies, repo contracts
│   ├── services/                    # Application services (Document, Share, Import, Collaboration, User, Health) + parsers
│   ├── infrastructure/              # Prisma*Repository implementations, Prisma-to-DTO mappers, sanitize-html adapter
│   ├── lib/                         # DI container (container.ts), prisma singleton proxy, api-client, api-handler, auth, env
│   ├── app/                         # Next.js App Router pages, layout, and thin REST API routes (/api/**)
│   ├── components/                  # Shared layout components (navbar, theme toggle, role badge) & shadcn/ui primitives
│   └── features/                    # Vertical UI slices (dashboard, editor, sharing, collaboration, history, comments, export)
├── tests/                           # Mirrored Vitest suites (domain, services, features, lib, architecture, api integration)
├── scripts/
│   └── package-submission.mjs       # Clean submission packager (`npm run package:submission`)
├── docs/
│   └── VIDEO_SCRIPT.md              # 4-minute timed walkthrough script
├── ARCHITECTURE.md                  # System architecture, Mermaid diagram, data model & tradeoffs
├── AI_WORKFLOW.md                   # AI tools, speedups, human interventions & verification
├── SUBMISSION.md                    # Google Drive package manifest & assignment checklist
└── PORTAL_SUBMISSION.md             # Concise email/portal attachment summary
```

---

## Known Limitations

- **Polling vs. Operational Transform / CRDT:** Collaborator presence (3s poll) and comments (5s/10s poll) use stateless HTTP polling rather than WebSockets or Yjs CRDTs. Simultaneous edits to the exact same paragraph follow last-write-wins at 1.5s autosave boundaries.
- **Document-Level Comments:** Comments attach to the document rather than floating ProseMirror text selection ranges, avoiding anchor drift across restores and edits.
- **Print-Dialog PDF Export:** PDF export formats the document with `@media print` CSS and invokes `window.print()`, relying on the browser's **Save as PDF** dialog rather than server-side headless Chromium rendering.
- **Demo Account Switcher Auth:** Authentication uses a cookie/header team-member switcher (`ajaia_user_id` / `x-user-id`) for 60-second evaluation rather than passwords or OAuth.
- **Import Format Scope:** File uploads support `.txt` and `.md` up to 2 MB; `.docx` and `.pdf` parsing are outside the 4–6 hour scope.
