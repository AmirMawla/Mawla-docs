import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAGE_SETUP,
  parsePageSetupJson,
  resolvePageGeometry,
  sanitizePageSetup,
} from "@/domain/page-setup";

describe("DocumentPageSetup & geometry calculations", () => {
  it("sanitizes invalid or missing values back to safe defaults", () => {
    expect(sanitizePageSetup(null)).toEqual(DEFAULT_PAGE_SETUP);
    expect(
      sanitizePageSetup({
        pageSize: "tabloid",
        orientation: "diagonal",
        marginPreset: "giant",
        headerText: "  Mawlio RFC  ",
        footerText: "Confidential",
        showPageNumbers: false,
      })
    ).toEqual({
      pageSize: "letter",
      orientation: "portrait",
      marginPreset: "normal",
      headerText: "Mawlio RFC",
      footerText: "Confidential",
      showPageNumbers: false,
    });
  });

  it("parses JSON safely and handles corrupt JSON", () => {
    expect(parsePageSetupJson("{invalid")).toEqual(DEFAULT_PAGE_SETUP);
    const parsed = parsePageSetupJson(
      JSON.stringify({
        pageSize: "a4",
        orientation: "landscape",
        marginPreset: "narrow",
      })
    );
    expect(parsed.pageSize).toBe("a4");
    expect(parsed.orientation).toBe("landscape");
    expect(parsed.marginPreset).toBe("narrow");
  });

  it("swaps dimensions in landscape orientation and adjusts contentHeightPx", () => {
    const geom = resolvePageGeometry({
      ...DEFAULT_PAGE_SETUP,
      pageSize: "a4",
      orientation: "landscape",
      marginPreset: "narrow",
    });

    expect(geom.pageWidthPx).toBe(1123);
    expect(geom.pageHeightPx).toBe(794);
    expect(geom.marginXPx).toBe(48);
    expect(geom.marginYPx).toBe(48);
    expect(geom.contentHeightPx).toBe(794 - 96);
  });
});

