export interface VersionDescriptor {
  label: string;
  className: string;
}

export function describeVersion(summary: string | null): VersionDescriptor {
  const normalized = (summary ?? "").trim();
  const lower = normalized.toLowerCase();

  if (!normalized || lower.includes("initial")) {
    return {
      label: normalized || "Initial version",
      className:
        "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-500/30 dark:bg-slate-500/15 dark:text-slate-300",
    };
  }

  if (lower.startsWith("imported")) {
    return {
      label: normalized,
      className:
        "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300",
    };
  }

  if (lower.startsWith("restored")) {
    return {
      label: "Restored version",
      className:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
    };
  }

  if (lower.includes("before restore")) {
    return {
      label: "Pre-restore backup",
      className:
        "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-500/30 dark:bg-zinc-500/15 dark:text-zinc-300",
    };
  }

  return {
    label: normalized,
    className:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300",
  };
}
