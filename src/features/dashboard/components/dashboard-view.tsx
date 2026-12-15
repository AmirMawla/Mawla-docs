"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  FilePlus2,
  Folder as FolderIcon,
  Loader2,
  Upload,
} from "lucide-react";
import { useSession } from "next-auth/react";
import type { DocumentListItemDTO } from "@/domain/types";
import { AppNavbar } from "@/components/layout/app-navbar";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import {
  DashboardToolbar,
  type DashboardTab,
  type ViewMode,
} from "@/features/dashboard/components/dashboard-toolbar";
import { DeleteDocumentDialog } from "@/features/dashboard/components/delete-document-dialog";
import { DocumentCard } from "@/features/dashboard/components/document-card";
import { DocumentListRow } from "@/features/dashboard/components/document-list-row";
import { DocumentSkeletons } from "@/features/dashboard/components/document-skeletons";
import {
  DriveSidebar,
  type DriveSection,
} from "@/features/dashboard/components/drive-sidebar";
import { EmptyState } from "@/features/dashboard/components/empty-state";
import { ImportFileDialog } from "@/features/dashboard/components/import-file-dialog";
import { RenameDocumentDialog } from "@/features/dashboard/components/rename-document-dialog";
import { TagsDialog } from "@/features/dashboard/components/tags-dialog";
import { TemplateGallery } from "@/features/dashboard/components/template-gallery";
import { useDocuments } from "@/features/dashboard/hooks/use-documents";
import type { DocumentTemplate } from "@/features/dashboard/templates/document-templates";
import {
  filterDocuments,
  sortDocuments,
  type DocumentSortOption,
} from "@/features/dashboard/utils/document-helpers";

const VIEW_STORAGE_KEY = "mawlio_dashboard_view";
const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function DashboardView() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const currentUserId = session?.user?.id ?? null;
  const isLoadingSession = sessionStatus === "loading";

  const [driveSection, setDriveSection] = useState<DriveSection>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<DocumentSortOption>("updatedAt");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const [isCreating, setIsCreating] = useState(false);
  const [creatingTemplateId, setCreatingTemplateId] = useState<string | null>(
    null
  );
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<DocumentListItemDTO | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DocumentListItemDTO | null>(
    null
  );
  const [tagsTarget, setTagsTarget] = useState<DocumentListItemDTO | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "grid" || saved === "list") {
        setViewMode(saved);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const {
    owned,
    shared,
    trashed,
    folders,
    isLoading,
    error,
    refresh,
    createDocument,
    renameDocument,
    deleteDocument,
    restoreDocument,
    toggleStar,
    moveToFolder,
    updateTags,
    createFolder,
    deleteFolder,
    prependOwnedDocument,
  } = useDocuments(currentUserId);

  const activeFolderId = driveSection.startsWith("folder:")
    ? driveSection.slice("folder:".length)
    : null;
  const activeFolder = activeFolderId
    ? folders.find((f) => f.id === activeFolderId) ?? null
    : null;
  const isTrashView = driveSection === "trash";

  function handleViewModeChange(nextMode: ViewMode) {
    setViewMode(nextMode);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage restrictions
    }
  }

  async function handleCreate() {
    if (isCreating) return;
    setIsCreating(true);
    const created = await createDocument(
      activeFolderId ? { folderId: activeFolderId } : undefined
    );
    if (created) {
      router.push(`/documents/${created.id}`);
    } else {
      setIsCreating(false);
    }
  }

  async function handleSelectTemplate(template: DocumentTemplate) {
    if (creatingTemplateId || isCreating) return;
    setCreatingTemplateId(template.id);
    const created = await createDocument({
      title: template.defaultTitle,
      content: template.content,
      tags: template.tags,
      folderId: activeFolderId,
    });
    if (created) {
      router.push(`/documents/${created.id}`);
    } else {
      setCreatingTemplateId(null);
    }
  }

  const allActive = useMemo(() => [...owned, ...shared], [owned, shared]);
  const recentDocs = useMemo(() => {
    const cutoff = Date.now() - RECENT_WINDOW_MS;
    return allActive.filter(
      (doc) => new Date(doc.updatedAt).getTime() >= cutoff
    );
  }, [allActive]);
  const starredDocs = useMemo(
    () => allActive.filter((doc) => doc.isStarred),
    [allActive]
  );

  const baseDocuments = useMemo(() => {
    if (driveSection === "owned") return owned;
    if (driveSection === "shared") return shared;
    if (driveSection === "starred") return starredDocs;
    if (driveSection === "recent") return recentDocs;
    if (driveSection === "trash") return trashed;
    if (activeFolderId) {
      return owned.filter((doc) => doc.folderId === activeFolderId);
    }
    return allActive;
  }, [
    activeFolderId,
    allActive,
    driveSection,
    owned,
    recentDocs,
    shared,
    starredDocs,
    trashed,
  ]);

  const visibleDocuments = useMemo(() => {
    const filtered = filterDocuments(baseDocuments, searchQuery);
    return sortDocuments(filtered, sortBy);
  }, [baseDocuments, searchQuery, sortBy]);

  const toolbarTab: DashboardTab =
    driveSection === "owned"
      ? "owned"
      : driveSection === "shared"
        ? "shared"
        : "all";

  const emptyVariant = searchQuery.trim()
    ? "search"
    : activeFolderId
      ? "folder"
      : driveSection === "recent" ||
          driveSection === "starred" ||
          driveSection === "trash" ||
          driveSection === "owned" ||
          driveSection === "shared"
        ? driveSection
        : "all";

  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="min-h-screen bg-background">
      <AppNavbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-border/75 bg-card/85 px-5 py-5 shadow-2xs backdrop-blur-xs sm:flex-row sm:items-center sm:px-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Organize folders, collaborate in real time, and ship polished docs
              faster with Mawlio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsImportOpen(true)}
              className="h-9 gap-1.5 px-3.5"
            >
              <Upload className="size-4" />
              Import file
            </Button>
            <Button
              type="button"
              disabled={isCreating}
              onClick={handleCreate}
              className="h-9 gap-1.5 px-4 shadow-xs"
            >
              {isCreating ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <FilePlus2 className="size-4" />
                  New document
                </>
              )}
            </Button>
          </div>
        </section>

        {!isTrashView && (
          <TemplateGallery
            creatingTemplateId={creatingTemplateId}
            onSelectTemplate={(tpl) => void handleSelectTemplate(tpl)}
          />
        )}

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <DriveSidebar
            activeSection={driveSection}
            onSelectSection={setDriveSection}
            folders={folders}
            counts={{
              all: allActive.length,
              recent: recentDocs.length,
              starred: starredDocs.length,
              owned: owned.length,
              shared: shared.length,
              trash: trashed.length,
            }}
            onCreateFolder={createFolder}
            onDeleteFolder={deleteFolder}
          />

          <div className="min-w-0 flex-1 space-y-5">
            {activeFolder && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/35 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium">
                  <button
                    type="button"
                    onClick={() => setDriveSection("all")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    All Documents
                  </button>
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                  <span className="inline-flex items-center gap-1.5 text-foreground">
                    <FolderIcon className="size-3.5 text-primary" />
                    {activeFolder.name}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {visibleDocuments.length} document
                  {visibleDocuments.length === 1 ? "" : "s"}
                </span>
              </div>
            )}

            <Tabs
              value={toolbarTab}
              onValueChange={(val) => setDriveSection(val as DashboardTab)}
              className="space-y-5"
            >
              <DashboardToolbar
                counts={{
                  all: allActive.length,
                  owned: owned.length,
                  shared: shared.length,
                }}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                sortBy={sortBy}
                onSortChange={setSortBy}
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
              />

              {error ? (
                <EmptyState
                  variant="error"
                  errorMessage={error}
                  onRetry={refresh}
                />
              ) : isLoading || isLoadingSession ? (
                <DocumentSkeletons viewMode={viewMode} />
              ) : visibleDocuments.length === 0 ? (
                <EmptyState
                  variant={emptyVariant}
                  onCreateDocument={handleCreate}
                  onImportFile={() => setIsImportOpen(true)}
                  onClearSearch={() => setSearchQuery("")}
                />
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleDocuments.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      document={doc}
                      folders={folders}
                      isTrashView={isTrashView}
                      onRename={setRenameTarget}
                      onDelete={setDeleteTarget}
                      onToggleStar={(d) => void toggleStar(d)}
                      onMoveToFolder={(d, folderId) =>
                        void moveToFolder(d, folderId)
                      }
                      onEditTags={setTagsTarget}
                      onRestore={(d) => void restoreDocument(d)}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleDocuments.map((doc) => (
                    <DocumentListRow
                      key={doc.id}
                      document={doc}
                      folders={folders}
                      isTrashView={isTrashView}
                      onRename={setRenameTarget}
                      onDelete={setDeleteTarget}
                      onToggleStar={(d) => void toggleStar(d)}
                      onMoveToFolder={(d, folderId) =>
                        void moveToFolder(d, folderId)
                      }
                      onEditTags={setTagsTarget}
                      onRestore={(d) => void restoreDocument(d)}
                    />
                  ))}
                </div>
              )}
            </Tabs>
          </div>
        </div>
      </main>

      <ImportFileDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImported={(doc) => {
          prependOwnedDocument(doc);
          router.push(`/documents/${doc.id}`);
        }}
      />

      <RenameDocumentDialog
        document={renameTarget}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
        onConfirm={renameDocument}
      />

      <TagsDialog
        document={tagsTarget}
        onOpenChange={(open) => {
          if (!open) setTagsTarget(null);
        }}
        onSave={updateTags}
      />

      <DeleteDocumentDialog
        document={deleteTarget}
        permanent={isTrashView}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={deleteDocument}
      />
    </div>
  );
}
