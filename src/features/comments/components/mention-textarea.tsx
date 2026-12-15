"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { UserDTO } from "@/domain/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Textarea } from "@/components/ui/textarea";
import { usersApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface MentionTextareaProps {
  value: string;
  onChange: (value: string) => void;
  onSubmitShortcut: () => void;
  placeholder?: string;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  disabled?: boolean;
  rows?: number;
  autoFocus?: boolean;
  suggestedUsers?: UserDTO[];
  className?: string;
}

interface MentionTrigger {
  startIndex: number;
  query: string;
}

function detectMentionTrigger(
  text: string,
  caretPos: number
): MentionTrigger | null {
  const beforeCaret = text.slice(0, caretPos);
  const match = beforeCaret.match(/(?:^|\s)@([A-Za-z0-9._-]{0,30})$/);
  if (!match || match.index === undefined) return null;
  const full = match[0];
  const atOffset = full.indexOf("@");
  return {
    startIndex: match.index + atOffset,
    query: match[1] ?? "",
  };
}

export function MentionTextarea({
  value,
  onChange,
  onSubmitShortcut,
  placeholder = "Add a comment... Use @ to mention someone",
  ariaLabel = "Comment text",
  ariaInvalid,
  disabled,
  rows = 2,
  autoFocus,
  suggestedUsers = [],
  className,
}: MentionTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [trigger, setTrigger] = useState<MentionTrigger | null>(null);
  const [remoteResults, setRemoteResults] = useState<UserDTO[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  useEffect(() => {
    if (!trigger) {
      setRemoteResults([]);
      return;
    }

    const q = trigger.query.trim();
    if (q.length < 1) {
      setRemoteResults([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      void usersApi
        .search(q, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setRemoteResults(res.users);
          }
        })
        .catch(() => {
          // Non-fatal fallback to local suggested users
        });
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trigger]);

  const candidates = useMemo(() => {
    if (!trigger) return [];
    const q = trigger.query.toLowerCase();
    const merged = new Map<string, UserDTO>();

    for (const user of suggestedUsers) {
      if (
        !q ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q)
      ) {
        merged.set(user.id, user);
      }
    }
    for (const user of remoteResults) {
      merged.set(user.id, user);
    }
    return Array.from(merged.values()).slice(0, 5);
  }, [trigger, suggestedUsers, remoteResults]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [candidates.length, trigger?.query]);

  function updateTriggerFromEl(el: HTMLTextAreaElement) {
    const pos = el.selectionStart ?? el.value.length;
    setTrigger(detectMentionTrigger(el.value, pos));
  }

  function applyMention(user: UserDTO) {
    const el = textareaRef.current;
    if (!el || !trigger) return;
    const caret = el.selectionStart ?? value.length;
    const mentionHandle = `@${user.name.replace(/\s+/g, "")} `;
    const nextValue =
      value.slice(0, trigger.startIndex) + mentionHandle + value.slice(caret);
    const nextCaret = trigger.startIndex + mentionHandle.length;
    onChange(nextValue);
    setTrigger(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
    });
  }

  return (
    <div className="relative">
      {trigger && candidates.length > 0 && (
        <div
          role="listbox"
          aria-label="Mention user suggestions"
          className="absolute bottom-full left-0 z-30 mb-1.5 w-full overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-lg"
        >
          {candidates.map((user, idx) => (
            <button
              key={user.id}
              type="button"
              role="option"
              aria-selected={idx === highlightedIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                applyMention(user);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                idx === highlightedIndex
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-muted/70"
              )}
            >
              <UserAvatar
                name={user.name}
                image={user.image}
                avatarColor={user.avatarColor}
                size="sm"
              />
              <span className="min-w-0 flex-1 truncate font-medium">
                {user.name}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </span>
            </button>
          ))}
        </div>
      )}

      <Textarea
        ref={textareaRef}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        rows={rows}
        autoFocus={autoFocus}
        onChange={(e) => {
          onChange(e.target.value);
          updateTriggerFromEl(e.currentTarget);
        }}
        onClick={(e) => updateTriggerFromEl(e.currentTarget)}
        onKeyUp={(e) => {
          if (
            e.key !== "ArrowDown" &&
            e.key !== "ArrowUp" &&
            e.key !== "Escape"
          ) {
            updateTriggerFromEl(e.currentTarget);
          }
        }}
        onKeyDown={(e) => {
          if (trigger && candidates.length > 0) {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlightedIndex((prev) => (prev + 1) % candidates.length);
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlightedIndex(
                (prev) => (prev - 1 + candidates.length) % candidates.length
              );
              return;
            }
            if (e.key === "Enter" || e.key === "Tab") {
              e.preventDefault();
              const selected = candidates[highlightedIndex];
              if (selected) applyMention(selected);
              return;
            }
            if (e.key === "Escape") {
              e.preventDefault();
              setTrigger(null);
              return;
            }
          }

          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            onSubmitShortcut();
          }
        }}
        className={cn("min-h-16 resize-none bg-background text-sm", className)}
      />
    </div>
  );
}
