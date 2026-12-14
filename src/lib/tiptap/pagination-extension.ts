import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

// US Letter at 96 DPI: 8.5" x 11" = 816px x 1056px with 1" (96px) top/bottom margins
export const LETTER_PAGE_WIDTH_PX = 816;
export const LETTER_PAGE_HEIGHT_PX = 1056;
export const LETTER_MARGIN_Y_PX = 96;
export const LETTER_CONTENT_HEIGHT_PX =
  LETTER_PAGE_HEIGHT_PX - LETTER_MARGIN_Y_PX * 2; // 864px
export const PAGE_VISUAL_GAP_PX = 28;

export const paginationPluginKey = new PluginKey<DecorationSet>(
  "mawlioPagination"
);

export interface MeasuredBlock {
  pos: number;
  height: number;
  marginTop: number;
  marginBottom: number;
  inList?: boolean;
}

export interface PageBreakSpec {
  pos: number;
  pageNumber: number;
  remainingOnPagePx: number;
  inList: boolean;
}

export interface PaginationPlan {
  breaks: PageBreakSpec[];
  pageCount: number;
  lastPageUsedPx: number;
  trailingPadPx: number;
}

export function computePaginationPlan(
  blocks: MeasuredBlock[],
  contentHeightPx = LETTER_CONTENT_HEIGHT_PX
): PaginationPlan {
  const breaks: PageBreakSpec[] = [];
  let pageNumber = 1;
  let usedHeight = 0;
  let prevMarginBottom = 0;

  for (const block of blocks) {
    const collapsedGap = usedHeight === 0 ? 0 : Math.max(prevMarginBottom, block.marginTop);
    const totalStep = collapsedGap + block.height;

    if (usedHeight > 0 && usedHeight + totalStep > contentHeightPx) {
      const remainingOnPagePx = Math.max(0, contentHeightPx - usedHeight);
      breaks.push({
        pos: block.pos,
        pageNumber,
        remainingOnPagePx,
        inList: Boolean(block.inList),
      });
      pageNumber += 1;
      usedHeight = Math.min(block.height, contentHeightPx * 4);
      prevMarginBottom = block.marginBottom;
    } else {
      usedHeight += totalStep;
      prevMarginBottom = block.marginBottom;
    }

    // Account for an oversized single block spanning multiple pages
    while (usedHeight > contentHeightPx) {
      usedHeight -= contentHeightPx;
      pageNumber += 1;
    }
  }

  const pageCount = Math.max(1, pageNumber);
  const lastPageUsedPx = Math.min(contentHeightPx, Math.max(0, usedHeight));
  const trailingPadPx = Math.max(0, contentHeightPx - lastPageUsedPx);

  return {
    breaks,
    pageCount,
    lastPageUsedPx,
    trailingPadPx,
  };
}

function measureEditorBlocks(view: EditorView): MeasuredBlock[] {
  const blocks: MeasuredBlock[] = [];
  const doc = view.state.doc;

  doc.forEach((node, offset) => {
    const isList =
      node.type.name === "bulletList" || node.type.name === "orderedList";
    const domNode = view.nodeDOM(offset);
    if (!(domNode instanceof HTMLElement)) return;

    const computed = window.getComputedStyle(domNode);
    const height = domNode.getBoundingClientRect().height;
    const marginTop = Number.parseFloat(computed.marginTop) || 0;
    const marginBottom = Number.parseFloat(computed.marginBottom) || 0;

    // Split long lists across pages by measuring individual <li> items when needed
    if (isList && node.childCount > 1 && height > LETTER_CONTENT_HEIGHT_PX * 0.45) {
      let itemIndex = 0;
      node.forEach((liNode, liOffset) => {
        const liPos = offset + 1 + liOffset;
        const liDom = view.nodeDOM(liPos);
        if (!(liDom instanceof HTMLElement)) return;
        const liStyle = window.getComputedStyle(liDom);
        const liHeight = liDom.getBoundingClientRect().height;
        const isFirst = itemIndex === 0;
        const isLast = itemIndex === node.childCount - 1;
        blocks.push({
          pos: isFirst ? offset : liPos,
          height: liHeight,
          marginTop: isFirst ? marginTop : Number.parseFloat(liStyle.marginTop) || 0,
          marginBottom: isLast
            ? marginBottom
            : Number.parseFloat(liStyle.marginBottom) || 0,
          inList: !isFirst,
        });
        itemIndex += 1;
      });
      return;
    }

    blocks.push({
      pos: offset,
      height,
      marginTop,
      marginBottom,
      inList: false,
    });
  });

  return blocks;
}

function createPageBreakElement(breakSpec: PageBreakSpec): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = breakSpec.inList
    ? "mawlio-page-break-gap mawlio-page-break-gap--in-list"
    : "mawlio-page-break-gap";
  wrapper.setAttribute("contenteditable", "false");
  wrapper.setAttribute("aria-hidden", "true");

  // 1. Current page bottom fill + 1" margin with subtle page footer
  const pageBottom = document.createElement("div");
  pageBottom.className = "mawlio-page-break-bottom";
  pageBottom.style.height = `${Math.round(breakSpec.remainingOnPagePx + LETTER_MARGIN_Y_PX)}px`;

  const footer = document.createElement("span");
  footer.className = "mawlio-page-number";
  footer.textContent = `Page ${breakSpec.pageNumber}`;
  pageBottom.appendChild(footer);

  // 2. Canvas separator gap between discrete paper sheets
  const canvasStrip = document.createElement("div");
  canvasStrip.className = "mawlio-page-canvas-gap";
  canvasStrip.style.height = `${PAGE_VISUAL_GAP_PX}px`;

  // 3. Next page 1" top margin
  const nextTop = document.createElement("div");
  nextTop.className = "mawlio-page-break-top";
  nextTop.style.height = `${LETTER_MARGIN_Y_PX}px`;

  wrapper.appendChild(pageBottom);
  wrapper.appendChild(canvasStrip);
  wrapper.appendChild(nextTop);
  return wrapper;
}

function createFinalPageSpacerElement(
  trailingPadPx: number,
  pageCount: number
): HTMLElement {
  const spacer = document.createElement("div");
  spacer.className = "mawlio-page-end-spacer";
  spacer.setAttribute("contenteditable", "false");
  spacer.setAttribute("aria-hidden", "true");
  spacer.style.height = `${Math.round(trailingPadPx + LETTER_MARGIN_Y_PX)}px`;

  const footer = document.createElement("span");
  footer.className = "mawlio-page-number";
  footer.textContent =
    pageCount > 1 ? `Page ${pageCount} of ${pageCount}` : "Page 1";
  spacer.appendChild(footer);

  return spacer;
}

function buildPaginationSignature(plan: PaginationPlan, endPos: number): string {
  const parts = plan.breaks.map(
    (b) => `${b.pos}:${Math.round(b.remainingOnPagePx)}:${b.inList ? 1 : 0}`
  );
  return `${parts.join("|")}#end:${endPos}:${Math.round(plan.trailingPadPx)}:${plan.pageCount}`;
}

export interface PaginationOptions {
  enabled: boolean;
  onPageCountChange?: (pageCount: number) => void;
}

export const PaginationExtension = Extension.create<
  PaginationOptions,
  { pageCount: number }
>({
  name: "pagination",

  addOptions() {
    return {
      enabled: true,
      onPageCountChange: undefined,
    };
  },

  addStorage() {
    return {
      pageCount: 1,
    };
  },

  addProseMirrorPlugins() {
    if (!this.options.enabled) {
      return [];
    }

    const extensionStorage = this.storage;
    const onPageCountChange = this.options.onPageCountChange;

    return [
      new Plugin<DecorationSet>({
        key: paginationPluginKey,
        state: {
          init() {
            return DecorationSet.empty;
          },
          apply(tr, oldSet) {
            const nextMeta = tr.getMeta(paginationPluginKey) as
              | { decorations?: DecorationSet }
              | undefined;
            if (nextMeta?.decorations) {
              return nextMeta.decorations;
            }
            return oldSet.map(tr.mapping, tr.doc);
          },
        },
        props: {
          decorations(state) {
            return paginationPluginKey.getState(state) ?? DecorationSet.empty;
          },
        },
        view(editorView) {
          let rafId: number | null = null;
          let destroyed = false;
          let lastSignature = "";

          const recalculate = () => {
            if (destroyed || editorView.isDestroyed) return;
            const blocks = measureEditorBlocks(editorView);
            const plan = computePaginationPlan(blocks);
            const endPos = editorView.state.doc.content.size;
            const signature = buildPaginationSignature(plan, endPos);

            if (signature === lastSignature) {
              return;
            }
            lastSignature = signature;

            if (extensionStorage.pageCount !== plan.pageCount) {
              extensionStorage.pageCount = plan.pageCount;
              onPageCountChange?.(plan.pageCount);
            }

            const decorations: Decoration[] = plan.breaks.map((breakSpec) =>
              Decoration.widget(
                breakSpec.pos,
                () => createPageBreakElement(breakSpec),
                {
                  side: -1,
                  ignoreSelection: true,
                  key: `page-break-${breakSpec.pageNumber}-${breakSpec.pos}`,
                }
              )
            );

            decorations.push(
              Decoration.widget(
                endPos,
                () =>
                  createFinalPageSpacerElement(
                    plan.trailingPadPx,
                    plan.pageCount
                  ),
                {
                  side: 1,
                  ignoreSelection: true,
                  key: `page-end-${plan.pageCount}-${Math.round(plan.trailingPadPx)}`,
                }
              )
            );

            const tr = editorView.state.tr
              .setMeta(paginationPluginKey, {
                decorations: DecorationSet.create(
                  editorView.state.doc,
                  decorations
                ),
              })
              .setMeta("addToHistory", false);

            editorView.dispatch(tr);
          };

          const scheduleRecalculate = () => {
            if (destroyed) return;
            if (rafId !== null) {
              cancelAnimationFrame(rafId);
            }
            rafId = requestAnimationFrame(() => {
              rafId = null;
              recalculate();
            });
          };

          const handleImageLoad = (event: Event) => {
            if (event.target instanceof HTMLImageElement) {
              scheduleRecalculate();
            }
          };

          const resizeObserver =
            typeof ResizeObserver !== "undefined"
              ? new ResizeObserver(() => {
                  scheduleRecalculate();
                })
              : null;

          resizeObserver?.observe(editorView.dom);
          editorView.dom.addEventListener("load", handleImageLoad, true);
          scheduleRecalculate();

          return {
            update(updatedView, prevState) {
              const docChanged = !updatedView.state.doc.eq(prevState.doc);
              if (docChanged) {
                scheduleRecalculate();
              }
            },
            destroy() {
              destroyed = true;
              if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
              }
              resizeObserver?.disconnect();
              editorView.dom.removeEventListener("load", handleImageLoad, true);
            },
          };
        },
      }),
    ];
  },
});
