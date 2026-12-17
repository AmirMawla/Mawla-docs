"use client";

import { useEffect, useRef } from "react";
import {
  Grid2x2,
  Grid3x3,
  LayoutGrid,
  List,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { DocumentSortOption } from "@/features/dashboard/utils/document-helpers";
import { cn } from "@/lib/utils";

export type DashboardTab = "all" | "owned" | "shared";
export type ViewMode = "large" | "medium" | "small" | "list";

const SORT_LABELS: Record<DocumentSortOption, string> = {
  updatedAt: "Last updated",
  title: "Title A–Z",
  createdAt: "Created",
};

const VIEW_MODES: Array<{
  id: ViewMode;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: "large", label: "Large icons", icon: LayoutGrid },
  { id: "medium", label: "Medium icons", icon: Grid2x2 },
  { id: "small", label: "Small tiles", icon: Grid3x3 },
  { id: "list", label: "List details", icon: List },
];

interface DashboardToolbarProps {
  counts: { all: number; owned: number; shared: number };
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: DocumentSortOption;
  onSortChange: (value: DocumentSortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export function DashboardToolbar({
  counts,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
}: DashboardToolbarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === "/" && !isEditable) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="space-y-3">
      {/* Search bar placed cleanly above folders & documents */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={searchInputRef}
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search folders and documents by title, content, or tag..."
          aria-label="Search folders and documents"
          className="h-10 rounded-xl border-border/80 bg-card/85 pr-16 pl-10 text-sm shadow-2xs transition-colors focus-visible:bg-card"
        />
        {searchQuery ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => onSearchChange("")}
            className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </Button>
        ) : (
          <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            /
          </kbd>
        )}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <TabsList className="h-auto w-full flex-wrap items-center justify-start gap-1.5 overflow-visible rounded-xl border border-border/75 bg-muted/65 p-1.5 sm:w-fit">
          <TabsTrigger
            value="all"
            className="h-8 flex-none gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium data-active:bg-card data-active:text-foreground data-active:shadow-xs"
          >
            <span>All</span>
            <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px]">
              {counts.all}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="owned"
            className="h-8 flex-none gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium data-active:bg-card data-active:text-foreground data-active:shadow-xs"
          >
            <span>Owned by me</span>
            <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px]">
              {counts.owned}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="shared"
            className="h-8 flex-none gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium data-active:bg-card data-active:text-foreground data-active:shadow-xs"
          >
            <span>Shared with me</span>
            <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px]">
              {counts.shared}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={sortBy}
            onValueChange={(value) => {
              if (value) onSortChange(value as DocumentSortOption);
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label="Sort items"
              className="h-8 w-36 rounded-lg text-xs"
            >
              <SelectValue>{SORT_LABELS[sortBy]}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="updatedAt">Last updated</SelectItem>
              <SelectItem value="title">Title A–Z</SelectItem>
              <SelectItem value="createdAt">Created</SelectItem>
            </SelectContent>
          </Select>

          <div
            role="group"
            aria-label="Explorer view size"
            className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
          >
            {VIEW_MODES.map((mode) => {
              const Icon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <Tooltip key={mode.id}>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={mode.label}
                        aria-pressed={active}
                        onClick={() => onViewModeChange(mode.id)}
                        className={cn(
                          "size-8 rounded-md sm:size-7",
                          active && "bg-background text-foreground shadow-xs"
                        )}
                      />
                    }
                  >
                    <Icon className="size-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>{mode.label}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
