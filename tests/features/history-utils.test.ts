import { describe, expect, it } from "vitest";
import { describeVersion } from "@/features/history/utils/version-helpers";

describe("history version helpers", () => {
  it("classifies initial, imported, restored, backup, and saved summaries", () => {
    expect(describeVersion(null).label).toBe("Initial version");
    expect(describeVersion("Initial version").label).toBe("Initial version");
    expect(describeVersion("Imported from spec.md").label).toBe(
      "Imported from spec.md"
    );
    expect(describeVersion("Restored from version (2026-12-07 10:00)").label).toBe(
      "Restored version"
    );
    expect(describeVersion("Before restore").label).toBe("Pre-restore backup");
    expect(describeVersion("Saved changes").label).toBe("Saved changes");
  });
});
