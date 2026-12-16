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

  it("preserves rich power blocks (tables, callouts, toggles, math, bookmarks, footnotes) while stripping XSS", () => {
    const html = [
      '<p style="text-align: center"><mark data-color="#fef08a" style="background-color: #fef08a">Highlight</mark></p>',
      '<aside data-callout="warning"><p>Watch out</p></aside>',
      '<div data-toggle="true" data-summary="Details" data-open="true"><p>Inner</p></div>',
      '<div data-math-block="true" data-latex="E = mc^2">E = mc^2</div>',
      '<table><tbody><tr><th data-bg="#ccfbf1" style="background-color: #ccfbf1">Col</th><td data-bg="javascript:alert(1)">Bad</td></tr></tbody></table>',
      '<a href="https://mawlio.app" onclick="evil()">Link</a><a href="javascript:alert(1)">BadLink</a>',
      '<a id="bm-top" data-bookmark-id="bm-top" data-bookmark-label="Top" href="#bm-top">Top</a>',
      '<sup data-footnote-id="fn-1" data-footnote-number="1" data-footnote-note="Source" title="Source">[1]</sup>',
      '<script>alert(1)</script>',
    ].join("");

    const cleaned = sanitizer.sanitize(html);
    expect(cleaned).toContain('data-callout="warning"');
    expect(cleaned).toContain('data-toggle="true"');
    expect(cleaned).toContain('data-math-block="true"');
    expect(cleaned).toContain('data-bg="#ccfbf1"');
    expect(cleaned).not.toContain("javascript:");
    expect(cleaned).not.toContain("onclick");
    expect(cleaned).not.toContain("<script>");
    expect(cleaned).toContain('href="https://mawlio.app"');
    expect(cleaned).toContain('data-bookmark-id="bm-top"');
    expect(cleaned).toContain('data-footnote-id="fn-1"');
  });

  it("preserves safe inline comment highlight attributes and discards malformed ones", () => {
    const html =
      '<p>Hello <span data-comment-id="cmt_abc123" class="mawlio-comment-highlight evil-class" onclick="alert(1)">world</span> and <span data-comment-id="bad id!">@bad</span></p>';
    const cleaned = sanitizer.sanitize(html);
    expect(cleaned).toContain('data-comment-id="cmt_abc123"');
    expect(cleaned).toContain('class="mawlio-comment-highlight"');
    expect(cleaned).not.toContain("evil-class");
    expect(cleaned).not.toContain("onclick");
    expect(cleaned).not.toContain("bad id!");
  });

  it("preserves safe table styling attributes while dropping unsafe values", () => {
    const html = [
      '<table class="mawlio-table" data-table-width="75%" data-table-align="center" data-table-borders="horizontal" data-table-density="compact" data-table-striped="true">',
      '<tbody><tr><th data-bg="#ccfbf1" data-valign="middle">Header</th><td data-valign="bottom">Cell</td></tr></tbody></table>',
      '<table data-table-width="expression(1)" data-table-align="floating"><td data-valign="evil">X</td></table>',
    ].join("");
    const cleaned = sanitizer.sanitize(html);
    expect(cleaned).toContain('data-table-width="75%"');
    expect(cleaned).toContain('data-table-align="center"');
    expect(cleaned).toContain('data-table-borders="horizontal"');
    expect(cleaned).toContain('data-table-density="compact"');
    expect(cleaned).toContain('data-table-striped="true"');
    expect(cleaned).toContain('data-valign="middle"');
    expect(cleaned).toContain('data-valign="bottom"');
    expect(cleaned).not.toContain("expression(1)");
    expect(cleaned).not.toContain("floating");
    expect(cleaned).not.toContain("evil");
  });
});
