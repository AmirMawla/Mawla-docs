import { describe, expect, it } from "vitest";
import { ForbiddenError } from "@/domain/errors/app.errors";
import {
  assertCanComment,
  assertCanDelete,
  assertCanEdit,
  assertCanManageShares,
  assertCanView,
  canComment,
  canDelete,
  canEdit,
  canManageShares,
  canView,
} from "@/domain/policies/document.policy";
import type { Role } from "@/domain/types";

describe("document.policy RBAC matrix", () => {
  const cases: Array<{
    role: Role | null;
    view: boolean;
    edit: boolean;
    del: boolean;
    manageShares: boolean;
    comment: boolean;
  }> = [
    {
      role: "OWNER",
      view: true,
      edit: true,
      del: true,
      manageShares: true,
      comment: true,
    },
    {
      role: "EDITOR",
      view: true,
      edit: true,
      del: false,
      manageShares: false,
      comment: true,
    },
    {
      role: "VIEWER",
      view: true,
      edit: false,
      del: false,
      manageShares: false,
      comment: true,
    },
    {
      role: null,
      view: false,
      edit: false,
      del: false,
      manageShares: false,
      comment: false,
    },
  ];

  it.each(cases)(
    "evaluates permissions correctly for role=$role",
    ({ role, view, edit, del, manageShares, comment }) => {
      expect(canView(role)).toBe(view);
      expect(canEdit(role)).toBe(edit);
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
    expect(() => assertCanEdit("EDITOR")).not.toThrow();
    expect(() => assertCanDelete("OWNER")).not.toThrow();
    expect(() => assertCanManageShares("OWNER")).not.toThrow();
    expect(() => assertCanComment("VIEWER")).not.toThrow();
  });
});
