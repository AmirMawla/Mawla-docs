"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { toast } from "sonner";
import { DEFAULT_PAGE_SETUP } from "@/domain/page-setup";
import {
  canComment,
  canEdit,
  canSuggest,
} from "@/domain/policies/document.policy";
import type { EditorMode } from "@/lib/tiptap/suggestion-extension";
import type { CommentDTO, UserDTO } from "@/domain/types";
import {
  useDocumentPresence,
  useRealtimeDocument,
} from "@/features/collaboration";
import {
  CommentsPanel,
  type PendingCommentAnchor,
  useComments,
} from "@/features/comments";
import { DocumentOutline } from "@/features/editor/components/document-outline";
import { EditorHeader } from "@/features/editor/components/editor-header";
import {
  EditorErrorScreen,
  EditorLoadingSkeleton,
} from "@/features/editor/components/editor-state-screens";
import { EditorStatusBar } from "@/features/editor/components/editor-status-bar";
import { EditorToolbar } from "@/features/editor/components/editor-toolbar";
import { FindReplaceBar } from "@/features/editor/components/find-replace-bar";
import { PageSetupDialog } from "@/features/editor/components/page-setup-dialog";
import { RichTextEditor } from "@/features/editor/components/rich-text-editor";
import { ViewerBanner } from "@/features/editor/components/viewer-banner";
import { useDocumentAutosave } from "@/features/editor/hooks/use-document-autosave";
import { useDocumentEditor } from "@/features/editor/hooks/use-document-editor";
import "@/features/export/print.css";
import { VersionHistorySheet } from "@/features/history";
import type { RealtimeDocControlEvent } from "@/lib/collab-events";

interface EditorScreenProps {
  documentId: string;
}

export function EditorScreen({ documentId }: EditorScreenProps) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [spellCheck, setSpellCheck] = useState(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isOutlineOpen, setIsOutlineOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [isPageSetupOpen, setIsPageSetupOpen] = useState(false);
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  const [pendingCommentAnchor, setPendingCommentAnchor] =
    useState<PendingCommentAnchor | null>(null);
  const [editorMode, setEditorMode] = useState<EditorMode>("editing");
  const [followingUserId, setFollowingUserId] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const isProgrammaticFollowScrollRef = useRef(false);

  const {
    currentUser,
    document,
    effectiveRole,
    wsCollabAvailable,
    screenState,
    errorMessage,
    contentSyncKey,
    restoreEvent,
    accessRevokedNotice,
    retryLoad,
    refreshDocumentSilently,
    handleAccessRevoked,
    handleSharesChanged,
    handleLinkAccessChanged,
    handleOwnershipTransferred,
    handleLiveRoleSync,
    handleAccessLost,
    applySavedDocument,
    applyRestoredDocument,
    applyRemoteTitle,
    applyRemoteSaved,
    refreshMetadata,
    saveTitle,
    savePageSetup,
  } = useDocumentEditor(documentId);

  const editable = canEdit(effectiveRole);
  const suggestable = canSuggest(effectiveRole);
  const commentable = canComment(effectiveRole);
  const isReady = screenState === "ready" && Boolean(document);

  useEffect(() => {
    if (!effectiveRole) return;
    if (canEdit(effectiveRole)) {
      setEditorMode((prev) => (prev === "viewing" ? "editing" : prev));
    } else if (canSuggest(effectiveRole)) {
      setEditorMode("suggesting");
    } else {
      setEditorMode("viewing");
    }
  }, [effectiveRole]);

  const handleStartInlineComment = useCallback(() => {
    if (!commentable) return;
    if (editor) {
      const { from, to } = editor.state.selection;
      if (to > from) {
        const text = editor.state.doc.textBetween(from, to, " ").trim();
        if (text) {
          setPendingCommentAnchor({
            from,
            to,
            text: text.slice(0, 280),
          });
        }
      }
    }
    setIsCommentsOpen(true);
  }, [commentable, editor]);

  const handleAnchorCreated = useCallback(
    (comment: CommentDTO, anchor: PendingCommentAnchor) => {
      setActiveCommentId(comment.id);
      if (!editor || !editable) return;
      try {
        editor
          .chain()
          .focus()
          .setTextSelection({ from: anchor.from, to: anchor.to })
          .setCommentHighlight(comment.id)
          .run();
      } catch {
        // Ignore if document range shifted concurrently
      }
    },
    [editor, editable]
  );

  const handleSelectCommentThread = useCallback(
    (commentId: string) => {
      setActiveCommentId(commentId);
      setIsCommentsOpen(true);
      if (!editor) return;
      const target = editor.view.dom.querySelector<HTMLElement>(
        `.mawlio-comment-highlight[data-comment-id="${CSS.escape(commentId)}"]`
      );
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
    [editor]
  );

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && (event.key.toLowerCase() === "f" || event.key.toLowerCase() === "h")) {
        event.preventDefault();
        setIsFindOpen(true);
      } else if (
        (event.metaKey || event.ctrlKey) &&
        event.altKey &&
        event.key.toLowerCase() === "m"
      ) {
        event.preventDefault();
        handleStartInlineComment();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [handleStartInlineComment]);

  const suggestedMentionUsers = useMemo<UserDTO[]>(() => {
    if (!document) return [];
    const seen = new Map<string, UserDTO>();
    seen.set(document.owner.id, document.owner);
    for (const share of document.shares) {
      seen.set(share.user.id, share.user);
    }
    return Array.from(seen.values());
  }, [document]);

  const {
    comments,
    counts: commentCounts,
    isLoading: isLoadingComments,
    isSubmitting: isSubmittingComment,
    error: commentsError,
    announcement: commentAnnouncement,
    retry: retryComments,
    refreshComments,
    addComment,
    toggleResolved,
  } = useComments({
    documentId,
    initialComments: document?.comments ?? [],
    isOpen: isCommentsOpen,
    enabled: isReady,
  });

  const {
    status: saveStatus,
    syncBaseline,
    syncRemoteBaseline,
    handleContentChange,
    saveNow,
    retrySave,
    flushPending,
  } = useDocumentAutosave({
    documentId,
    canEdit: editable,
    onSaved: applySavedDocument,
    onForbidden: handleAccessRevoked,
  });

  const handleControlEvent = useCallback(
    (event: RealtimeDocControlEvent) => {
      if (event.type === "title-updated") {
        if (event.actorId !== currentUser?.id) {
          applyRemoteTitle(event.title, event.updatedAt);
        }
        return;
      }
      if (event.type === "doc-saved") {
        if (event.actorId !== currentUser?.id) {
          applyRemoteSaved(event.updatedAt);
          if (editor) {
            syncRemoteBaseline(editor.getHTML());
          }
        }
        return;
      }
      if (event.type === "version-restored") {
        if (event.actorId !== currentUser?.id) {
          applyRemoteTitle(event.title, event.updatedAt);
          if (event.content === "") {
            void refreshDocumentSilently();
          }
          toast.info("Document restored to a previous version.");
        }
        return;
      }
      if (event.type === "comments-updated") {
        if (event.actorId !== currentUser?.id) {
          void refreshComments();
        }
        return;
      }
      if (event.type === "shares-updated") {
        if (event.actorId !== currentUser?.id) {
          void refreshMetadata();
        }
        return;
      }
      if (event.type === "role-changed") {
        handleLiveRoleSync(event.role);
        return;
      }
      if (event.type === "access-revoked") {
        handleAccessLost(403, event.reason);
        return;
      }
      if (event.type === "read-only") {
        toast.error(event.reason);
      }
    },
    [
      applyRemoteSaved,
      applyRemoteTitle,
      currentUser?.id,
      editor,
      handleAccessLost,
      handleLiveRoleSync,
      refreshComments,
      refreshDocumentSilently,
      refreshMetadata,
      syncRemoteBaseline,
    ]
  );

  const {
    ydoc,
    provider,
    wsStatus,
    syncMode,
    isSynced,
    roomSeedState,
    hasYjsContent,
    collaborators: liveCollaborators,
    markTyping,
    updateViewportRatio,
  } = useRealtimeDocument({
    documentId,
    currentUser,
    enabled: isReady,
    wsAvailable: wsCollabAvailable,
    onControlEvent: handleControlEvent,
  });

  const { collaborators: pollingCollaborators } = useDocumentPresence({
    documentId,
    activeUserId: currentUser?.id ?? null,
    enabled: isReady && syncMode === "none" && wsStatus === "disconnected",
    onRoleChanged: handleLiveRoleSync,
    onAccessLost: handleAccessLost,
  });

  const collaborators =
    syncMode !== "none" ? liveCollaborators : pollingCollaborators;

  // Broadcast viewport scroll ratio and smoothly track followed collaborator
  useEffect(() => {
    const el = mainRef.current;
    if (!el || !isReady) return;
    let rafId: number | null = null;
    const onScroll = () => {
      if (isProgrammaticFollowScrollRef.current) return;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
        updateViewportRatio(el.scrollTop / maxScroll);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isReady, updateViewportRatio]);

  useEffect(() => {
    if (!followingUserId) return;
    const target = collaborators.find((c) => c.id === followingUserId);
    if (!target) {
      setFollowingUserId(null);
      return;
    }
    const ratio =
      "viewportTopRatio" in target ? target.viewportTopRatio : null;
    const el = mainRef.current;
    if (el && typeof ratio === "number") {
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      isProgrammaticFollowScrollRef.current = true;
      el.scrollTo({ top: maxScroll * ratio, behavior: "smooth" });
      setTimeout(() => {
        isProgrammaticFollowScrollRef.current = false;
      }, 280);
    }
  }, [collaborators, followingUserId]);

  const getCurrentHtml = useCallback(() => {
    return editor?.getHTML() ?? document?.content ?? "";
  }, [document?.content, editor]);

  useEffect(() => {
    if (document?.title) {
      window.document.title = `${document.title} — Mawlio`;
    }
  }, [document?.title]);

  if (screenState === "loading") {
    return <EditorLoadingSkeleton />;
  }

  if (
    screenState === "not-found" ||
    screenState === "forbidden" ||
    screenState === "error" ||
    !document ||
    !effectiveRole
  ) {
    return (
      <EditorErrorScreen
        variant={
          screenState === "not-found" || screenState === "forbidden"
            ? screenState
            : "error"
        }
        message={errorMessage}
        onRetry={retryLoad}
      />
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--doc-canvas)] print:h-auto print:overflow-visible">
      <EditorHeader
        editor={editor}
        documentId={document.id}
        title={document.title}
        owner={document.owner}
        shares={document.shares}
        linkAccess={document.linkAccess}
        linkRole={document.linkRole}
        role={effectiveRole}
        canEdit={editable}
        editorMode={editorMode}
        onEditorModeChange={setEditorMode}
        saveStatus={saveStatus}
        currentUserId={currentUser?.id ?? null}
        collaborators={collaborators}
        followingUserId={followingUserId}
        onFollowUser={setFollowingUserId}
        openCommentsCount={commentCounts.open}
        isCommentsOpen={isCommentsOpen}
        onToggleComments={() => setIsCommentsOpen((prev) => !prev)}
        isOutlineOpen={isOutlineOpen}
        onToggleOutline={() => setIsOutlineOpen((prev) => !prev)}
        onOpenFind={() => setIsFindOpen(true)}
        onOpenPageSetup={() => setIsPageSetupOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        getHtml={getCurrentHtml}
        onSharesChanged={handleSharesChanged}
        onLinkAccessChanged={handleLinkAccessChanged}
        onOwnershipTransferred={handleOwnershipTransferred}
        onSaveTitle={saveTitle}
        onManualSave={saveNow}
        onRetrySave={retrySave}
      />

      {!editable && <ViewerBanner revoked={accessRevokedNotice} role={effectiveRole} />}

      <EditorToolbar
        editor={editor}
        documentId={document.id}
        canEdit={editable}
        spellCheck={spellCheck}
        onToggleSpellCheck={() => setSpellCheck((prev) => !prev)}
        onAddInlineComment={handleStartInlineComment}
      />

      <FindReplaceBar
        editor={editor}
        open={isFindOpen}
        canEdit={editable}
        onClose={() => setIsFindOpen(false)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden print:block print:overflow-visible">
        <DocumentOutline
          editor={editor}
          open={isOutlineOpen}
          scrollContainerRef={mainRef}
          onClose={() => setIsOutlineOpen(false)}
        />

        <main
          ref={mainRef}
          className="print-main-area min-w-0 flex-1 overflow-x-auto overflow-y-auto px-3 py-5 sm:px-8 sm:py-10"
        >
          <RichTextEditor
            documentId={document.id}
            title={document.title}
            initialContent={document.content}
            contentSyncKey={contentSyncKey}
            restoreEvent={restoreEvent}
            canEdit={
              editable || (suggestable && editorMode === "suggesting")
            }
            editorMode={editorMode}
            spellCheck={spellCheck}
            pageSetup={document.pageSetup ?? DEFAULT_PAGE_SETUP}
            currentUser={currentUser}
            comments={comments}
            activeCommentId={activeCommentId}
            onCommentHighlightClick={handleSelectCommentThread}
            onAddInlineComment={handleStartInlineComment}
            ydoc={ydoc}
            provider={provider}
            wsStatus={wsStatus}
            isSynced={isSynced}
            roomSeedState={roomSeedState}
            hasYjsContent={hasYjsContent}
            onLocalActivity={markTyping}
            onContentChange={handleContentChange}
            onRemoteContentChange={syncRemoteBaseline}
            onContentSynced={syncBaseline}
            onManualSave={() => void saveNow()}
            onPageCountChange={setPageCount}
            onEditorReady={setEditor}
          />
        </main>

        <CommentsPanel
          open={isCommentsOpen}
          onOpenChange={setIsCommentsOpen}
          effectiveRole={effectiveRole}
          currentUser={currentUser}
          comments={comments}
          counts={commentCounts}
          isLoading={isLoadingComments}
          isSubmitting={isSubmittingComment}
          error={commentsError}
          announcement={commentAnnouncement}
          activeCommentId={activeCommentId}
          pendingAnchor={pendingCommentAnchor}
          suggestedUsers={suggestedMentionUsers}
          onSelectComment={handleSelectCommentThread}
          onClearPendingAnchor={() => setPendingCommentAnchor(null)}
          onRetry={retryComments}
          onAddComment={addComment}
          onAnchorCreated={handleAnchorCreated}
          onToggleResolved={toggleResolved}
        />
      </div>

      <EditorStatusBar
        editor={editor}
        updatedAt={document.updatedAt}
        ownerName={document.owner.name}
        wsStatus={wsStatus}
        pageCount={pageCount}
        pageSetup={document.pageSetup ?? DEFAULT_PAGE_SETUP}
        onOpenPageSetup={() => setIsPageSetupOpen(true)}
      />

      <PageSetupDialog
        open={isPageSetupOpen}
        onOpenChange={setIsPageSetupOpen}
        value={document.pageSetup ?? DEFAULT_PAGE_SETUP}
        canEdit={editable}
        onSave={savePageSetup}
      />

      <VersionHistorySheet
        documentId={document.id}
        effectiveRole={effectiveRole}
        open={isHistoryOpen}
        onOpenChange={setIsHistoryOpen}
        onFlushPending={flushPending}
        onRestored={applyRestoredDocument}
      />
    </div>
  );
}
