"use client";

import { useMemo } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import {
  Check,
  CheckCheck,
  ChevronDown,
  Eye,
  FilePenLine,
  GitPullRequest,
  X,
} from "lucide-react";
import type { Role } from "@/domain/types";
import { canEdit, canSuggest } from "@/domain/policies/document.policy";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  collectSuggestions,
  type EditorMode,
} from "@/lib/tiptap/suggestion-extension";
import { cn } from "@/lib/utils";

interface ModeAndSuggestionsBarProps {
  editor: Editor | null;
  effectiveRole: Role;
  mode: EditorMode;
  onModeChange: (mode: EditorMode) => void;
}

const MODE_META: Record<
  EditorMode,
  { label: string; desc: string; icon: typeof FilePenLine }
> = {
  editing: {
    label: "Editing",
    desc: "Edit document directly",
    icon: FilePenLine,
  },
  suggesting: {
    label: "Suggesting",
    desc: "Edits become tracked suggestions",
    icon: GitPullRequest,
  },
  viewing: {
    label: "Viewing",
    desc: "Read or print final document",
    icon: Eye,
  },
};

export function ModeAndSuggestionsBar({
  editor,
  effectiveRole,
  mode,
  onModeChange,
}: ModeAndSuggestionsBarProps) {
  const allowDirectEdit = canEdit(effectiveRole);
  const allowSuggest = canSuggest(effectiveRole);

  const availableModes = useMemo<EditorMode[]>(() => {
    if (allowDirectEdit) return ["editing", "suggesting", "viewing"];
    if (allowSuggest) return ["suggesting", "viewing"];
    return ["viewing"];
  }, [allowDirectEdit, allowSuggest]);

  const suggestions =
    useEditorState({
      editor,
      selector: ({ editor: e }) => (e ? collectSuggestions(e.state.doc) : []),
    }) ?? [];

  const activeMeta = MODE_META[mode];
  const ActiveIcon = activeMeta.icon;

  return (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant={mode === "suggesting" ? "secondary" : "ghost"}
              size="sm"
              aria-label={`Editor mode: ${activeMeta.label}`}
              className={cn(
                "h-8 gap-1.5 rounded-lg px-2 text-xs font-medium",
                mode === "suggesting" &&
                  "border border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300"
              )}
            />
          }
        >
          <ActiveIcon className="size-3.5" />
          <span className="hidden xl:inline">{activeMeta.label}</span>
          <ChevronDown className="size-3 opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
              Document Mode
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {availableModes.map((candidate) => {
              const meta = MODE_META[candidate];
              const Icon = meta.icon;
              const selected = mode === candidate;
              return (
                <DropdownMenuItem
                  key={candidate}
                  onClick={() => onModeChange(candidate)}
                  className="flex cursor-pointer items-start gap-2.5 py-2"
                >
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-foreground">
                      {meta.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {meta.desc}
                    </p>
                  </div>
                  {selected && <Check className="mt-0.5 size-3.5 text-primary" />}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {suggestions.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Review ${suggestions.length} pending suggestions`}
                className="h-8 gap-1.5 rounded-lg border-teal-500/35 bg-teal-500/8 px-2 text-xs font-medium text-teal-700 hover:bg-teal-500/15 dark:text-teal-300"
              />
            }
          >
            <GitPullRequest className="size-3.5" />
            <Badge
              variant="secondary"
              className="h-4 min-w-4 bg-teal-500/15 px-1 text-[10px] text-teal-800 dark:text-teal-200"
            >
              {suggestions.length}
            </Badge>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-foreground">
                  Suggested Edits ({suggestions.length})
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {allowDirectEdit
                    ? "Accept or reject tracked changes."
                    : "Pending edits awaiting owner/editor review."}
                </p>
              </div>
              {allowDirectEdit && editor && (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      editor.chain().focus().acceptAllSuggestions().run()
                    }
                    className="h-6 gap-1 px-1.5 text-[10px]"
                    title="Accept all suggestions"
                  >
                    <CheckCheck className="size-3 text-emerald-600" />
                    All
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() =>
                      editor.chain().focus().rejectAllSuggestions().run()
                    }
                    className="h-6 px-1.5 text-[10px] text-destructive"
                    title="Reject all suggestions"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
              {suggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="rounded-lg border border-border/80 bg-muted/25 p-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-foreground">
                      {sug.authorName}{" "}
                      <span className="font-normal text-muted-foreground">
                        · {sug.type === "ins" ? "Add" : "Delete"}
                      </span>
                    </span>
                    {allowDirectEdit && editor && (
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Accept suggestion ${sug.id}`}
                          onClick={() =>
                            editor.chain().focus().acceptSuggestion(sug.id).run()
                          }
                          className="size-6 text-emerald-600 hover:bg-emerald-500/15"
                        >
                          <Check className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Reject suggestion ${sug.id}`}
                          onClick={() =>
                            editor.chain().focus().rejectSuggestion(sug.id).run()
                          }
                          className="size-6 text-destructive hover:bg-destructive/15"
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <p
                    className={cn(
                      "mt-1 line-clamp-2 rounded px-1.5 py-0.5 text-[11px]",
                      sug.type === "ins"
                        ? "bg-teal-500/10 text-teal-800 dark:text-teal-200"
                        : "bg-rose-500/10 text-rose-700 line-through dark:text-rose-300"
                    )}
                  >
                    {sug.text}
                  </p>
                </div>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
