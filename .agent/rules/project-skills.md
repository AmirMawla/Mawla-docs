---
trigger: always_on
---

# Project Engineering Rules

- **Core Stack**: Use Strict TypeScript, Next.js App Router, and Prisma ORM (`output = "./generated/client"` inside root `prisma/`).
- **Clean Layered Architecture & SOLID**:
  - Enforce strict layer boundaries: `UI Features (src/features/*) -> Typed API Client (src/lib/api-client.ts) -> Thin API Routes (src/app/api/**/route.ts) -> DI Container (src/lib/container.ts) -> Services (src/services/*.service.ts) -> Domain (src/domain/*) & Infrastructure Persistence (src/infrastructure/persistence/*)`.
  - **Zero Prisma Leakage**: `prisma/generated/client` and `src/lib/prisma.ts` may ONLY be imported inside `src/infrastructure/persistence/` and `prisma/seed.ts`. Never import Prisma in `src/domain/`, `src/services/`, or `src/app/api/`.
  - **Pure Domain (`src/domain/`)**: Keep `src/domain/` 100% pure (zero Next.js or Prisma imports):
    - `src/domain/types.ts` (entities & DTOs)
    - `src/domain/errors/app.errors.ts` (`AppError` hierarchy)
    - `src/domain/policies/<domain>.policy.ts` (RBAC & business policies)
    - `src/domain/repositories/<entity>.repository.interface.ts` (`I<Entity>Repository` contracts)
  - **Infrastructure Persistence (`src/infrastructure/persistence/`)**:
    - `repositories/prisma-<entity>.repository.ts` (`Prisma<Entity>Repository`)
    - `mappers/<entity>.mapper.ts` (explicit Prisma-to-DTO mappers)
  - **Application Services (`src/services/`)**:
    - `<Domain>Service` in `src/services/<domain>.service.ts`
    - Parsers (Strategy Pattern): `IFileParser` + concrete parsers in `src/services/parsers/`
  - **Cross-Cutting Utilities (`src/lib/`)**:
    - `prisma.ts` singleton, `container.ts` DI composition root, `auth.ts` session resolver, `api-handler.ts` (`withErrorHandler`), and `api-client.ts` typed frontend SDK.
  - **UI & API Boundaries**:
    - UI components (`src/features/*`) must never call raw `fetch()` directly; always use `src/lib/api-client.ts`.
    - API routes must be thin controllers wrapped with `withErrorHandler`, importing pre-wired services only from `@/lib/container`.
- **Role-Based Access Control (RBAC)**: Enforce Role-Based Access Control (`OWNER`, `EDITOR`, `VIEWER`) on all API routes via `src/domain/policies/document.policy.ts` and services.
- **UI & Aesthetic**: Build all UI using `shadcn/ui` (Radix UI), Tailwind CSS, and `lucide-react` with a clean Notion/Linear-inspired minimalist aesthetic.
- **Rich Text Editor (Tiptap)**: Always configure Tiptap `useEditor` with `immediatelyRender: false` to avoid SSR hydration errors, and disable editing when the user's role is `VIEWER`.
- **AI Activity Log**: Maintain a concise `AI_LOG.md` at the root logging major prompts, generated outputs, and manual fixes/decisions.
