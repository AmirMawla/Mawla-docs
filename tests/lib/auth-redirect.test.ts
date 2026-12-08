import { describe, expect, it } from "vitest";
import { authConfig } from "@/auth.config";

describe("Auth.js redirect callback", () => {
  it("normalizes 0.0.0.0 container bind URLs and enforces same-origin safety", async () => {
    const redirect = authConfig.callbacks.redirect;
    expect(typeof redirect).toBe("function");

    const loginFromDocker = await redirect({
      url: "http://0.0.0.0:3000/login",
      baseUrl: "http://0.0.0.0:3000",
    });
    expect(loginFromDocker).toBe("http://localhost:3000/login");

    const relativeUrl = await redirect({
      url: "/profile",
      baseUrl: "http://0.0.0.0:3000",
    });
    expect(relativeUrl).toBe("http://localhost:3000/profile");

    const blockedExternal = await redirect({
      url: "https://evil.example.com/phish",
      baseUrl: "https://ajaia.app",
    });
    expect(blockedExternal).toBe("https://ajaia.app");
  });
});
