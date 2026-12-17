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
    id: "amir-cv",
    name: "Amir Abdelmawla CV",
    category: "Career",
    description: "Full-Stack Software Engineer resume formatted ready for PDF export.",
    defaultTitle: "Amir Abdelmawla Amin — CV",
    tags: ["cv", "resume", "career"],
    accent: "from-emerald-500/25 to-teal-500/10 border-emerald-500/35",
    content: `<h1>AMIR ABDELMAWLA AMIN</h1>
<p><strong>Phone:</strong> +20 101 891 0486 · <strong>Email:</strong> <a href="mailto:amirmawla27@gmail.com">amirmawla27@gmail.com</a> · <strong>Location:</strong> Cairo, Egypt</p>
<p><a href="https://linkedin.com/in/amirabdelmawla">linkedin.com/in/amirabdelmawla</a> · <a href="https://github.com/AmirMawla">github.com/AmirMawla</a> · <a href="https://my-portfolio-v2-blush-six.vercel.app">my-portfolio-v2-blush-six.vercel.app</a></p>
<hr />
<h2>Professional Summary</h2>
<p>Dynamic and results-driven Full-Stack Software Engineer with a proven track record of designing, building, and scaling robust web applications and APIs. Highly proficient across the modern software stack, including .NET, Node.js, NestJS, Angular, and React. Adept at translating complex business requirements into clean, maintainable code, optimizing database performance, and collaborating in Agile environments to deliver high-quality, user-centric solutions.</p>
<h2>Education</h2>
<h3>9-Month Diploma – Open Source Application Development <em>(Oct. 2025 – Aug. 2026)</em></h3>
<p><em>Information Technology Institute (ITI) – Zagazig Branch</em></p>
<h3>B.Sc. in Computer and Systems Engineering, Faculty of Engineering <em>(Sep. 2020 – Jun. 2025)</em></h3>
<p><em>Zagazig University · Grade: Very Good</em></p>
<ul><li><p><strong>Graduation Project:</strong> Integrated City Management System (ICMS) — <strong>Grade: Excellent</strong></p></li></ul>
<h2>Internships</h2>
<h3>Digital Egypt Pioneers Initiative (DEPI) <em>(Mar. 2024 – Dec. 2024)</em></h3>
<p><em>Full-Stack .NET Developer Intern · Hybrid</em></p>
<h3>Information Technology Institute (ITI) <em>(Jul. 2024 – Sep. 2024)</em></h3>
<p><em>Summer Training Intern · .NET Development · Hybrid</em></p>
<h2>Work Experience</h2>
<h3>Digital Egypt Cubs Initiative (DECI) <em>(Jul. 2024 – Sep. 2024)</em></h3>
<p><em>Programming Instructor · Remote</em></p>
<ul><li><p>Designed and delivered a programming curriculum for young learners, translating abstract concepts into clear, practical lessons; consistently received positive feedback for clarity and engagement.</p></li></ul>
<h2>Projects</h2>
<h3>Aian – Organizational Intelligence Platform, Best Project Award in Track</h3>
<p><strong>Stack:</strong> Next.js, NestJS, PostgreSQL, Neo4j · <a href="https://github.com/AmirMawla/Aian">github.com/AmirMawla/Aian</a></p>
<ul><li><p>Developed an AI-powered organizational intelligence platform that captures knowledge from communication, project management, and documentation tools, and provide context-aware organizational insights.</p></li></ul>
<h3>Integrated City Management System (ICMS)</h3>
<p><strong>Stack:</strong> .NET, SQL Server, React · <a href="https://github.com/AmirMawla/Service-Provider-">github.com/AmirMawla/Service-Provider-</a></p>
<ul><li><p>Smart city platform built on microservice architecture connecting government entities, service providers, and citizens; owned the service-provider microservice end-to-end — API design, business logic, and data layer.</p></li></ul>
<h3>IRB Digital System — Zagazig University Faculty of Medicine</h3>
<p><strong>Stack:</strong> Laravel, Vue.js, MySQL · <a href="https://github.com/AmirMawla/iti_irb_frontend_vue">github.com/AmirMawla/iti_irb_frontend_vue</a> · <a href="https://github.com/AmirMawla/iti_irb_backend_laravel">github.com/AmirMawla/iti_irb_backend_laravel</a></p>
<ul><li><p>Institutional research platform developed for the Faculty of Medicine at Zagazig University, digitize the research application lifecycle from protocol submission through multi-stage academic reviews and final approvals.</p></li></ul>
<h2>Certificates</h2>
<ul><li><p><strong>AWS Certified Cloud Practitioner (CLF-C02)</strong> — Aug. 2025</p></li></ul>
<h2>Technical Skills</h2>
<ul>
<li><p><strong>Languages:</strong> C#, JavaScript (ES6+), TypeScript, Java, C++</p></li>
<li><p><strong>Databases:</strong> SQL Server, MySQL, PostgreSQL, MongoDB, Redis</p></li>
<li><p><strong>Backend:</strong> ASP.NET Core, ASP.NET MVC, Entity Framework, LINQ, Node.js, NestJS, Express</p></li>
<li><p><strong>Frontend:</strong> Angular, React, Next.js, Vue.js, HTML5, CSS3, Bootstrap, Tailwind CSS</p></li>
<li><p><strong>Tools &amp; Practices:</strong> WordPress, Odoo, Git, Docker, Azure, Linux/Bash, Design Patterns, Agile/Scrum, IoT, OOP, DSA</p></li>
<li><p><strong>Personal Skills:</strong> Problem-Solving, Team Collaboration, Communication, Leadership, Critical Thinking</p></li>
</ul>
<h2>Languages</h2>
<p><strong>Arabic:</strong> Native · <strong>English:</strong> Advanced – Professional Working Proficiency</p>
<h2>Additional Information</h2>
<p><strong>Date of Birth:</strong> 09 January 2002 · <strong>Military Status:</strong> Completed</p>`,
  },
  {
    id: "engineering-rfc",
    name: "Engineering RFC",
    category: "Engineering",
    description: "Complete architecture decision record with tradeoffs, APIs & rollout.",
    defaultTitle: "RFC: Service Architecture Proposal",
    tags: ["rfc", "engineering"],
    accent: "from-sky-500/20 to-blue-500/5 border-sky-500/25",
    content: `<h1>RFC: Service Architecture Proposal</h1>
<aside data-callout="info" class="mawlio-callout mawlio-callout--info"><p><strong>Status:</strong> Draft · <strong>Author:</strong> Engineering Team · <strong>Target Release:</strong> Q1 · <strong>Reviewers:</strong> Platform &amp; Security</p></aside>
<h2>1. Context &amp; Problem Statement</h2>
<p>Describe the current system behavior, observed production bottleneck (latency, throughput, or reliability), and why solving this now matters for end users.</p>
<ul><li><p><strong>Current baseline:</strong> p95 latency 180ms, single-region failover.</p></li><li><p><strong>Goal:</strong> Sub-30ms p95 sync with zero data loss during region failover.</p></li></ul>
<h2>2. Proposed Architecture &amp; Tradeoffs</h2>
<p>Compare viable architectural approaches before locking in the implementation path:</p>
<table><tbody><tr><th>Option</th><th>Latency Impact</th><th>Operational Complexity</th><th>Recommendation</th></tr><tr><td>Option A — Edge CRDT Sync</td><td>&lt; 25ms p95</td><td>Low</td><td>Recommended</td></tr><tr><td>Option B — Regional Read Replicas</td><td>&lt; 15ms p95 reads</td><td>Medium</td><td>Deferred</td></tr><tr><td>Option C — Central Lock Service</td><td>~90ms p95</td><td>High</td><td>Rejected</td></tr></tbody></table>
<h2>3. Data Model &amp; Failure Modes</h2>
<p>Document backward-compatible schema migrations, idempotency guarantees, retry backoff policy, and fallback behavior if upstream dependencies degrade.</p>
<aside data-callout="warning" class="mawlio-callout mawlio-callout--warning"><p>Verify all database migrations are additive and reversible before deploying canary traffic.</p></aside>
<h2>4. Rollout &amp; Verification Checklist</h2>
<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Run additive schema migration &amp; verify indexes with EXPLAIN ANALYZE</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Ship behind feature flag to 10% canary traffic</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Confirm p95 latency, error budget, and alerting dashboards stay green for 24h</p></div></li></ul>`,
  },
  {
    id: "meeting-notes",
    name: "Meeting Notes",
    category: "Team",
    description: "Structured agenda, attendees, decisions log & owner action items.",
    defaultTitle: "Weekly Sync — Meeting Notes",
    tags: ["meeting", "notes"],
    accent: "from-amber-500/20 to-orange-500/5 border-amber-500/25",
    content: `<h1>Weekly Product &amp; Engineering Sync</h1>
<p><strong>Date:</strong> Today · <strong>Facilitator:</strong> Team Lead · <strong>Attendees:</strong> Product, Engineering, Design</p>
<hr />
<h2>1. Check-in &amp; Sprint Health</h2>
<ul><li><p><strong>On track:</strong> Core collaboration sync &amp; export pipeline verified in staging.</p></li><li><p><strong>Risks / Blockers:</strong> Track open items requiring cross-team sign-off below.</p></li></ul>
<h2>2. Discussion Agenda</h2>
<table><tbody><tr><th>Topic</th><th>Owner</th><th>Timebox</th><th>Outcome</th></tr><tr><td>Release readiness &amp; QA sign-off</td><td>Engineering</td><td>15 min</td><td>Pending final test pass</td></tr><tr><td>Customer feedback triage</td><td>Product</td><td>10 min</td><td>Prioritized top 3 UX fixes</td></tr><tr><td>Next sprint scope</td><td>Team</td><td>15 min</td><td>Confirmed milestones</td></tr></tbody></table>
<h2>3. Key Decisions Made</h2>
<blockquote><p>Record every binding decision with clear rationale and effective date so teammates absent from the call stay aligned.</p></blockquote>
<h2>4. Action Items</h2>
<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p><strong>@Owner:</strong> Finalize Q1 milestone checklist and share link in channel</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p><strong>@Owner:</strong> Update staging environment variables and run smoke tests</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p><strong>@Owner:</strong> Circulate release notes before Friday cut</p></div></li></ul>`,
  },
  {
    id: "project-proposal",
    name: "Project Proposal",
    category: "Product",
    description: "Executive brief with objectives, scope, milestones & success KPIs.",
    defaultTitle: "Q1 Initiative — Project Proposal",
    tags: ["proposal", "product"],
    accent: "from-violet-500/20 to-fuchsia-500/5 border-violet-500/25",
    content: `<h1>Q1 Initiative — Project Proposal</h1>
<aside data-callout="tip" class="mawlio-callout mawlio-callout--tip"><p>Use <strong>Suggesting Mode</strong> or inline <strong>@mentions</strong> to gather stakeholder sign-off directly on each milestone.</p></aside>
<h2>1. Executive Summary</h2>
<p>Summarize the business opportunity, target audience, and expected impact in 2–3 crisp sentences.</p>
<h2>2. Goals &amp; Non-Goals</h2>
<ul><li><p><strong>In Scope:</strong> Core user workflows, role-based access control, automated export fidelity.</p></li><li><p><strong>Out of Scope (Phase 1):</strong> Legacy custom plugin integrations.</p></li></ul>
<h2>3. Milestones &amp; Ownership</h2>
<table><tbody><tr><th>Phase</th><th>Deliverable</th><th>Owner</th><th>Target Date</th></tr><tr><td>Phase 1 — Discovery</td><td>Validated PRD &amp; UX prototypes</td><td>Product &amp; Design</td><td>Week 2</td></tr><tr><td>Phase 2 — Engineering</td><td>Core implementation &amp; integration tests</td><td>Engineering</td><td>Week 5</td></tr><tr><td>Phase 3 — Launch</td><td>Beta rollout &amp; telemetry review</td><td>Cross-functional</td><td>Week 6</td></tr></tbody></table>
<h2>4. Success Metrics (KPIs)</h2>
<table><tbody><tr><th>Metric</th><th>Baseline</th><th>Target</th></tr><tr><td>Weekly active editors</td><td>—</td><td>+35% within 60 days</td></tr><tr><td>Task completion rate</td><td>—</td><td>&ge; 95%</td></tr></tbody></table>`,
  },
  {
    id: "product-prd",
    name: "Product Spec (PRD)",
    category: "Product",
    description: "User stories, acceptance criteria, edge cases & launch plan.",
    defaultTitle: "Feature PRD — Specification",
    tags: ["prd", "spec", "product"],
    accent: "from-rose-500/20 to-pink-500/5 border-rose-500/25",
    content: `<h1>Feature PRD — Product Requirements</h1>
<p><strong>Status:</strong> In Review · <strong>PM:</strong> Product Lead · <strong>Tech Lead:</strong> Engineering</p>
<h2>1. Problem &amp; User Persona</h2>
<p>Define who experiences this friction today, how they work around it, and why solving it creates measurable value.</p>
<h2>2. User Stories &amp; Acceptance Criteria</h2>
<table><tbody><tr><th>ID</th><th>User Story</th><th>Acceptance Criteria</th><th>Priority</th></tr><tr><td>US-1</td><td>As an editor, I can organize folders &amp; docs together</td><td>Folders and files render in unified Drive layout with view sizing</td><td>P0</td></tr><tr><td>US-2</td><td>As a reviewer, I can restore any historical snapshot</td><td>All saved checkpoints and manual versions can be previewed and restored</td><td>P0</td></tr></tbody></table>
<h2>3. Edge Cases &amp; Permissions</h2>
<ul><li><p><strong>Permissions:</strong> Viewers cannot mutate content; Commenters use Suggesting mode.</p></li><li><p><strong>Empty &amp; Error States:</strong> Clear recovery CTA with zero silent failures.</p></li></ul>
<h2>4. Launch Readiness</h2>
<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Design &amp; accessibility review signed off</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>End-to-end tests passing across desktop and mobile viewports</p></div></li></ul>`,
  },
];
