import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("allows an explicitly enabled demo mode without provider secrets", () => {
    expect(parseServerEnv({ JUNKDIFF_DEMO_MODE: "true" }).demoMode).toBe(true);
  });

  it("rejects missing production credentials", () => {
    expect(() => parseServerEnv({ JUNKDIFF_DEMO_MODE: "false" })).toThrow(/SUPABASE_URL/);
  });
});
