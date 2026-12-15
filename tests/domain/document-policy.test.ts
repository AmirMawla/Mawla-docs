import { describe, expect, it } from "vitest";
import { ForbiddenError } from "@/domain/errors/app.errors";
import {
  assertCanComment,
  assertCanDelete,
  assertCanEdit,
  assertCanManageShares,
  assertCanSuggest,
  assertCanView,
  canComment,
  canDelete,
  canEdit,
  canManageShares,
  canSuggest,
  canView,
  resolveHighestRole,
} from "@/domain/policies/document.policy";
import type { Role } from "@/domain/types";

describe("document.policy RBAC matrix", () => {
  const cases: Array<{
    role: Role | null;
    view: boolean;
    edit: boolean;
    suggest: boolean;
    del: boolean;
    manageShares: boolean;
    comment: boolean;
  }> = [
    {
      role: "OWNER",
      view: true,
      edit: true,
      suggest: true,
      del: true,
      manageShares: true,
      comment: true,
    },
    {
      role: "EDITOR",
      view: true,
      edit: true,
      suggest: true,
      del: false,
      manageShares: false,
      comment: true,
    },
    {
      role: "COMMENTER",
      view: true,
      edit: false,
      suggest: true,
      del: false,
      manageShares: false,
      comment: true,
    },
    {
      role: "VIEWER",
      view: true,
      edit: false,
      suggest: false,
      del: false,
      manageShares: false,
      comment: true,
    },
    {
      role: null,
      view: false,
      edit: false,
      suggest: false,
      del: false,
      manageShares: false,
      comment: false,
    },
  ];

  it.each(cases)(
    "evaluates permissions correctly for role=$role",
    ({ role, view, edit, suggest, del, manageShares, comment }) => {
      expect(canView(role)).toBe(view);
      expect(canEdit(role)).toBe(edit);
      expect(canSuggest(role)).toBe(suggest);
      expect(canDelete(role)).toBe(del);
      expect(canManageShares(role)).toBe(manageShares);
      expect(canComment(role)).toBe(comment);
    }
  );

  it("assert helpers throw ForbiddenError when role lacks permission", () => {
    expect(() => assertCanView(null)).toThrow(ForbiddenError);
    expect(() => assertCanEdit("VIEWER")).toThrow(ForbiddenError);
    expect(() => assertCanEdit(null)).toThrow(ForbiddenError);
    expect(() => assertCanDelete("EDITOR")).toThrow(ForbiddenError);
    expect(() => assertCanDelete("VIEWER")).toThrow(ForbiddenError);
    expect(() => assertCanManageShares("EDITOR")).toThrow(ForbiddenError);
    expect(() => assertCanComment(null)).toThrow(ForbiddenError);

    expect(() => assertCanView("VIEWER")).not.toThrow();
    expect(() => assertCanSuggest("COMMENTER")).not.toThrow();
    expect(() => assertCanSuggest("VIEWER")).toThrow(ForbiddenError);
    expect(() => assertCanEdit("COMMENTER")).toThrow(ForbiddenError);

    expect(resolveHighestRole(null, "RESTRICTED", "EDITOR")).toBeNull();
    expect(resolveHighestRole(null, "ANYONE_WITH_LINK", "COMMENTER")).toBe("COMMENTER");
    expect(resolveHighestRole("VIEWER", "ANYONE_WITH_LINK", "EDITOR")).toBe("EDITOR");
    expect(resolveHighestRole("OWNER", "ANYONE_WITH_LINK", "VIEWER")).toBe("OWNER");
    expect(() => assertCanEdit("EDITOR")).not.toThrow();
    expect(() => assertCanDelete("OWNER")).not.toThrow();
    expect(() => assertCanManageShares("OWNER")).not.toThrow();
    expect(() => assertCanComment("VIEWER")).not.toThrow();
  });
});
