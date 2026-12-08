import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "./generated/client/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const ROADMAP_V1_HTML = `
<h1>Q4 AI Product Roadmap</h1>
<p>This document outlines the <strong>Q4 strategic priorities</strong> for <em>Ajaia Docs</em>, our collaborative workspace.</p>
<h2>Core Milestones</h2>
<ul>
  <li><strong>Rich-Text Collaboration</strong>: Stabilize Tiptap editor with <u>SSR-safe hydration</u> and real-time presence indicators.</li>
  <li><strong>Access Control</strong>: Enforce strict <em>OWNER</em>, <em>EDITOR</em>, and <em>VIEWER</em> permissions across all API routes.</li>
  <li><strong>Version History</strong>: Support point-in-time snapshots and one-click restore.</li>
</ul>
`.trim();

const ROADMAP_V2_HTML = `
<h1>Q4 AI Product Roadmap</h1>
<p>This document outlines the <strong>Q4 strategic priorities</strong> for <em>Ajaia Docs</em>, our collaborative workspace and document intelligence platform.</p>
<h2>Core Milestones</h2>
<ul>
  <li><strong>Rich-Text Collaboration</strong>: Stabilize Tiptap editor with <u>SSR-safe hydration</u>, autosave, and live presence badges.</li>
  <li><strong>Role-Based Access Control</strong>: Enforce strict <em>OWNER</em>, <em>EDITOR</em>, and <em>VIEWER</em> permissions across all API routes and UI surfaces.</li>
  <li><strong>Version History &amp; Comments</strong>: Support point-in-time snapshots, one-click restore, and threaded review comments.</li>
</ul>
<h2>Launch Sequence</h2>
<ol>
  <li>Finalize PostgreSQL schema and seed realistic workspace data.</li>
  <li>Ship document sharing modal and RBAC middleware.</li>
  <li>Complete end-to-end verification and Docker reproducibility checks.</li>
</ol>
`.trim();

const ARCHITECTURE_HTML = `
<h1>Engineering Architecture &amp; Tradeoffs</h1>
<p>Key architectural decisions for keeping <strong>Ajaia Docs</strong> fast, predictable, and maintainable.</p>
<h2>Stack Choices</h2>
<ul>
  <li><strong>Next.js 15 App Router</strong>: Server Components for initial data fetching paired with lean client islands.</li>
  <li><strong>PostgreSQL + Prisma 7</strong>: Strongly typed relational model with <u>explicit cascade rules</u> and unique constraints on shares and presence.</li>
  <li><strong>Tiptap Editor</strong>: Configured with <code>immediatelyRender: false</code> to prevent hydration mismatches.</li>
</ul>
<h2>Tradeoffs Accepted</h2>
<ol>
  <li>Polling-based presence (<code>DocumentPresence</code>) over WebSockets for simpler stateless deployment.</li>
  <li>HTML storage in <code>Document.content</code> with Markdown import/export via <em>marked</em> and <em>turndown</em>.</li>
</ol>
`.trim();

const SCRATCHPAD_HTML = `
<h1>Private Scratchpad &amp; Sprint Notes</h1>
<p>Personal working notes for the current sprint. <u>Not shared</u> with the wider team yet.</p>
<h2>This Week&apos;s Focus</h2>
<ul>
  <li>Review <strong>RBAC edge cases</strong> when a user&apos;s role is downgraded from <em>EDITOR</em> to <em>VIEWER</em>.</li>
  <li>Test Markdown round-trip fidelity on nested lists and headings.</li>
</ul>
<h2>Follow-ups</h2>
<ol>
  <li>Schedule design review with Sara on comment resolution states.</li>
  <li>Benchmark Docker cold-start time with Prisma migrations.</li>
</ol>
`.trim();

async function upsertSeedUser(input: {
  email: string;
  name: string;
  avatarColor: string;
  defaultImage: string;
  passwordHash: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true, image: true, imageFileId: true },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        avatarColor: input.avatarColor,
        passwordHash: input.passwordHash,
        image: existing.image ?? input.defaultImage,
      },
    });
  }

  return prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      avatarColor: input.avatarColor,
      image: input.defaultImage,
      passwordHash: input.passwordHash,
    },
  });
}

async function main() {
  const defaultPasswordHash = await bcrypt.hash("AjaiaDocs123!", 12);

  const amir = await upsertSeedUser({
    email: "amir@ajaia.ai",
    name: "Amir Abdelmawla",
    avatarColor: "#0f766e",
    defaultImage: "/avatars/amir.svg",
    passwordHash: defaultPasswordHash,
  });

  const sara = await upsertSeedUser({
    email: "sara@ajaia.ai",
    name: "Sara Hassan",
    avatarColor: "#059669",
    defaultImage: "/avatars/sara.svg",
    passwordHash: defaultPasswordHash,
  });

  const omar = await upsertSeedUser({
    email: "omar@ajaia.ai",
    name: "Omar Khaled",
    avatarColor: "#d97706",
    defaultImage: "/avatars/omar.svg",
    passwordHash: defaultPasswordHash,
  });

  const roadmapDoc = await prisma.document.upsert({
    where: { id: "doc_q4_ai_product_roadmap" },
    update: {
      title: "Q4 AI Product Roadmap",
      content: ROADMAP_V2_HTML,
      ownerId: amir.id,
    },
    create: {
      id: "doc_q4_ai_product_roadmap",
      title: "Q4 AI Product Roadmap",
      content: ROADMAP_V2_HTML,
      ownerId: amir.id,
    },
  });

  const archDoc = await prisma.document.upsert({
    where: { id: "doc_eng_architecture_tradeoffs" },
    update: {
      title: "Engineering Architecture & Tradeoffs",
      content: ARCHITECTURE_HTML,
      ownerId: amir.id,
    },
    create: {
      id: "doc_eng_architecture_tradeoffs",
      title: "Engineering Architecture & Tradeoffs",
      content: ARCHITECTURE_HTML,
      ownerId: amir.id,
    },
  });

  await prisma.document.upsert({
    where: { id: "doc_private_scratchpad_notes" },
    update: {
      title: "Private Scratchpad & Sprint Notes",
      content: SCRATCHPAD_HTML,
      ownerId: amir.id,
    },
    create: {
      id: "doc_private_scratchpad_notes",
      title: "Private Scratchpad & Sprint Notes",
      content: SCRATCHPAD_HTML,
      ownerId: amir.id,
    },
  });

  // Shares for Q4 AI Product Roadmap: Sara (EDITOR), Omar (VIEWER)
  await prisma.documentShare.upsert({
    where: {
      documentId_userId: { documentId: roadmapDoc.id, userId: sara.id },
    },
    update: { role: Role.EDITOR },
    create: {
      documentId: roadmapDoc.id,
      userId: sara.id,
      role: Role.EDITOR,
    },
  });

  await prisma.documentShare.upsert({
    where: {
      documentId_userId: { documentId: roadmapDoc.id, userId: omar.id },
    },
    update: { role: Role.VIEWER },
    create: {
      documentId: roadmapDoc.id,
      userId: omar.id,
      role: Role.VIEWER,
    },
  });

  // Share for Engineering Architecture & Tradeoffs: Omar (EDITOR)
  await prisma.documentShare.upsert({
    where: {
      documentId_userId: { documentId: archDoc.id, userId: omar.id },
    },
    update: { role: Role.EDITOR },
    create: {
      documentId: archDoc.id,
      userId: omar.id,
      role: Role.EDITOR,
    },
  });

  // 2 initial DocumentVersion snapshots for Q4 AI Product Roadmap
  await prisma.documentVersion.upsert({
    where: { id: "ver_roadmap_initial" },
    update: {
      documentId: roadmapDoc.id,
      title: "Q4 AI Product Roadmap",
      content: ROADMAP_V1_HTML,
      createdById: amir.id,
      summary: "Initial version",
    },
    create: {
      id: "ver_roadmap_initial",
      documentId: roadmapDoc.id,
      title: "Q4 AI Product Roadmap",
      content: ROADMAP_V1_HTML,
      createdById: amir.id,
      summary: "Initial version",
    },
  });

  await prisma.documentVersion.upsert({
    where: { id: "ver_roadmap_launch_seq" },
    update: {
      documentId: roadmapDoc.id,
      title: "Q4 AI Product Roadmap",
      content: ROADMAP_V2_HTML,
      createdById: sara.id,
      summary: "Added launch sequence and RBAC milestones",
    },
    create: {
      id: "ver_roadmap_launch_seq",
      documentId: roadmapDoc.id,
      title: "Q4 AI Product Roadmap",
      content: ROADMAP_V2_HTML,
      createdById: sara.id,
      summary: "Added launch sequence and RBAC milestones",
    },
  });

  // 1 initial DocumentVersion snapshot for Engineering Architecture & Tradeoffs
  await prisma.documentVersion.upsert({
    where: { id: "ver_arch_initial" },
    update: {
      documentId: archDoc.id,
      title: "Engineering Architecture & Tradeoffs",
      content: ARCHITECTURE_HTML,
      createdById: amir.id,
      summary: "Initial version",
    },
    create: {
      id: "ver_arch_initial",
      documentId: archDoc.id,
      title: "Engineering Architecture & Tradeoffs",
      content: ARCHITECTURE_HTML,
      createdById: amir.id,
      summary: "Initial version",
    },
  });

  // 2 sample Comment entries on Q4 AI Product Roadmap (one open, one resolved)
  await prisma.comment.upsert({
    where: { id: "cmt_roadmap_open" },
    update: {
      documentId: roadmapDoc.id,
      authorId: sara.id,
      body: "Should we include keyboard shortcut hints in the Tiptap toolbar for Q4?",
      resolved: false,
    },
    create: {
      id: "cmt_roadmap_open",
      documentId: roadmapDoc.id,
      authorId: sara.id,
      body: "Should we include keyboard shortcut hints in the Tiptap toolbar for Q4?",
      resolved: false,
    },
  });

  await prisma.comment.upsert({
    where: { id: "cmt_roadmap_resolved" },
    update: {
      documentId: roadmapDoc.id,
      authorId: omar.id,
      body: "Confirmed that VIEWER role cannot mutate document content or resolve comments.",
      resolved: true,
    },
    create: {
      id: "cmt_roadmap_resolved",
      documentId: roadmapDoc.id,
      authorId: omar.id,
      body: "Confirmed that VIEWER role cannot mutate document content or resolve comments.",
      resolved: true,
    },
  });

  console.log("Seeded 3 users, 3 documents, 3 shares, 3 versions, and 2 comments.");
}

main()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
