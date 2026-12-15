import { describe, expect, it } from "vitest";
import { ValidationError } from "@/domain/errors/app.errors";
import { buildServices } from "../helpers/fake-repositories";

describe("AiAssistantService", () => {
  it("transforms text cleanly for grammar, rewrite, summarize, outline, table, and translate", async () => {
    const { aiAssistantService } = buildServices();

    const grammar = await aiAssistantService.assist({
      action: "grammar",
      text: "teh launch occured without issues  i appreciate it",
    });
    expect(grammar.result).toContain("the launch occurred");
    expect(grammar.result).toContain("I appreciate");

    const summary = await aiAssistantService.assist({
      action: "summarize",
      text: "First milestone shipped cleanly. Second milestone starts Monday.",
    });
    expect(summary.isHtml).toBe(true);
    expect(summary.result).toContain("<ul>");
    expect(summary.result).toContain("First milestone shipped cleanly");

    const table = await aiAssistantService.assist({
      action: "table",
      text: "Latency: Under 25ms. Uptime: 99.99%",
    });
    expect(table.isHtml).toBe(true);
    expect(table.result).toContain("<table>");
    expect(table.result).toContain("<th>Topic</th>");

    const outline = await aiAssistantService.assist({
      action: "outline",
      text: "Mawlio Sync Engine",
    });
    expect(outline.isHtml).toBe(true);
    expect(outline.result).toContain("<h2>Mawlio Sync Engine");

    const translated = await aiAssistantService.assist({
      action: "translate",
      text: "Welcome to Mawlio",
      language: "Arabic",
    });
    expect(translated.result).toContain("Welcome to Mawlio");
  });

  it("rejects empty inputs and unsupported actions", async () => {
    const { aiAssistantService } = buildServices();

    await expect(
      aiAssistantService.assist({
        action: "rewrite",
        text: "   ",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      aiAssistantService.assist({
        action: "invalid" as unknown as "rewrite",
        text: "hello",
      })
    ).rejects.toThrow(ValidationError);
  });
});
