"use client";

import { useCallback, useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { toast } from "sonner";
import { canEdit } from "@/domain/policies/document.policy";
import {
  useDocumentPresence,
  useRealtimeDocument,
} from "@/features/collaboration";
import { CommentsPanel, useComments } from "@/features/comments";
import { EditorHeader } from "@/features/editor/components/editor-header";
import {
  EditorErrorScreen,
  EditorLoadingSkeleton,
} from "@/features/editor/components/editor-state-screens";
import { EditorStatusBar } from "@/features/editor/components/editor-status-bar";
import { EditorToolbar } from "@/features/editor/components/editor-toolbar";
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
    handleLiveRoleSync,
    handleAccessLost,
    applySavedDocument,
    applyRestoredDocument,
    applyRemoteTitle,
    applyRemoteSaved,
    refreshMetadata,
    saveTitle,
  } = useDocumentEditor(documentId);

  const editable = canEdit(effectiveRole);
  const isReady = screenState === "ready" && Boolean(document);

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
    <div className="flex min-h-screen flex-col bg-[var(--doc-canvas)]">
      <EditorHeader
        documentId={document.id}
        title={document.title}
        owner={document.owner}
        shares={document.shares}
        role={effectiveRole}
        canEdit={editable}
        saveStatus={saveStatus}
        currentUserId={currentUser?.id ?? null}
        collaborators={collaborators}
        openCommentsCount={commentCounts.open}
        isCommentsOpen={isCommentsOpen}
        onToggleComments={() => setIsCommentsOpen((prev) => !prev)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        getHtml={getCurrentHtml}
        onSharesChanged={handleSharesChanged}
        onSaveTitle={saveTitle}
        onManualSave={saveNow}
        onRetrySave={retrySave}
      />

      {!editable && <ViewerBanner revoked={accessRevokedNotice} />}

      <EditorToolbar
        editor={editor}
        documentId={document.id}
        canEdit={editable}
        spellCheck={spellCheck}
        onToggleSpellCheck={() => setSpellCheck((prev) => !prev)}
      />

      <div className="flex min-h-0 flex-1">
        <main className="print-main-area min-w-0 flex-1 overflow-x-auto px-4 py-6 sm:px-8 sm:py-10">
          <RichTextEditor
            documentId={document.id}
            title={document.title}
            initialContent={document.content}
            contentSyncKey={contentSyncKey}
            restoreEvent={restoreEvent}
            canEdit={editable}
            spellCheck={spellCheck}
            currentUser={currentUser}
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
          onRetry={retryComments}
          onAddComment={addComment}
          onToggleResolved={toggleResolved}
        />
      </div>

      <EditorStatusBar
        editor={editor}
        updatedAt={document.updatedAt}
        ownerName={document.owner.name}
        wsStatus={wsStatus}
        pageCount={pageCount}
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
