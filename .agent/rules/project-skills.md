---
trigger: always_on
---

# Project Engineering Rules

- **Core Stack**: Use Strict TypeScript, Next.js App Router, and Prisma ORM.
- **Role-Based Access Control (RBAC)**: Enforce Role-Based Access Control (`OWNER`, `EDITOR`, `VIEWER`) on all API routes.
- **UI & Aesthetic**: Build all UI using `shadcn/ui` (Radix UI), Tailwind CSS, and `lucide-react` with a clean Notion/Linear-inspired minimalist aesthetic.
- **Rich Text Editor (Tiptap)**: Always configure Tiptap `useEditor` with `immediatelyRender: false` to avoid SSR hydration errors, and disable editing when the user's role is `VIEWER`.
- **AI Activity Log**: Maintain a concise `AI_LOG.md` at the root logging major prompts, generated outputs, and manual fixes/decisions.
