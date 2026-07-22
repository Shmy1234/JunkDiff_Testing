import { describe, expect, it } from "vitest";
import { getPostAuthDestination } from "./next-destination";

describe("getPostAuthDestination", () => {
  it("requires login before onboarding", () => expect(getPostAuthDestination({ authenticated: false, installed: false, installUrl: "https://github.com/apps/x/installations/new" })).toBe("/login"));
  it("sends new users to GitHub App installation", () => expect(getPostAuthDestination({ authenticated: true, installed: false, installUrl: "https://github.com/apps/x/installations/new" })).toContain("github.com/apps"));
  it("sends installed users through sync", () => expect(getPostAuthDestination({ authenticated: true, installed: true, installUrl: "x" })).toBe("/loading"));
});
