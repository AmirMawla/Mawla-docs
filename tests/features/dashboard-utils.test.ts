import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DocumentListItemDTO } from "@/domain/types";
import {
  filterDocuments,
  formatRelativeTime,
  getInitials,
  sortDocuments,
} from "@/features/dashboard/utils/document-helpers";
import { DOCUMENT_TEMPLATES } from "@/features/dashboard/templates/document-templates";
import { SanitizeHtmlContentSanitizer } from "@/infrastructure/security/sanitize-html.sanitizer";
import { TEST_USERS } from "../helpers/builders";

function makeListItem(
  overrides: Partial<DocumentListItemDTO>
): DocumentListItemDTO {
  return {
    id: "doc_1",
    title: "Alpha",
    excerpt: "Sample excerpt",
    ownerId: TEST_USERS.amir.id,
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-07T10:00:00.000Z"),
    owner: TEST_USERS.amir,
    shareCount: 0,
    commentCount: 0,
    versionCount: 1,
    role: "OWNER",
    ...overrides,
  };
}

describe("dashboard utils", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("computes initials accurately", () => {
    expect(getInitials("Amir Abdelmawla")).toBe("AA");
    expect(getInitials("Sara")).toBe("SA");
    expect(getInitials("  ")).toBe("?");
  });

  it("formats relative times across seconds, minutes, hours, and days", () => {
    expect(formatRelativeTime("2026-12-07T11:59:30.000Z")).toBe("Just now");
    expect(formatRelativeTime("2026-12-07T11:55:00.000Z")).toBe(
      "5 minutes ago"
    );
    expect(formatRelativeTime("2026-12-07T09:00:00.000Z")).toBe("3 hours ago");
    expect(formatRelativeTime("2026-12-05T12:00:00.000Z")).toBe("2 days ago");
  });

  it("filters documents by title and excerpt case-insensitively", () => {
    const docs = [
      makeListItem({ id: "1", title: "Q4 Roadmap", excerpt: "Launch plan" }),
      makeListItem({
        id: "2",
        title: "Architecture",
        excerpt: "PostgreSQL tradeoffs",
      }),
    ];

    expect(filterDocuments(docs, "")).toHaveLength(2);
    expect(filterDocuments(docs, "roadmap").map((d) => d.id)).toEqual(["1"]);
    expect(filterDocuments(docs, "POSTGRESQL").map((d) => d.id)).toEqual(["2"]);
  });

  it("sorts documents by updatedAt, title, and createdAt", () => {
    const older = makeListItem({
      id: "1",
      title: "Zebra",
      createdAt: new Date("2026-12-01T00:00:00.000Z"),
      updatedAt: new Date("2026-12-07T11:00:00.000Z"),
    });
    const newer = makeListItem({
      id: "2",
      title: "Alpha",
      createdAt: new Date("2026-12-06T00:00:00.000Z"),
      updatedAt: new Date("2026-12-07T08:00:00.000Z"),
    });

    expect(sortDocuments([newer, older], "updatedAt").map((d) => d.id)).toEqual([
      "1",
      "2",
    ]);
    expect(sortDocuments([older, newer], "title").map((d) => d.id)).toEqual([
      "2",
      "1",
    ]);
    expect(sortDocuments([older, newer], "createdAt").map((d) => d.id)).toEqual(
      ["2", "1"]
    );
  });

  it("provides complete templates including Amir Abdelmawla CV that survive HTML sanitization", () => {
    const sanitizer = new SanitizeHtmlContentSanitizer();
    const cv = DOCUMENT_TEMPLATES.find((t) => t.id === "amir-cv");
    expect(cv).toBeDefined();
    const sanitized = sanitizer.sanitize(cv!.content);
    expect(sanitized).toContain("AMIR ABDELMAWLA AMIN");
    expect(sanitized).toContain("AWS Certified Cloud Practitioner");
    expect(sanitized).toContain("Integrated City Management System");
  });
});
