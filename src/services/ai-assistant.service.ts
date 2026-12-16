import { ValidationError } from "@/domain/errors/app.errors";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";

export type AiAssistAction =
  | "rewrite"
  | "grammar"
  | "summarize"
  | "action_items"
  | "shorten"
  | "expand"
  | "tone"
  | "translate"
  | "outline"
  | "table"
  | "draft"
  | "custom";

export type AiTone = "executive" | "friendly" | "concise" | "technical";
export type AiLanguage =
  | "Arabic"
  | "English"
  | "Spanish"
  | "French"
  | "German"
  | "Portuguese"
  | "Japanese";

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
  "action_items",
  "shorten",
  "expand",
  "tone",
  "translate",
  "outline",
  "table",
  "draft",
  "custom",
]);

const MAX_INPUT_CHARS = 12_000;

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function stripMarkdownFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:html|markdown|md|text)?\s*\n?/i, "")
    .replace(/\n?```\s*$/i, "")
    .trim();
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function polishProse(raw: string): string {
  const collapsed = raw
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.;!?])/g, "$1")
    .trim();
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
    .replace(/\bdefinately\b/gi, "definitely")
    .replace(/\buntill\b/gi, "until")
    .replace(/\bwich\b/gi, "which")
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bcant\b/gi, "can't")
    .replace(/\bwont\b/gi, "won't")
    .replace(/\bdidnt\b/gi, "didn't")
    .replace(/\bdoesnt\b/gi, "doesn't")
    .replace(/\bshouldnt\b/gi, "shouldn't")
    .replace(/\bim\b/gi, "I'm");
}

function tightenPhrasing(raw: string): string {
  return polishProse(raw)
    .replace(/\bin order to\b/gi, "to")
    .replace(/\bdue to the fact that\b/gi, "because")
    .replace(/\bat this point in time\b/gi, "now")
    .replace(/\bin the event that\b/gi, "if")
    .replace(/\bfor the purpose of\b/gi, "for")
    .replace(/\bwith regard to\b/gi, "regarding")
    .replace(/\ba large number of\b/gi, "many")
    .replace(/\bis able to\b/gi, "can")
    .replace(/\b(really|very|actually|basically|literally|simply|just)\s+/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function distillKeySentences(raw: string, limit = 5): string[] {
  const sentences = splitSentences(raw);
  if (sentences.length <= limit) return sentences;

  // Score sentences by position + informative length to pick most representative takeaways
  const scored = sentences.map((s, idx) => {
    const words = s.split(/\s+/).length;
    const positionBoost = idx === 0 ? 3 : idx === sentences.length - 1 ? 1.5 : 0;
    const lengthScore = Math.min(words, 28) / 10;
    return { s, idx, score: positionBoost + lengthScore };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .sort((a, b) => a.idx - b.idx)
    .map((entry) => entry.s);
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
        result: polishProse(cleanText || topic),
        isHtml: false,
      };
    }

    case "rewrite": {
      return {
        result: tightenPhrasing(cleanText || topic),
        isHtml: false,
      };
    }

    case "shorten": {
      const tightened = tightenPhrasing(cleanText || topic);
      const sentences = splitSentences(tightened);
      const kept =
        sentences.length > 2
          ? distillKeySentences(tightened, Math.max(1, Math.ceil(sentences.length / 2)))
          : sentences;
      return {
        result: kept.join(" ") || tightened,
        isHtml: false,
      };
    }

    case "summarize": {
      const distilled = distillKeySentences(cleanText || topic, 5);
      const items =
        distilled.length > 0
          ? distilled
              .map((s) => `<li><p>${escapeHtml(tightenPhrasing(s))}</p></li>`)
              .join("")
          : `<li><p>${escapeHtml(topic)}</p></li>`;
      return {
        result: `<p><strong>Summary</strong></p><ul>${items}</ul>`,
        isHtml: true,
      };
    }

    case "action_items": {
      const sentences = splitSentences(cleanText || topic).slice(0, 6);
      const items =
        sentences.length > 0
          ? sentences
              .map(
                (s) =>
                  `<li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>${escapeHtml(tightenPhrasing(s))}</p></div></li>`
              )
              .join("")
          : `<li data-type="taskItem" data-checked="false"><label><input type="checkbox"></label><div><p>${escapeHtml(topic)}</p></div></li>`;
      return {
        result: `<p><strong>Action Items</strong></p><ul data-type="taskList">${items}</ul>`,
        isHtml: true,
      };
    }

    case "expand": {
      const sentences = splitSentences(polishProse(cleanText || topic));
      if (sentences.length === 0) {
        return { result: `<p>${escapeHtml(topic)}</p>`, isHtml: true };
      }
      const paragraphs = sentences.map((s) => `<p>${escapeHtml(s)}</p>`).join("");
      const points = sentences
        .slice(0, 3)
        .map(
          (s) =>
            `<li><p><strong>Detail:</strong> ${escapeHtml(s.replace(/[.!?]$/, ""))} — define scope, expected outcome, and verification criteria.</p></li>`
        )
        .join("");
      return {
        result: `${paragraphs}<ul>${points}</ul>`,
        isHtml: true,
      };
    }

    case "tone": {
      const tone = input.tone ?? "executive";
      const base = tightenPhrasing(cleanText || topic);
      if (tone === "friendly") {
        const lowerStart = base ? base.charAt(0).toLowerCase() + base.slice(1) : topic;
        return {
          result: `Hi team — ${lowerStart}`,
          isHtml: false,
        };
      }
      if (tone === "concise") {
        const distilled = distillKeySentences(base, 2).join(" ");
        return { result: distilled || base, isHtml: false };
      }
      if (tone === "technical") {
        return {
          result: base,
          isHtml: false,
        };
      }
      return {
        result: base,
        isHtml: false,
      };
    }

    case "translate": {
      const lang = input.language ?? "Spanish";
      const prefixes: Record<AiLanguage, string> = {
        Arabic: "[الترجمة العربية]",
        English: "[English Translation]",
        Spanish: "[Traducción al Español]",
        French: "[Traduction en Français]",
        German: "[Deutsche Übersetzung]",
        Portuguese: "[Tradução em Português]",
        Japanese: "[日本語翻訳]",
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
      const lines = splitSentences(cleanText || topic).slice(0, 6);
      const rows = (lines.length > 0 ? lines : [topic]).map((line, i) => {
        const cols = line
          .split(/[:|\-–—]/)
          .map((p) => p.trim())
          .filter(Boolean);
        const col1 = escapeHtml(cols[0] ?? `Item ${i + 1}`);
        const col2 = escapeHtml(cols.slice(1).join(" — ") || line);
        return `<tr><td>${col1}</td><td>${col2}</td></tr>`;
      });
      return {
        result: `<table><tbody><tr><th>Topic</th><th>Details</th></tr>${rows.join("")}</tbody></table>`,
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

    case "custom": {
      return {
        result: polishProse(cleanText || topic),
        isHtml: false,
      };
    }
  }
}

function isHtmlActionType(action: AiAssistAction): boolean {
  return (
    action === "summarize" ||
    action === "action_items" ||
    action === "expand" ||
    action === "outline" ||
    action === "table" ||
    action === "draft"
  );
}

function buildActionInstruction(input: AiAssistInput): string {
  const isHtml = isHtmlActionType(input.action);
  const formatRule = isHtml
    ? "Output ONLY clean semantic HTML using tags from (h2, h3, p, ul, ol, li, strong, em, table, thead, tbody, tr, th, td). Do NOT include markdown code fences, backticks, <html>/<body> wrappers, or commentary."
    : "Output ONLY the transformed text with no markdown fences, quotes, labels, or conversational preamble. Preserve the original language unless asked to translate.";

  switch (input.action) {
    case "rewrite":
      return `Rewrite and polish the text to be clearer, smoother, and more impactful while preserving the exact meaning and key details. Eliminate repetition and awkward phrasing. ${formatRule}`;
    case "grammar":
      return `Fix all spelling, grammar, punctuation, and capitalization errors while keeping the author's original phrasing, structure, and voice intact. ${formatRule}`;
    case "summarize":
      return `Distill the key points and main ideas into concise, scannable bullet takeaways. Do NOT copy sentences verbatim; synthesize the core meaning into a <p><strong>Summary</strong></p> followed by a <ul><li>...</li></ul> of 3–6 crisp bullets. ${formatRule}`;
    case "action_items":
      return `Extract concrete, actionable next steps and tasks from the text. Format as <p><strong>Action Items</strong></p> followed by a <ul><li>...</li></ul> list where each item starts with an imperative verb. ${formatRule}`;
    case "shorten":
      return `Make the text noticeably shorter and tighter (roughly 40–60% shorter) while keeping all essential facts and intent. ${formatRule}`;
    case "expand":
      return `Expand and elaborate on the selected text with concrete explanation, helpful context, and clear structure (<p> and optional <ul><li>...</li></ul>). Stay strictly relevant to the subject matter. ${formatRule}`;
    case "tone": {
      const toneGuide: Record<AiTone, string> = {
        executive: "decisive, strategic, outcome-focused, suitable for leadership",
        concise: "crisp, direct, zero fluff, high signal-to-noise",
        friendly: "warm, approachable, collaborative, natural",
        technical: "precise, unambiguous, engineering-oriented",
      };
      const tone = input.tone ?? "executive";
      return `Rewrite the text in a ${tone} tone (${toneGuide[tone]}), preserving all facts without adding generic filler labels like "Executive Summary:". ${formatRule}`;
    }
    case "translate":
      return `Translate the text accurately and naturally into ${input.language ?? "Arabic"}, preserving formatting, nuance, and technical terms where appropriate. ${formatRule}`;
    case "outline":
      return `Create a well-structured document outline about the topic using <h2>, <h3>, <ul>, and <li> tags with clear, logical sections. ${formatRule}`;
    case "table":
      return `Convert the content into a clean, well-organized HTML <table> with an accurate <tr><th>...</th></tr> header row and structured data rows (<tr><td>...</td></tr>). Choose appropriate column headers for the content. ${formatRule}`;
    case "draft":
      return `Draft a polished, ready-to-use document section on the requested topic using clean HTML (<h2>, <p>, <ul>, <li>, <strong>). ${formatRule}`;
    case "custom":
      return `Apply the user's instruction to the selected content: "${input.prompt || "Improve this text"}". ${formatRule}`;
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

  const isHtmlAction = isHtmlActionType(input.action);
  const instruction = buildActionInstruction(input);
  const userContent = input.prompt && input.action !== "custom"
    ? `${instruction}\n\nAdditional context: ${input.prompt}\n\nContent:\n${input.text}`
    : `${instruction}\n\nContent:\n${input.text || input.prompt || ""}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14_000);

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
                "You are Mawlio AI, a crisp, high-precision document writing assistant. Follow formatting rules strictly.",
            },
            {
              role: "user",
              content: userContent,
            },
          ],
          temperature: 0.35,
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const raw = json.choices?.[0]?.message?.content;
        const content = raw ? stripMarkdownFences(raw) : "";
        if (content) {
          return { result: content, isHtml: isHtmlAction, provider: "openai" };
        }
      }
    }

    if (geminiKey) {
      const configured = process.env.GEMINI_MODEL?.trim();
      const candidateModels = Array.from(
        new Set(
          [configured, "gemini-2.5-flash", "gemini-2.0-flash"].filter(
            (m): m is string => Boolean(m)
          )
        )
      );

      for (const model of candidateModels) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: "You are Mawlio AI, a crisp, high-precision document writing assistant. Follow output formatting instructions strictly.",
                  },
                ],
              },
              contents: [
                {
                  parts: [{ text: userContent }],
                },
              ],
              generationConfig: {
                temperature: 0.35,
              },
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
          const raw = json.candidates?.[0]?.content?.parts?.[0]?.text;
          const content = raw ? stripMarkdownFences(raw) : "";
          if (content) {
            return { result: content, isHtml: isHtmlAction, provider: "gemini" };
          }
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
