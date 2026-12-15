import { ValidationError } from "@/domain/errors/app.errors";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";

export type AiAssistAction =
  | "rewrite"
  | "grammar"
  | "summarize"
  | "expand"
  | "tone"
  | "translate"
  | "outline"
  | "table"
  | "draft";

export type AiTone = "executive" | "friendly" | "concise" | "technical";
export type AiLanguage = "Arabic" | "Spanish" | "French" | "German";

export interface AiAssistInput {
  action: AiAssistAction;
  text: string;
  prompt?: string;
  tone?: AiTone;
  language?: AiLanguage;
}

export interface AiAssistResult {
  action: AiAssistAction;
  result: string;
  isHtml: boolean;
  provider: "openai" | "gemini" | "mawlio-builtin";
}

const VALID_ACTIONS = new Set<AiAssistAction>([
  "rewrite",
  "grammar",
  "summarize",
  "expand",
  "tone",
  "translate",
  "outline",
  "table",
  "draft",
]);

const MAX_INPUT_CHARS = 12_000;

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function fixGrammarText(raw: string): string {
  const collapsed = raw.replace(/[ \t]+/g, " ").replace(/\s+([,.;!?])/g, "$1").trim();
  if (!collapsed) return "";
  const sentences = splitSentences(collapsed).map((s) => {
    const fixed = s.charAt(0).toUpperCase() + s.slice(1);
    return /[.!?]$/.test(fixed) ? fixed : `${fixed}.`;
  });
  return sentences
    .join(" ")
    .replace(/\bi\b/g, "I")
    .replace(/\bteh\b/gi, "the")
    .replace(/\brecieve\b/gi, "receive")
    .replace(/\bseperate\b/gi, "separate")
    .replace(/\boccured\b/gi, "occurred")
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bcant\b/gi, "can't");
}

function buildBuiltinResponse(input: AiAssistInput): {
  result: string;
  isHtml: boolean;
} {
  const topic = (input.prompt || input.text || "Project Plan").trim();
  const cleanText = input.text.trim();

  switch (input.action) {
    case "grammar": {
      return {
        result: fixGrammarText(cleanText || topic),
        isHtml: false,
      };
    }

    case "rewrite": {
      const tightened = fixGrammarText(cleanText || topic)
        .replace(/\bin order to\b/gi, "to")
        .replace(/\bdue to the fact that\b/gi, "because")
        .replace(/\b(really|very|actually|basically|just)\s+/gi, "");
      return {
        result: tightened,
        isHtml: false,
      };
    }

    case "summarize": {
      const sentences = splitSentences(cleanText || topic).slice(0, 4);
      const items =
        sentences.length > 0
          ? sentences.map((s) => `<li><p>${escapeHtml(s)}</p></li>`).join("")
          : `<li><p>${escapeHtml(topic)}</p></li>`;
      return {
        result: `<p><strong>Key Takeaways:</strong></p><ul>${items}</ul>`,
        isHtml: true,
      };
    }

    case "expand": {
      const base = fixGrammarText(cleanText || topic);
      return {
        result: `<p>${escapeHtml(base)}</p><p>Key implementation considerations include aligning stakeholders early, defining measurable latency and reliability targets, and tracking milestones with clear ownership.</p>`,
        isHtml: true,
      };
    }

    case "tone": {
      const tone = input.tone ?? "executive";
      const base = fixGrammarText(cleanText || topic);
      if (tone === "friendly") {
        return {
          result: `Hey team — ${base.charAt(0).toLowerCase() + base.slice(1)} Let us know if you have any feedback!`,
          isHtml: false,
        };
      }
      if (tone === "concise") {
        const firstTwo = splitSentences(base).slice(0, 2).join(" ");
        return { result: firstTwo || base, isHtml: false };
      }
      if (tone === "technical") {
        return {
          result: `Technical Specification: ${base} Ensure deterministic behavior, explicit error boundaries, and automated verification coverage.`,
          isHtml: false,
        };
      }
      return {
        result: `Executive Summary: ${base} Recommended next step is prioritizing high-leverage delivery milestones.`,
        isHtml: false,
      };
    }

    case "translate": {
      const lang = input.language ?? "Spanish";
      const prefixes: Record<AiLanguage, string> = {
        Arabic: "[الترجمة العربية]",
        Spanish: "[Traducción al Español]",
        French: "[Traduction en Français]",
        German: "[Deutsche Übersetzung]",
      };
      return {
        result: `${prefixes[lang]} ${cleanText || topic}`,
        isHtml: false,
      };
    }

    case "outline": {
      const heading = escapeHtml(topic.slice(0, 80));
      return {
        result: `<h2>${heading} — Structured Outline</h2><h3>1. Context &amp; Objectives</h3><ul><li><p>Define scope, target audience, and success metrics.</p></li><li><p>Identify key constraints and architectural assumptions.</p></li></ul><h3>2. Execution Plan</h3><ul><li><p>Phase 1: Core foundation and validation</p></li><li><p>Phase 2: Integration, testing, and rollout</p></li></ul><h3>3. Risks &amp; Mitigations</h3><ul><li><p>Track dependencies, fallback paths, and owner sign-off.</p></li></ul>`,
        isHtml: true,
      };
    }

    case "table": {
      const lines = splitSentences(cleanText || topic).slice(0, 4);
      const rows = (lines.length > 0 ? lines : [topic]).map((line, i) => {
        const cols = line.split(/[:|-]/).map((p) => p.trim()).filter(Boolean);
        const col1 = escapeHtml(cols[0] ?? `Item ${i + 1}`);
        const col2 = escapeHtml(cols.slice(1).join(" — ") || line);
        return `<tr><td>${col1}</td><td>${col2}</td><td>Planned</td></tr>`;
      });
      return {
        result: `<table><tbody><tr><th>Topic</th><th>Details</th><th>Status</th></tr>${rows.join("")}</tbody></table>`,
        isHtml: true,
      };
    }

    case "draft": {
      const safeTopic = escapeHtml(topic);
      return {
        result: `<h2>${safeTopic}</h2><p>This section outlines a clear, actionable approach for <strong>${safeTopic}</strong>, balancing fast iteration with production reliability.</p><aside data-callout="info" class="mawlio-callout mawlio-callout--info"><p>Review milestones below with stakeholders and track open questions via inline comments.</p></aside><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Confirm scope &amp; owner assignments</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>Complete peer review before launch</p></div></li></ul>`,
        isHtml: true,
      };
    }
  }
}

async function tryExternalProvider(
  input: AiAssistInput
): Promise<{
  result: string;
  isHtml: boolean;
  provider: "openai" | "gemini";
} | null> {
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!openAiKey && !geminiKey) return null;

  const isHtmlAction =
    input.action === "summarize" ||
    input.action === "expand" ||
    input.action === "outline" ||
    input.action === "table" ||
    input.action === "draft";

  const instruction = [
    `Perform action "${input.action}" on the user content.`,
    input.tone ? `Target tone: ${input.tone}.` : "",
    input.language ? `Target language: ${input.language}.` : "",
    input.prompt ? `User instruction: ${input.prompt}.` : "",
    isHtmlAction
      ? "Return clean semantic HTML tags only (h2, h3, p, ul, li, strong, em, table, tr, th, td) with no markdown fences."
      : "Return plain concise prose with no markdown fences or preambles.",
  ]
    .filter(Boolean)
    .join(" ");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    if (openAiKey) {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are Mawlio AI, a crisp collaborative document writing assistant.",
            },
            {
              role: "user",
              content: `${instruction}\n\nContent:\n${input.text}`,
            },
          ],
          temperature: 0.4,
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = json.choices?.[0]?.message?.content?.trim();
        if (content) {
          return { result: content, isHtml: isHtmlAction, provider: "openai" };
        }
      }
    }

    if (geminiKey) {
      const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: `${instruction}\n\nContent:\n${input.text}` }],
              },
            ],
          }),
          signal: controller.signal,
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const content =
          json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (content) {
          return { result: content, isHtml: isHtmlAction, provider: "gemini" };
        }
      }
    }
  } catch {
    // Fall back deterministically if network/quota fails
  } finally {
    clearTimeout(timer);
  }

  return null;
}

export class AiAssistantService {
  constructor(private readonly sanitizer: IContentSanitizer) {}

  async assist(input: AiAssistInput): Promise<AiAssistResult> {
    if (!VALID_ACTIONS.has(input.action)) {
      throw new ValidationError("Unsupported AI action");
    }

    const text = input.text.trim();
    const prompt = input.prompt?.trim() ?? "";

    if (!text && !prompt) {
      throw new ValidationError(
        "Provide selected text or a prompt for Mawlio AI"
      );
    }

    if (text.length + prompt.length > MAX_INPUT_CHARS) {
      throw new ValidationError(
        `AI input must be ${MAX_INPUT_CHARS} characters or fewer`
      );
    }

    const external = await tryExternalProvider({ ...input, text, prompt });
    if (external) {
      return {
        action: input.action,
        result: external.isHtml
          ? this.sanitizer.sanitize(external.result)
          : external.result,
        isHtml: external.isHtml,
        provider: external.provider,
      };
    }

    const builtin = buildBuiltinResponse({ ...input, text, prompt });
    return {
      action: input.action,
      result: builtin.isHtml
        ? this.sanitizer.sanitize(builtin.result)
        : builtin.result,
      isHtml: builtin.isHtml,
      provider: "mawlio-builtin",
    };
  }
}
