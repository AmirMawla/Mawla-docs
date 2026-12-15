"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { isChangeOrigin } from "@tiptap/extension-collaboration";
import {
  type Editor,
  EditorContent,
  ReactNodeViewRenderer,
  useEditor,
} from "@tiptap/react";
import {
  DEFAULT_PAGE_SETUP,
  type DocumentPageSetup,
  resolvePageGeometry,
} from "@/domain/page-setup";
import type * as Y from "yjs";
import type { CommentDTO, UserDTO } from "@/domain/types";
import type {
  CollabConnectionStatus,
  CollabProviderLike,
} from "@/features/collaboration";
import {
  CalloutNodeView,
} from "@/features/editor/components/nodes/callout-node";
import { CodeBlockNode } from "@/features/editor/components/nodes/code-block-node";
import { MathNodeView } from "@/features/editor/components/nodes/math-node";
import { ToggleNodeView } from "@/features/editor/components/nodes/toggle-node";
import { ResizableImageNode } from "@/features/editor/components/resizable-image-node";
import { SelectionAiBar } from "@/features/editor/components/selection-ai-bar";
import { SlashCommandMenu } from "@/features/editor/components/slash-command-menu";
import { TableToolbar } from "@/features/editor/components/table-toolbar";
import { CalloutNode } from "@/lib/tiptap/callout-extension";
import {
  ConfiguredCodeBlockLowlight,
  createEditorExtensions,
  ResizableImageExtension,
} from "@/lib/tiptap/extensions";
import { MathBlock, MathInline } from "@/lib/tiptap/math-extension";
import type { EditorMode } from "@/lib/tiptap/suggestion-extension";
import { ToggleBlock } from "@/lib/tiptap/toggle-extension";
import "@/styles/editor.css";

interface RichTextEditorProps {
  documentId: string;
  title: string;
  initialContent: string;
  contentSyncKey: number;
  restoreEvent: { key: number; content: string } | null;
  canEdit: boolean;
  editorMode?: EditorMode;
  spellCheck?: boolean;
  pageSetup?: DocumentPageSetup;
  currentUser: UserDTO | null;
  comments?: CommentDTO[];
  activeCommentId?: string | null;
  onCommentHighlightClick?: (commentId: string) => void;
  onAddInlineComment?: () => void;
  ydoc: Y.Doc | null;
  provider: CollabProviderLike | null;
  wsStatus: CollabConnectionStatus;
  isSynced: boolean;
  roomSeedState: { seeded: boolean; canSeed: boolean } | null;
  hasYjsContent: boolean;
  onLocalActivity?: () => void;
  onContentChange: (html: string) => void;
  onRemoteContentChange?: (html: string) => void;
  onContentSynced: (html: string) => void;
  onManualSave: () => void;
  onPageCountChange?: (pageCount: number) => void;
  onEditorReady: (editor: Editor | null) => void;
}

export function RichTextEditor(props: RichTextEditorProps) {
  const {
    documentId,
    title,
    canEdit,
    currentUser,
    ydoc,
    provider,
    wsStatus,
    roomSeedState,
    hasYjsContent,
  } = props;

  const [wsFallbackSolo, setWsFallbackSolo] = useState(false);
  const wsStatusRef = useRef(wsStatus);
  const providerRef = useRef(provider);
  const hasYjsContentRef = useRef(hasYjsContent);
  wsStatusRef.current = wsStatus;
  providerRef.current = provider;
  hasYjsContentRef.current = hasYjsContent;

  // Stay in collaborative Yjs mode whenever an active provider (WebSocket or HTTP) is mounted;
  // fall back to solo mode only if no collab provider could be established.
  useEffect(() => {
    setWsFallbackSolo(false);
    if (provider && (wsStatus === "connected" || wsStatus === "connecting" || hasYjsContent)) {
      return;
    }
    const timer = setTimeout(() => {
      if (!providerRef.current && wsStatusRef.current !== "connected" && !hasYjsContentRef.current) {
        setWsFallbackSolo(true);
      }
    }, 3500);
    return () => clearTimeout(timer);
  }, [documentId, provider, wsStatus, hasYjsContent]);

  // If a peer opens before the seed holder finishes uploading initialContent into Yjs,
  // render the read-only baseline HTML cleanly until the seed update arrives.
  const waitingViewerSeed =
    wsStatus === "connected" &&
    !hasYjsContent &&
    roomSeedState !== null &&
    !roomSeedState.seeded &&
    (!canEdit || !roomSeedState.canSeed);

  const canUseCollab = Boolean(
    ydoc && provider && currentUser && !wsFallbackSolo && !waitingViewerSeed
  );

  const pageGeometry = useMemo(
    () => resolvePageGeometry(props.pageSetup ?? DEFAULT_PAGE_SETUP),
    [props.pageSetup]
  );

  if (!canUseCollab && !wsFallbackSolo && !waitingViewerSeed) {
    return (
      <div
        style={{
          maxWidth: `${pageGeometry.pageWidthPx}px`,
          minHeight: `${pageGeometry.pageHeightPx}px`,
        }}
        className="print-document-container mawlio-page-sheet mx-auto w-full rounded-lg border border-[var(--doc-paper-border)] bg-[var(--doc-paper)] shadow-[var(--doc-paper-shadow)]"
      >
        <div className="space-y-4 py-2">
          <div className="h-8 w-2/3 animate-pulse rounded-md bg-muted/80" />
          <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted/70" />
          <div className="h-4 w-3/4 animate-pulse rounded bg-muted/70" />
        </div>
      </div>
    );
  }

  return (
    <div
      style={
        {
          maxWidth: `${pageGeometry.pageWidthPx}px`,
          minHeight: `${pageGeometry.pageHeightPx}px`,
          "--page-pad-x": `${pageGeometry.marginXPx}px`,
          "--page-pad-y": `${pageGeometry.marginYPx}px`,
        } as React.CSSProperties
      }
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          if (canEdit) {
            props.onManualSave();
          }
        }
      }}
      className="print-document-container mawlio-page-sheet mx-auto w-full rounded-lg border border-[var(--doc-paper-border)] bg-[var(--doc-paper)] shadow-[var(--doc-paper-shadow)] transition-colors duration-150"
    >
      <h1 className="print-document-title hidden">{title}</h1>
      <RichTextEditorInner
        key={
          canUseCollab
            ? `${documentId}:collab:${ydoc?.guid ?? "active"}`
            : `${documentId}:solo`
        }
        {...props}
        canEdit={waitingViewerSeed ? false : canEdit}
        useCollab={canUseCollab}
      />
    </div>
  );
}

interface RichTextEditorInnerProps extends RichTextEditorProps {
  useCollab: boolean;
}

function RichTextEditorInner({
  documentId,
  initialContent,
  contentSyncKey,
  restoreEvent,
  canEdit,
  editorMode = "editing",
  spellCheck = true,
  pageSetup = DEFAULT_PAGE_SETUP,
  currentUser,
  comments = [],
  activeCommentId = null,
  onCommentHighlightClick,
  onAddInlineComment,
  ydoc,
  provider,
  isSynced,
  roomSeedState,
  onLocalActivity,
  onContentChange,
  onRemoteContentChange,
  onContentSynced,
  onManualSave,
  onPageCountChange,
  onEditorReady,
  useCollab,
}: RichTextEditorInnerProps) {
  const canEditRef = useRef(canEdit);
  const onLocalActivityRef = useRef(onLocalActivity);
  const onContentChangeRef = useRef(onContentChange);
  const onRemoteContentChangeRef = useRef(onRemoteContentChange);
  const onContentSyncedRef = useRef(onContentSynced);
  const onManualSaveRef = useRef(onManualSave);
  const onPageCountChangeRef = useRef(onPageCountChange);
  const onCommentHighlightClickRef = useRef(onCommentHighlightClick);

  canEditRef.current = canEdit;
  onLocalActivityRef.current = onLocalActivity;
  onContentChangeRef.current = onContentChange;
  onRemoteContentChangeRef.current = onRemoteContentChange;
  onContentSyncedRef.current = onContentSynced;
  onManualSaveRef.current = onManualSave;
  onPageCountChangeRef.current = onPageCountChange;
  onCommentHighlightClickRef.current = onCommentHighlightClick;

  const isProgrammaticSyncRef = useRef(false);
  const lastAppliedKeyRef = useRef<string>("");
  const lastAppliedRestoreKeyRef = useRef<number>(0);
  const seededThisInstanceRef = useRef(false);

  const extensions = useMemo(() => {
    const interactiveImage = ResizableImageExtension.extend({
      addNodeView() {
        return ReactNodeViewRenderer(ResizableImageNode);
      },
    }).configure({
      HTMLAttributes: {
        class: "mawlio-doc-image",
      },
    });

    const interactiveCodeBlock = ConfiguredCodeBlockLowlight.extend({
      addNodeView() {
        return ReactNodeViewRenderer(CodeBlockNode);
      },
    });

    const interactiveCallout = CalloutNode.extend({
      addNodeView() {
        return ReactNodeViewRenderer(CalloutNodeView);
      },
    });

    const interactiveToggle = ToggleBlock.extend({
      addNodeView() {
        return ReactNodeViewRenderer(ToggleNodeView);
      },
    });

    const interactiveMathBlock = MathBlock.extend({
      addNodeView() {
        return ReactNodeViewRenderer(MathNodeView);
      },
    });

    const interactiveMathInline = MathInline.extend({
      addNodeView() {
        return ReactNodeViewRenderer(MathNodeView);
      },
    });

    const nodeViewOverrides = {
      imageExtension: interactiveImage,
      codeBlockExtension: interactiveCodeBlock,
      calloutExtension: interactiveCallout,
      toggleExtension: interactiveToggle,
      mathBlockExtension: interactiveMathBlock,
      mathInlineExtension: interactiveMathInline,
      onPageCountChange: (count: number) => onPageCountChangeRef.current?.(count),
    };

    if (useCollab && ydoc && provider && currentUser) {
      return createEditorExtensions({
        ...nodeViewOverrides,
        collaboration: {
          doc: ydoc,
          provider,
          user: {
            id: currentUser.id,
            name: currentUser.name,
            color: currentUser.avatarColor || "#0f766e",
            image: currentUser.image ?? null,
          },
        },
      });
    }

    return createEditorExtensions(nodeViewOverrides);
    // Intentionally initialize extensions once per mounted editor instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useCollab, documentId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    ...(useCollab ? {} : { content: initialContent }),
    editable: canEdit,
    editorProps: {
      attributes: {
        class: "mawlio-editor min-h-[960px]",
        "aria-label": "Document content editor",
        spellcheck: spellCheck ? "true" : "false",
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          if (canEditRef.current) {
            onManualSaveRef.current();
          }
          return true;
        }
        return false;
      },
    },
    onCreate: ({ editor: created }) => {
      if (!useCollab) {
        lastAppliedKeyRef.current = `${documentId}:${contentSyncKey}`;
        onContentSyncedRef.current(created.getHTML());
      }
    },
    onUpdate: ({ editor: updated, transaction }) => {
      if (isProgrammaticSyncRef.current) return;

      const html = updated.getHTML();
      if (useCollab && isChangeOrigin(transaction)) {
        onRemoteContentChangeRef.current?.(html);
        return;
      }

      onLocalActivityRef.current?.();
      onContentChangeRef.current(html);
    },
  });

  useEffect(() => {
    onEditorReady(editor);
    return () => onEditorReady(null);
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (!editor) return;
    const shouldBeEditable = editorMode !== "viewing" && canEdit;
    if (editor.isEditable !== shouldBeEditable) {
      editor.setEditable(shouldBeEditable);
    }
    editor.commands.setEditorMode(editorMode);
  }, [editor, canEdit, editorMode]);

  useEffect(() => {
    if (!editor || !currentUser) return;
    editor.commands.setSuggestingUser({
      id: currentUser.id,
      name: currentUser.name,
    });
  }, [editor, currentUser]);

  useEffect(() => {
    if (!editor) return;
    editor.view.dom.setAttribute("spellcheck", spellCheck ? "true" : "false");
  }, [editor, spellCheck]);

  useEffect(() => {
    if (!editor) return;
    editor.commands.setPaginationPageSetup(pageSetup);
  }, [editor, pageSetup]);

  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const highlightEl = target?.closest<HTMLElement>(
        ".mawlio-comment-highlight[data-comment-id]"
      );
      const commentId = highlightEl?.getAttribute("data-comment-id");
      if (commentId) {
        onCommentHighlightClickRef.current?.(commentId);
      }
    };
    dom.addEventListener("click", handleClick);
    return () => dom.removeEventListener("click", handleClick);
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const statusMap = new Map<string, boolean>();
    for (const c of comments) {
      if (!c.parentId) {
        statusMap.set(c.id, c.resolved);
      }
    }

    const syncHighlightStates = () => {
      const nodes = editor.view.dom.querySelectorAll<HTMLElement>(
        ".mawlio-comment-highlight[data-comment-id]"
      );
      for (const el of nodes) {
        const id = el.getAttribute("data-comment-id");
        if (!id) continue;
        if (activeCommentId && id === activeCommentId) {
          el.setAttribute("data-comment-state", "active");
        } else if (statusMap.get(id) === true) {
          el.setAttribute("data-comment-state", "resolved");
        } else {
          el.setAttribute("data-comment-state", "open");
        }
      }
    };

    syncHighlightStates();
    editor.on("transaction", syncHighlightStates);
    return () => {
      editor.off("transaction", syncHighlightStates);
    };
  }, [editor, comments, activeCommentId]);

  // Keep caret user info up-to-date when name or profile photo changes
  useEffect(() => {
    if (!editor || !useCollab || !currentUser) return;
    try {
      editor.commands.updateUser({
        id: currentUser.id,
        name: currentUser.name,
        color: currentUser.avatarColor || "#0f766e",
        image: currentUser.image ?? null,
      });
    } catch {
      // Ignore if collaborationCaret command unavailable
    }
  }, [editor, useCollab, currentUser]);

  // Authoritative single-writer seeding into Yjs after SyncStep2 completes
  useEffect(() => {
    if (!editor || !useCollab || !ydoc) return;
    if (!isSynced || seededThisInstanceRef.current) return;

    const meta = ydoc.getMap<unknown>("mawlio_meta");
    const fragment = ydoc.getXmlFragment("default");
    const alreadySeeded =
      meta.get("seeded") === true || fragment.length > 0;

    if (alreadySeeded) {
      seededThisInstanceRef.current = true;
      onContentSyncedRef.current(editor.getHTML());
      return;
    }

    if (roomSeedState?.canSeed) {
      seededThisInstanceRef.current = true;
      ydoc.transact(() => {
        meta.set("seeded", true);
        isProgrammaticSyncRef.current = true;
        editor.commands.setContent(initialContent, { emitUpdate: false });
        isProgrammaticSyncRef.current = false;
      }, "mawlio-seed");
      onContentSyncedRef.current(editor.getHTML());
    }
  }, [editor, useCollab, ydoc, isSynced, roomSeedState, initialContent]);

  // Live Version Restore handler (updates Yjs fragment once across all peers)
  useEffect(() => {
    if (!editor || !restoreEvent) return;
    if (lastAppliedRestoreKeyRef.current === restoreEvent.key) return;
    lastAppliedRestoreKeyRef.current = restoreEvent.key;

    isProgrammaticSyncRef.current = true;
    if (useCollab && ydoc) {
      ydoc.transact(() => {
        editor.commands.setContent(restoreEvent.content, { emitUpdate: false });
      }, "mawlio-restore");
    } else {
      editor.commands.setContent(restoreEvent.content, { emitUpdate: false });
    }
    isProgrammaticSyncRef.current = false;
    onContentSyncedRef.current(editor.getHTML());
  }, [editor, restoreEvent, useCollab, ydoc]);

  // Solo mode content sync fallback
  useEffect(() => {
    if (!editor || useCollab) return;
    const syncToken = `${documentId}:${contentSyncKey}`;
    if (lastAppliedKeyRef.current === syncToken) return;

    lastAppliedKeyRef.current = syncToken;
    isProgrammaticSyncRef.current = true;
    editor.commands.setContent(initialContent, { emitUpdate: false });
    isProgrammaticSyncRef.current = false;
    onContentSyncedRef.current(editor.getHTML());
  }, [editor, useCollab, documentId, contentSyncKey, initialContent]);

  return (
    <>
      <TableToolbar editor={editor} canEdit={canEdit} />
      <SlashCommandMenu editor={editor} canEdit={canEdit} />
      <SelectionAiBar
        editor={editor}
        canEdit={canEdit}
        onAddInlineComment={onAddInlineComment}
      />
      <EditorContent editor={editor} />
    </>
  );
}
