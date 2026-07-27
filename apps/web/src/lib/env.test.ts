import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("allows an explicitly enabled demo mode without provider secrets", () => {
    expect(parseServerEnv({ JUNKDIFF_DEMO_MODE: "true" }).demoMode).toBe(true);
  });

  it("rejects missing production credentials", () => {
    expect(() => parseServerEnv({ JUNKDIFF_DEMO_MODE: "false" })).toThrow(/SUPABASE_URL/);
  });

  it("requires at least one processor authentication secret in production", () => {
    const providers = {
      JUNKDIFF_DEMO_MODE: "false",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
      SUPABASE_SERVICE_ROLE_KEY: "service",
      GITHUB_APP_ID: "1",
      GITHUB_PRIVATE_KEY: "private",
      GITHUB_WEBHOOK_SECRET: "webhook",
      GITHUB_APP_SLUG: "junkdiff",
      OPENROUTER_API_KEY: "openrouter"
    };
    expect(() => parseServerEnv(providers)).toThrow(/JOB_PROCESSOR_SECRET|CRON_SECRET/);
    expect(parseServerEnv({ ...providers, CRON_SECRET: "cron-secret" }).demoMode).toBe(false);
  });
});
