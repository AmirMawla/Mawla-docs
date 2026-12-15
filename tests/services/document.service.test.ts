import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("DocumentService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("creates a document with an initial version and sanitizes HTML content", async () => {
    const { documentService, store } = buildServices();

    const created = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "  Sprint Plan  ",
      content:
        '<h1>Plan</h1><p>Hello <script>alert(1)</script><strong onclick="evil()">team</strong></p>',
    });

    expect(created.title).toBe("Sprint Plan");
    expect(created.content).toContain("<h1>Plan</h1>");
    expect(created.content).toContain("<strong>team</strong>");
    expect(created.content).not.toContain("<script>");
    expect(created.content).not.toContain("onclick");
    expect(created.excerpt).toBe("Plan Hello team");
    expect(store.versions).toHaveLength(1);
    expect(store.versions[0].summary).toBe("Initial version");
  });

  it("lists owned and shared documents with effective roles and ordering", async () => {
    const { documentService, shareService } = buildServices();

    const doc1 = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "First Doc",
      content: "<p>First body</p>",
    });
    vi.advanceTimersByTime(1000);
    const doc2 = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Second Doc",
      content: "<p>Second body</p>",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc1.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.sara.email,
      role: "EDITOR",
    });

    const amirList = await documentService.listForUser(TEST_USERS.amir.id);
    expect(amirList.owned.map((d) => d.id)).toEqual([doc2.id, doc1.id]);
    expect(amirList.owned[0].role).toBe("OWNER");
    expect(amirList.shared).toHaveLength(0);

    const saraList = await documentService.listForUser(TEST_USERS.sara.id);
    expect(saraList.owned).toHaveLength(0);
    expect(saraList.shared).toHaveLength(1);
    expect(saraList.shared[0].id).toBe(doc1.id);
    expect(saraList.shared[0].role).toBe("EDITOR");
  });

  it("allows EDITOR to update, forbids VIEWER, and rejects non-members/missing docs", async () => {
    const { documentService, shareService } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Shared Spec",
      content: "<p>v1</p>",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.sara.email,
      role: "EDITOR",
    });
    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.omar.email,
      role: "VIEWER",
    });

    const updated = await documentService.update({
      documentId: doc.id,
      userId: TEST_USERS.sara.id,
      content: '<p>v2 <img src="x" onerror="alert(1)" /><a href="javascript:alert(1)">bad</a></p>',
    });
    expect(updated.document.content).not.toContain("onerror");
    expect(updated.document.content).not.toContain("javascript:");

    await expect(
      documentService.update({
        documentId: doc.id,
        userId: TEST_USERS.omar.id,
        content: "<p>blocked</p>",
      })
    ).rejects.toThrow(ForbiddenError);

    await expect(
      documentService.getDetail("missing_doc", TEST_USERS.amir.id)
    ).rejects.toThrow(NotFoundError);

    const privateDoc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Private",
    });
    await expect(
      documentService.getDetail(privateDoc.id, TEST_USERS.omar.id)
    ).rejects.toThrow(ForbiddenError);
  });

  it("does not create a version on autosave, but creates one when createSnapshot is true", async () => {
    const { documentService } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Autosave Doc",
      content: "<p>init</p>",
    });

    for (let i = 0; i < 5; i++) {
      const res = await documentService.update({
        documentId: doc.id,
        userId: TEST_USERS.amir.id,
        content: `<p>${"word ".repeat(50)}${i}</p>`,
        createSnapshot: false,
      });
      expect(res.createdVersion).toBeNull();
    }

    vi.advanceTimersByTime(1000);
    const manual = await documentService.update({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      content: "<p>manual save</p>",
      createSnapshot: true,
    });
    expect(manual.createdVersion).not.toBeNull();

    const versions = await documentService.listVersions(
      doc.id,
      TEST_USERS.amir.id
    );
    expect(versions).toHaveLength(2);

    const fetched = await documentService.getVersion(
      doc.id,
      versions[0].id,
      TEST_USERS.amir.id
    );
    expect(fetched.content).toBe("<p>manual save</p>");

    await expect(
      documentService.getVersion(doc.id, "missing_ver", TEST_USERS.amir.id)
    ).rejects.toThrow(NotFoundError);
  });

  it("restricts delete to OWNER only and validates empty or oversized titles", async () => {
    const { documentService, shareService } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Owner Only",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.sara.email,
      role: "EDITOR",
    });

    await expect(
      documentService.update({
        documentId: doc.id,
        userId: TEST_USERS.amir.id,
        title: "   ",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      documentService.update({
        documentId: doc.id,
        userId: TEST_USERS.amir.id,
        title: "a".repeat(121),
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      documentService.create({
        userId: TEST_USERS.amir.id,
        title: "a".repeat(121),
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      documentService.delete(doc.id, TEST_USERS.sara.id)
    ).rejects.toThrow(ForbiddenError);

    await documentService.delete(doc.id, TEST_USERS.amir.id);
    await expect(
      documentService.getDetail(doc.id, TEST_USERS.amir.id)
    ).rejects.toThrow(NotFoundError);
  });

  it("snapshots current state before restoring and forbids restore for VIEWER", async () => {
    const { documentService, shareService } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Versioned V1",
      content: "<p>V1 content</p>",
    });

    vi.advanceTimersByTime(1000);
    await documentService.update({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      title: "Versioned V2",
      content: "<p>V2 content</p>",
      createSnapshot: true,
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.omar.email,
      role: "VIEWER",
    });

    const versionsBefore = await documentService.listVersions(
      doc.id,
      TEST_USERS.omar.id
    );
    expect(versionsBefore).toHaveLength(2);
    const v1 = versionsBefore[1];

    await expect(
      documentService.restoreVersion({
        documentId: doc.id,
        versionId: v1.id,
        userId: TEST_USERS.omar.id,
      })
    ).rejects.toThrow(ForbiddenError);

    vi.advanceTimersByTime(1000);
    const restored = await documentService.restoreVersion({
      documentId: doc.id,
      versionId: v1.id,
      userId: TEST_USERS.amir.id,
    });

    expect(restored.document.title).toBe("Versioned V1");
    expect(restored.document.content).toBe("<p>V1 content</p>");

    const versionsAfter = await documentService.listVersions(
      doc.id,
      TEST_USERS.amir.id
    );
    expect(versionsAfter.map((v) => v.summary)).toEqual([
      expect.stringContaining("Restored from version"),
      "Before restore",
      "Saved changes",
      "Initial version",
    ]);
  });

  it("supports workspace folders, stars, tags, soft trash, and restore", async () => {
    const { documentService, folderService } = buildServices();

    const folder = await folderService.create({
      userId: TEST_USERS.amir.id,
      name: "Engineering Specs",
    });
    expect(folder.name).toBe("Engineering Specs");

    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "RFC 01",
      folderId: folder.id,
      tags: ["RFC", "Architecture", "rfc"],
    });
    expect(doc.folderId).toBe(folder.id);
    expect(doc.tags).toEqual(["rfc", "architecture"]);

    const starred = await documentService.updateWorkspaceMetadata({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      isStarred: true,
      tags: ["core", "v2"],
    });
    expect(starred.isStarred).toBe(true);
    expect(starred.tags).toEqual(["core", "v2"]);

    await documentService.moveToTrash(doc.id, TEST_USERS.amir.id);
    const listDuringTrash = await documentService.listForUser(
      TEST_USERS.amir.id
    );
    expect(listDuringTrash.owned).toHaveLength(0);
    expect(listDuringTrash.trashed).toHaveLength(1);

    await documentService.updateWorkspaceMetadata({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      restore: true,
    });
    const listAfterRestore = await documentService.listForUser(
      TEST_USERS.amir.id
    );
    expect(listAfterRestore.owned).toHaveLength(1);
    expect(listAfterRestore.trashed).toHaveLength(0);

    await folderService.delete(folder.id, TEST_USERS.amir.id);
    const foldersLeft = await folderService.listForUser(TEST_USERS.amir.id);
    expect(foldersLeft).toHaveLength(0);
  });
});
