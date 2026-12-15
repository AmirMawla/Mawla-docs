export interface DocumentTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  defaultTitle: string;
  tags: string[];
  accent: string;
  content: string;
}

export const DOCUMENT_TEMPLATES: readonly DocumentTemplate[] = [
  {
    id: "blank",
    name: "Blank document",
    category: "General",
    description: "Clean US Letter canvas ready for rich writing.",
    defaultTitle: "Untitled Document",
    tags: [],
    accent: "from-teal-500/20 to-emerald-500/5 border-teal-500/25",
    content: "<p></p>",
  },
  {
    id: "engineering-rfc",
    name: "Engineering RFC",
    category: "Engineering",
    description: "Architecture decision, tradeoffs, and rollout checklist.",
    defaultTitle: "RFC: Service Architecture Proposal",
    tags: ["rfc", "engineering"],
    accent: "from-sky-500/20 to-blue-500/5 border-sky-500/25",
    content: `<h1>RFC: Service Architecture Proposal</h1>
<aside data-callout="info" class="mawlio-callout mawlio-callout--info"><p><strong>Status:</strong> Draft · <strong>Authors:</strong> Engineering Team</p></aside>
<h2>1. Context & Problem Statement</h2>
<p>Summarize the technical bottleneck, user impact, and constraints driving this proposal.</p>
<h2>2. Proposed Design & Tradeoffs</h2>
<table><tbody><tr><th>Option</th><th>Latency Impact</th><th>Operational Complexity</th></tr><tr><td>Option A (Edge Sync)</td><td>&lt; 25ms p95</td><td>Low</td></tr><tr><td>Option B (Regional Shards)</td><td>&lt; 10ms p95</td><td>Medium</td></tr></tbody></table>
<h2>3. Rollout Checklist</h2>
<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Schema migration &amp; shadow reads</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Canary deployment at 10% traffic</p></div></li></ul>`,
  },
  {
    id: "meeting-notes",
    name: "Meeting Notes",
    category: "Team",
    description: "Agenda, key decisions, and trackable action items.",
    defaultTitle: "Weekly Sync — Meeting Notes",
    tags: ["meeting", "notes"],
    accent: "from-amber-500/20 to-orange-500/5 border-amber-500/25",
    content: `<h1>Weekly Product &amp; Engineering Sync</h1>
<p><strong>Date:</strong> Today · <strong>Facilitator:</strong> Team Lead</p>
<h2>Agenda</h2>
<ul><li><p>Sprint velocity &amp; blockers review</p></li><li><p>Customer feedback triage</p></li><li><p>Release readiness sign-off</p></li></ul>
<h2>Decisions Made</h2>
<blockquote><p>Capture final alignment and owners for follow-up decisions here.</p></blockquote>
<h2>Action Items</h2>
<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Finalize Q1 milestone checklist</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Share stakeholder summary link</p></div></li></ul>`,
  },
  {
    id: "project-proposal",
    name: "Project Proposal",
    category: "Product",
    description: "Executive summary, goals, timeline, and budget scope.",
    defaultTitle: "Q1 Initiative — Project Proposal",
    tags: ["proposal", "product"],
    accent: "from-violet-500/20 to-fuchsia-500/5 border-violet-500/25",
    content: `<h1>Q1 Initiative — Project Proposal</h1>
<h2>Executive Summary</h2>
<p>Outline the strategic objective, target users, and measurable success outcomes.</p>
<h2>Key Milestones</h2>
<table><tbody><tr><th>Phase</th><th>Deliverable</th><th>Target Date</th></tr><tr><td>Discovery</td><td>Validated customer spec</td><td>Week 2</td></tr><tr><td>Build</td><td>Production beta launch</td><td>Week 6</td></tr></tbody></table>
<aside data-callout="tip" class="mawlio-callout mawlio-callout--tip"><p>Use <strong>Suggesting Mode</strong> to gather stakeholder edits before final sign-off.</p></aside>`,
  },
  {
    id: "modern-resume",
    name: "Modern Resume",
    category: "Career",
    description: "Structured technical CV with clean section hierarchy.",
    defaultTitle: "Curriculum Vitae — Professional Profile",
    tags: ["resume", "cv"],
    accent: "from-emerald-500/20 to-teal-500/5 border-emerald-500/25",
    content: `<h1>Full Name — Senior Software Engineer</h1>
<p>Cairo · name@example.com · github.com/username</p>
<h2>Experience</h2>
<h3>Lead Full-Stack Engineer — Tech Company</h3>
<p><em>2023 – Present</em></p>
<ul><li><p>Architected real-time collaborative workspaces serving 50K+ weekly active users.</p></li><li><p>Reduced p95 document sync latency by 62% with delta CRDT persistence.</p></li></ul>
<h2>Education &amp; Core Stack</h2>
<p><strong>B.Sc. Computer &amp; Systems Engineering</strong> — TypeScript, React, Next.js, Node.js, PostgreSQL.</p>`,
  },
];
