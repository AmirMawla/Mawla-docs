import { describe, expect, it, vi } from "vitest";
import { UnauthorizedError } from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";

const authMock = vi.fn();
const getByIdOrThrowMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: () => authMock(),
}));

vi.mock("@/lib/container", () => ({
  userService: {
    getByIdOrThrow: (id: string) => getByIdOrThrowMock(id),
  },
}));

describe("getCurrentUser", () => {
  it("throws UnauthorizedError when there is no authenticated session", async () => {
    authMock.mockResolvedValueOnce(null);
    const { getCurrentUser } = await import("@/lib/auth");

    await expect(getCurrentUser()).rejects.toThrow(UnauthorizedError);
    expect(getByIdOrThrowMock).not.toHaveBeenCalled();
  });

  it("returns the resolved user when authenticated session contains a valid user id", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: TEST_USERS.sara.id, email: TEST_USERS.sara.email },
    });
    getByIdOrThrowMock.mockResolvedValueOnce(TEST_USERS.sara);

    const { getCurrentUser } = await import("@/lib/auth");
    const user = await getCurrentUser();

    expect(user.id).toBe(TEST_USERS.sara.id);
    expect(user.email).toBe(TEST_USERS.sara.email);
  });
});
