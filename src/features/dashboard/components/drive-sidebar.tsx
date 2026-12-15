"use client";

import { useState } from "react";
import {
  Clock,
  Files,
  Folder as FolderIcon,
  FolderPlus,
  Loader2,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import type { FolderDTO } from "@/domain/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type DriveSection =
  | "all"
  | "recent"
  | "starred"
  | "owned"
  | "shared"
  | "trash"
  | `folder:${string}`;

interface DriveSidebarProps {
  activeSection: DriveSection;
  onSelectSection: (section: DriveSection) => void;
  folders: FolderDTO[];
  counts: {
    all: number;
    recent: number;
    starred: number;
    owned: number;
    shared: number;
    trash: number;
  };
  onCreateFolder: (name: string) => Promise<FolderDTO | null>;
  onDeleteFolder: (id: string) => Promise<boolean>;
}

export function DriveSidebar({
  activeSection,
  onSelectSection,
  folders,
  counts,
  onCreateFolder,
  onDeleteFolder,
}: DriveSidebarProps) {
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);

  async function handleCreateFolder() {
    const trimmed = newFolderName.trim();
    if (!trimmed || creatingFolder) return;
    setCreatingFolder(true);
    const created = await onCreateFolder(trimmed);
    setCreatingFolder(false);
    if (created) {
      setNewFolderName("");
      setIsAddingFolder(false);
      onSelectSection(`folder:${created.id}`);
    }
  }

  const navItems: Array<{
    id: DriveSection;
    label: string;
    icon: typeof Files;
    count: number;
  }> = [
    { id: "all", label: "All Documents", icon: Files, count: counts.all },
    { id: "recent", label: "Recent", icon: Clock, count: counts.recent },
    { id: "starred", label: "Starred", icon: Star, count: counts.starred },
    { id: "shared", label: "Shared with me", icon: Users, count: counts.shared },
    { id: "trash", label: "Trash", icon: Trash2, count: counts.trash },
  ];

  return (
    <aside
      aria-label="Workspace Drive navigation"
      className="w-full shrink-0 space-y-4 lg:w-60"
    >
      <nav className="space-y-1 rounded-2xl border border-border/75 bg-card/75 p-2 shadow-2xs">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground/85 hover:bg-muted/70"
              )}
            >
              <span className="flex items-center gap-2">
                <Icon className="size-3.5 shrink-0" />
                <span>{item.label}</span>
              </span>
              <Badge
                variant={active ? "outline" : "secondary"}
                className={cn(
                  "h-4.5 px-1.5 text-[10px]",
                  active &&
                    "border-primary-foreground/35 text-primary-foreground"
                )}
              >
                {item.count}
              </Badge>
            </button>
          );
        })}
      </nav>

      <div className="rounded-2xl border border-border/75 bg-card/75 p-3 shadow-2xs">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Folders
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Create new folder"
            onClick={() => setIsAddingFolder((prev) => !prev)}
            className="size-6 text-muted-foreground hover:text-foreground"
          >
            <FolderPlus className="size-3.5" />
          </Button>
        </div>

        {isAddingFolder && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCreateFolder();
            }}
            className="mb-2 flex items-center gap-1.5"
          >
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              aria-label="New folder name"
              autoFocus
              className="h-7 flex-1 text-xs"
            />
            <Button
              type="submit"
              size="xs"
              disabled={creatingFolder || !newFolderName.trim()}
              className="h-7 px-2 text-[11px]"
            >
              {creatingFolder ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                "Add"
              )}
            </Button>
          </form>
        )}

        {folders.length === 0 ? (
          <p className="py-1 text-[11px] text-muted-foreground">
            No folders yet. Organize docs with folders.
          </p>
        ) : (
          <div className="space-y-1">
            {folders.map((folder) => {
              const sectionKey: DriveSection = `folder:${folder.id}`;
              const active = activeSection === sectionKey;
              return (
                <div
                  key={folder.id}
                  className={cn(
                    "group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors",
                    active
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-foreground/85 hover:bg-muted/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSection(sectionKey)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <FolderIcon className="size-3.5 shrink-0" />
                    <span className="truncate">{folder.name}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="text-[10px] text-muted-foreground">
                      {folder.documentCount ?? 0}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete folder ${folder.name}`}
                      onClick={() => {
                        void onDeleteFolder(folder.id).then((ok) => {
                          if (ok && active) onSelectSection("all");
                        });
                      }}
                      className="hidden rounded p-0.5 text-muted-foreground hover:text-destructive group-hover:inline-flex"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
