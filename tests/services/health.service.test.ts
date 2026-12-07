import { describe, expect, it } from "vitest";
import { buildServices } from "../helpers/fake-repositories";

describe("HealthService", () => {
  it("reports ok when database ping succeeds and false when unreachable", async () => {
    const { healthService, store } = buildServices();

    expect(await healthService.check()).toEqual({ ok: true });

    store.dbHealthy = false;
    expect(await healthService.check()).toEqual({ ok: false });
  });
});
