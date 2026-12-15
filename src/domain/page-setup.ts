export type PageSizeKey = "letter" | "a4" | "legal";
export type PageOrientation = "portrait" | "landscape";
export type PageMarginPreset = "normal" | "narrow" | "wide";

export interface DocumentPageSetup {
  pageSize: PageSizeKey;
  orientation: PageOrientation;
  marginPreset: PageMarginPreset;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
}

export const DEFAULT_PAGE_SETUP: DocumentPageSetup = {
  pageSize: "letter",
  orientation: "portrait",
  marginPreset: "normal",
  headerText: "",
  footerText: "",
  showPageNumbers: true,
};

// Base portrait dimensions at 96 DPI
export const PAGE_DIMENSIONS_PX: Record<
  PageSizeKey,
  { width: number; height: number; label: string; badge: string }
> = {
  letter: {
    width: 816,
    height: 1056,
    label: 'Letter (8.5" × 11")',
    badge: "Letter",
  },
  a4: {
    width: 794,
    height: 1123,
    label: "A4 (210 × 297 mm)",
    badge: "A4",
  },
  legal: {
    width: 816,
    height: 1344,
    label: 'Legal (8.5" × 14")',
    badge: "Legal",
  },
};

export const MARGIN_PRESETS_PX: Record<
  PageMarginPreset,
  { x: number; y: number; label: string }
> = {
  normal: { x: 96, y: 96, label: 'Normal (1.0")' },
  narrow: { x: 48, y: 48, label: 'Narrow (0.5")' },
  wide: { x: 120, y: 96, label: 'Wide (1.25")' },
};

const VALID_PAGE_SIZES = new Set<PageSizeKey>(["letter", "a4", "legal"]);
const VALID_ORIENTATIONS = new Set<PageOrientation>(["portrait", "landscape"]);
const VALID_MARGINS = new Set<PageMarginPreset>(["normal", "narrow", "wide"]);

export function sanitizePageSetup(raw: unknown): DocumentPageSetup {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PAGE_SETUP };
  }
  const obj = raw as Record<string, unknown>;

  const pageSize =
    typeof obj.pageSize === "string" &&
    VALID_PAGE_SIZES.has(obj.pageSize as PageSizeKey)
      ? (obj.pageSize as PageSizeKey)
      : DEFAULT_PAGE_SETUP.pageSize;

  const orientation =
    typeof obj.orientation === "string" &&
    VALID_ORIENTATIONS.has(obj.orientation as PageOrientation)
      ? (obj.orientation as PageOrientation)
      : DEFAULT_PAGE_SETUP.orientation;

  const marginPreset =
    typeof obj.marginPreset === "string" &&
    VALID_MARGINS.has(obj.marginPreset as PageMarginPreset)
      ? (obj.marginPreset as PageMarginPreset)
      : DEFAULT_PAGE_SETUP.marginPreset;

  const headerText =
    typeof obj.headerText === "string"
      ? obj.headerText.trim().slice(0, 120)
      : "";

  const footerText =
    typeof obj.footerText === "string"
      ? obj.footerText.trim().slice(0, 120)
      : "";

  const showPageNumbers =
    typeof obj.showPageNumbers === "boolean"
      ? obj.showPageNumbers
      : DEFAULT_PAGE_SETUP.showPageNumbers;

  return {
    pageSize,
    orientation,
    marginPreset,
    headerText,
    footerText,
    showPageNumbers,
  };
}

export function parsePageSetupJson(
  json: string | null | undefined
): DocumentPageSetup {
  if (!json) return { ...DEFAULT_PAGE_SETUP };
  try {
    return sanitizePageSetup(JSON.parse(json));
  } catch {
    return { ...DEFAULT_PAGE_SETUP };
  }
}

export interface ResolvedPageGeometry {
  pageWidthPx: number;
  pageHeightPx: number;
  marginXPx: number;
  marginYPx: number;
  contentHeightPx: number;
  setup: DocumentPageSetup;
}

export function resolvePageGeometry(
  setup?: DocumentPageSetup | null
): ResolvedPageGeometry {
  const s = setup ?? DEFAULT_PAGE_SETUP;
  const base = PAGE_DIMENSIONS_PX[s.pageSize] ?? PAGE_DIMENSIONS_PX.letter;
  const margins = MARGIN_PRESETS_PX[s.marginPreset] ?? MARGIN_PRESETS_PX.normal;

  const pageWidthPx = s.orientation === "landscape" ? base.height : base.width;
  const pageHeightPx = s.orientation === "landscape" ? base.width : base.height;
  const contentHeightPx = Math.max(300, pageHeightPx - margins.y * 2);

  return {
    pageWidthPx,
    pageHeightPx,
    marginXPx: margins.x,
    marginYPx: margins.y,
    contentHeightPx,
    setup: s,
  };
}

