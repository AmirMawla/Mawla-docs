"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Loader2, Upload } from "lucide-react";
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
import { EmptyState } from "@/features/dashboard/components/empty-state";
import { ImportFileDialog } from "@/features/dashboard/components/import-file-dialog";
import { RenameDocumentDialog } from "@/features/dashboard/components/rename-document-dialog";
import { useDocuments } from "@/features/dashboard/hooks/use-documents";
import {
  filterDocuments,
  sortDocuments,
  type DocumentSortOption,
} from "@/features/dashboard/utils/document-helpers";

const VIEW_STORAGE_KEY = "mawlio_dashboard_view";

export function DashboardView() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const currentUserId = session?.user?.id ?? null;
  const isLoadingSession = sessionStatus === "loading";

  const [activeTab, setActiveTab] = useState<DashboardTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<DocumentSortOption>("updatedAt");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const [isCreating, setIsCreating] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<DocumentListItemDTO | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<DocumentListItemDTO | null>(
    null
  );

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
    isLoading,
    error,
    refresh,
    createDocument,
    renameDocument,
    deleteDocument,
    prependOwnedDocument,
  } = useDocuments(currentUserId);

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
    const created = await createDocument();
    if (created) {
      router.push(`/documents/${created.id}`);
    } else {
      setIsCreating(false);
    }
  }

  const baseDocuments = useMemo(() => {
    if (activeTab === "owned") return owned;
    if (activeTab === "shared") return shared;
    return [...owned, ...shared];
  }, [activeTab, owned, shared]);

  const visibleDocuments = useMemo(() => {
    const filtered = filterDocuments(baseDocuments, searchQuery);
    return sortDocuments(filtered, sortBy);
  }, [baseDocuments, searchQuery, sortBy]);

  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  return (
    <div className="min-h-screen bg-background">
      <AppNavbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="mb-7 flex flex-col justify-between gap-4 rounded-2xl border border-border/75 bg-card/85 px-5 py-5 shadow-2xs backdrop-blur-xs sm:flex-row sm:items-center sm:px-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Create, import, and collaborate on documents with role-based
              access control.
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

        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as DashboardTab)}
          className="space-y-5"
        >
          <DashboardToolbar
            counts={{
              all: owned.length + shared.length,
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
              variant={searchQuery.trim() ? "search" : activeTab}
              onCreateDocument={handleCreate}
              onImportFile={() => setIsImportOpen(true)}
              onClearSearch={() => setSearchQuery("")}
            />
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  document={doc}
                  onRename={setRenameTarget}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleDocuments.map((doc) => (
                <DocumentListRow
                  key={doc.id}
                  document={doc}
                  onRename={setRenameTarget}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </Tabs>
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

      <DeleteDocumentDialog
        document={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={deleteDocument}
      />
    </div>
  );
}
