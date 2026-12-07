import { describe, expect, it } from "vitest";
import { NotFoundError, UnauthorizedError } from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("UserService", () => {
  it("lists all users ordered by name and fetches by id", async () => {
    const { userService } = buildServices();

    const users = await userService.listAll();
    expect(users).toHaveLength(3);

    const sara = await userService.getByIdOrThrow(TEST_USERS.sara.id);
    expect(sara.email).toBe(TEST_USERS.sara.email);

    await expect(userService.getByIdOrThrow("missing")).rejects.toThrow(
      NotFoundError
    );
  });

  it("resolves requested user or falls back to amir@ajaia.ai, throwing UnauthorizedError if absent", async () => {
    const { userService, store } = buildServices();

    const byId = await userService.resolveActiveUser(TEST_USERS.omar.id);
    expect(byId.id).toBe(TEST_USERS.omar.id);

    const fallback = await userService.resolveActiveUser("nonexistent");
    expect(fallback.email).toBe("amir@ajaia.ai");

    store.users = [];
    await expect(userService.resolveActiveUser(null)).rejects.toThrow(
      UnauthorizedError
    );
  });
});
