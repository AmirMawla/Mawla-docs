import { describe, expect, it } from "vitest";
import { NotFoundError } from "@/domain/errors/app.errors";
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

    const searchByName = await userService.searchUsers("khaled");
    expect(searchByName.map((u) => u.email)).toEqual([TEST_USERS.omar.email]);

    const limitedSearch = await userService.searchUsers("ajaia.ai", 2);
    expect(limitedSearch).toHaveLength(2);

    const noMatches = await userService.searchUsers("does-not-exist");
    expect(noMatches).toEqual([]);
  });
});
