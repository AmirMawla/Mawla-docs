"use client";

import { useCallback, useEffect, useState } from "react";
import type { Editor } from "@tiptap/react";
import { canEdit } from "@/domain/policies/document.policy";
import { useDocumentPresence } from "@/features/collaboration";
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

interface EditorScreenProps {
  documentId: string;
}

export function EditorScreen({ documentId }: EditorScreenProps) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);

  const {
    users,
    currentUser,
    isLoadingUsers,
    document,
    effectiveRole,
    screenState,
    errorMessage,
    contentSyncKey,
    accessRevokedNotice,
    retryLoad,
    handleUserSwitched,
    handleAccessRevoked,
    handleSharesChanged,
    handleLiveRoleSync,
    handleAccessLost,
    applySavedDocument,
    applyRestoredDocument,
    saveTitle,
  } = useDocumentEditor(documentId);

  const editable = canEdit(effectiveRole);
  const isReady = screenState === "ready" && Boolean(document);

  const { collaborators } = useDocumentPresence({
    documentId,
    activeUserId: currentUser?.id ?? null,
    enabled: isReady,
    onRoleChanged: handleLiveRoleSync,
    onAccessLost: handleAccessLost,
  });

  const {
    comments,
    counts: commentCounts,
    isLoading: isLoadingComments,
    isSubmitting: isSubmittingComment,
    error: commentsError,
    announcement: commentAnnouncement,
    retry: retryComments,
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

  const getCurrentHtml = useCallback(() => {
    return editor?.getHTML() ?? document?.content ?? "";
  }, [document?.content, editor]);

  useEffect(() => {
    if (document?.title) {
      window.document.title = `${document.title} — Ajaia Docs`;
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
        users={users}
        currentUser={currentUser}
        isLoadingUsers={isLoadingUsers}
        onUserSwitched={handleUserSwitched}
        onRetry={retryLoad}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-muted/35 dark:bg-background">
      <EditorHeader
        documentId={document.id}
        title={document.title}
        owner={document.owner}
        shares={document.shares}
        role={effectiveRole}
        canEdit={editable}
        saveStatus={saveStatus}
        users={users}
        currentUser={currentUser}
        isLoadingUsers={isLoadingUsers}
        collaborators={collaborators}
        openCommentsCount={commentCounts.open}
        isCommentsOpen={isCommentsOpen}
        onToggleComments={() => setIsCommentsOpen((prev) => !prev)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        getHtml={getCurrentHtml}
        onUserSwitched={handleUserSwitched}
        onSharesChanged={handleSharesChanged}
        onSaveTitle={saveTitle}
        onManualSave={saveNow}
        onRetrySave={retrySave}
      />

      {!editable && <ViewerBanner revoked={accessRevokedNotice} />}

      <EditorToolbar editor={editor} canEdit={editable} />

      <div className="flex min-h-0 flex-1">
        <main className="print-main-area min-w-0 flex-1 px-3 py-6 sm:px-6 sm:py-10">
          <RichTextEditor
            documentId={document.id}
            title={document.title}
            initialContent={document.content}
            contentSyncKey={contentSyncKey}
            canEdit={editable}
            onContentChange={handleContentChange}
            onContentSynced={syncBaseline}
            onManualSave={() => void saveNow()}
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
