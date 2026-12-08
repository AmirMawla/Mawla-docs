"use client";

import { LayoutGrid, List, Search, X } from "lucide-react";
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
import type { DocumentSortOption } from "@/features/dashboard/utils/document-helpers";
import { cn } from "@/lib/utils";

export type DashboardTab = "all" | "owned" | "shared";
export type ViewMode = "grid" | "list";

const SORT_LABELS: Record<DocumentSortOption, string> = {
  updatedAt: "Last updated",
  title: "Title A–Z",
  createdAt: "Created",
};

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
  return (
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
        <div className="relative min-w-0 flex-1 sm:hidden">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter documents..."
            aria-label="Filter documents"
            className="h-8 pr-8 pl-8 text-xs"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
              className="absolute top-1/2 right-1 -translate-y-1/2"
            >
              <X className="size-3" />
            </Button>
          )}
        </div>

        <Select
          value={sortBy}
          onValueChange={(value) => {
            if (value) onSortChange(value as DocumentSortOption);
          }}
        >
          <SelectTrigger
            size="sm"
            aria-label="Sort documents"
            className="h-8 w-36 text-xs"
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
          aria-label="View layout"
          className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            onClick={() => onViewModeChange("grid")}
            className={cn(
              "size-10 rounded-md sm:size-7",
              viewMode === "grid" && "bg-background text-foreground shadow-xs"
            )}
          >
            <LayoutGrid className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            onClick={() => onViewModeChange("list")}
            className={cn(
              "size-10 rounded-md sm:size-7",
              viewMode === "list" && "bg-background text-foreground shadow-xs"
            )}
          >
            <List className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
