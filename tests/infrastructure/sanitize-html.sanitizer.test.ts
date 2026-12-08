import { describe, expect, it } from "vitest";
import { SanitizeHtmlContentSanitizer } from "@/infrastructure/security/sanitize-html.sanitizer";

describe("SanitizeHtmlContentSanitizer", () => {
  const sanitizer = new SanitizeHtmlContentSanitizer();

  it("preserves safe image layout attributes while stripping dangerous handlers", () => {
    const html =
      '<p>Spec</p><img src="https://ik.imagekit.io/demo/a.png" alt="Diagram" data-width="50%" data-align="center" onerror="alert(1)" />';

    const cleaned = sanitizer.sanitize(html);
    expect(cleaned).toContain('src="https://ik.imagekit.io/demo/a.png"');
    expect(cleaned).toContain('alt="Diagram"');
    expect(cleaned).toContain('data-width="50%"');
    expect(cleaned).toContain('data-align="center"');
    expect(cleaned).not.toContain("onerror");
  });

  it("drops invalid image width and alignment attributes", () => {
    const html =
      '<img src="https://ik.imagekit.io/demo/b.png" data-width="expression(alert(1))" data-align="floating" />';

    const cleaned = sanitizer.sanitize(html);
    expect(cleaned).toContain('src="https://ik.imagekit.io/demo/b.png"');
    expect(cleaned).not.toContain("data-width");
    expect(cleaned).not.toContain("data-align");
  });
});
