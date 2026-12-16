"use client";

import { useEffect, useState } from "react";
import { Check, Eraser, Pipette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { normalizeColorInput } from "@/features/editor/utils/editor-helpers";
import { cn } from "@/lib/utils";

const PALETTE_ROWS: readonly (readonly string[])[] = [
  // Neutrals
  [
    "#000000",
    "#1f2937",
    "#4b5563",
    "#6b7280",
    "#9ca3af",
    "#cbd5e1",
    "#e2e8f0",
    "#f1f5f9",
    "#f8fafc",
    "#ffffff",
  ],
  // Vivid base
  [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22c55e",
    "#14b8a6",
    "#06b6d4",
    "#3b82f6",
    "#6366f1",
    "#a855f7",
    "#ec4899",
  ],
  // Light tints
  [
    "#fee2e2",
    "#ffedd5",
    "#fef9c3",
    "#dcfce7",
    "#ccfbf1",
    "#cffafe",
    "#dbeafe",
    "#e0e7ff",
    "#f3e8ff",
    "#fce7f3",
  ],
  // Soft midtones
  [
    "#fca5a5",
    "#fdba74",
    "#fde047",
    "#86efac",
    "#5eead4",
    "#67e8f9",
    "#93c5fd",
    "#a5b4fc",
    "#d8b4fe",
    "#f9a8d4",
  ],
  // Rich tones
  [
    "#dc2626",
    "#ea580c",
    "#ca8a04",
    "#16a34a",
    "#0d9488",
    "#0891b2",
    "#2563eb",
    "#4f46e5",
    "#9333ea",
    "#db2777",
  ],
  // Deep shades
  [
    "#991b1b",
    "#9a3412",
    "#854d0e",
    "#166534",
    "#115e59",
    "#155e75",
    "#1e40af",
    "#3730a3",
    "#6b21a8",
    "#9d174d",
  ],
];

const RECENT_COLORS_STORAGE_KEY = "mawlio_recent_colors_v1";

function loadRecentColors(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_COLORS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c))
      .slice(0, 8);
  } catch {
    return [];
  }
}

function saveRecentColor(hex: string): string[] {
  const existing = loadRecentColors().filter(
    (c) => c.toLowerCase() !== hex.toLowerCase()
  );
  const next = [hex.toLowerCase(), ...existing].slice(0, 8);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(RECENT_COLORS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

interface ColorPickerPopoverProps {
  label: string;
  resetLabel?: string;
  value: string | null;
  onChange: (color: string | null) => void;
  align?: "start" | "center" | "end";
  trigger: React.ReactElement;
}

export function ColorPickerPopover({
  label,
  resetLabel = "Default",
  value,
  onChange,
  align = "start",
  trigger,
}: ColorPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [hexInput, setHexInput] = useState(value ?? "");
  const [inputError, setInputError] = useState<string | null>(null);
  const [recentColors, setRecentColors] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      setHexInput(value ?? "");
      setInputError(null);
      setRecentColors(loadRecentColors());
    }
  }, [open, value]);

  function applyColor(color: string | null, closeAfter = true) {
    if (color) {
      const normalized = normalizeColorInput(color);
      if (!normalized) {
        setInputError("Enter #hex (e.g. #0f766e) or rgb(...)");
        return;
      }
      setRecentColors(saveRecentColor(normalized));
      onChange(normalized);
    } else {
      onChange(null);
    }
    setInputError(null);
    if (closeAfter) {
      setOpen(false);
    }
  }

  function handleApplyCustom() {
    const normalized = normalizeColorInput(hexInput);
    if (!normalized) {
      setInputError("Invalid color — paste #hex or rgb(r, g, b)");
      return;
    }
    applyColor(normalized, true);
  }

  const normalizedCurrent = value ? normalizeColorInput(value) : null;
  const previewHex = normalizeColorInput(hexInput) ?? normalizedCurrent ?? "#0f766e";

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent
        align={align}
        className="w-[268px] p-3"
        onKeyDown={(e) => {
          const target = e.target as HTMLElement | null;
          if (target?.tagName === "INPUT") {
            e.stopPropagation();
          }
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-foreground">
            {label}
          </span>
          <button
            type="button"
            onClick={() => applyColor(null)}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Eraser className="size-3" />
            {resetLabel}
          </button>
        </div>

        <div className="space-y-1">
          {PALETTE_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-10 gap-1">
              {row.map((swatch) => {
                const isSelected =
                  normalizedCurrent?.toLowerCase() === swatch.toLowerCase();
                return (
                  <button
                    key={swatch}
                    type="button"
                    title={swatch}
                    aria-label={`${label}: ${swatch}`}
                    onClick={() => applyColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    className={cn(
                      "flex size-5 items-center justify-center rounded-[5px] border border-border/80 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring",
                      isSelected && "ring-2 ring-primary ring-offset-1 ring-offset-popover"
                    )}
                  >
                    {isSelected && (
                      <Check
                        className={cn(
                          "size-3",
                          rowIdx === 0 && swatch !== "#000000" && swatch !== "#1f2937"
                            ? "text-slate-900"
                            : rowIdx === 2 || rowIdx === 3
                              ? "text-slate-900"
                              : "text-white"
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {recentColors.length > 0 && (
          <div className="mt-2.5 border-t border-border/70 pt-2">
            <p className="mb-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
              Recent &amp; Custom
            </p>
            <div className="flex flex-wrap gap-1.5">
              {recentColors.map((c) => {
                const isSelected =
                  normalizedCurrent?.toLowerCase() === c.toLowerCase();
                return (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    aria-label={`Recent color ${c}`}
                    onClick={() => applyColor(c)}
                    style={{ backgroundColor: c }}
                    className={cn(
                      "size-5 rounded-[5px] border border-border/80 transition-transform hover:scale-110",
                      isSelected && "ring-2 ring-primary ring-offset-1 ring-offset-popover"
                    )}
                  />
                );
              })}
            </div>
          </div>
        )}

        <div
          className="mt-2.5 border-t border-border/70 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="mb-1.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
            Paste or pick custom color
          </p>
          <div className="flex items-center gap-1.5">
            <label
              title="Open color wheel"
              className="relative flex size-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40"
              style={{ backgroundColor: previewHex }}
            >
              <Pipette className="size-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
              <input
                type="color"
                aria-label="Custom color picker"
                value={previewHex}
                onChange={(e) => {
                  const val = e.target.value;
                  setHexInput(val);
                  setInputError(null);
                  applyColor(val, false);
                }}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            <Input
              value={hexInput}
              onChange={(e) => {
                setHexInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData("text");
                const normalized = normalizeColorInput(pasted);
                if (normalized) {
                  e.preventDefault();
                  setHexInput(normalized);
                  setInputError(null);
                }
              }}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyCustom();
                }
              }}
              placeholder="#0f766e or rgb(...)"
              aria-label="Paste hex or RGB color"
              className="h-7 flex-1 font-mono text-[11px]"
            />
            <Button
              type="button"
              size="xs"
              onClick={handleApplyCustom}
              className="h-7 shrink-0 px-2 text-[11px]"
            >
              Apply
            </Button>
          </div>
          {inputError && (
            <p className="mt-1 text-[10px] font-medium text-destructive">
              {inputError}
            </p>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
