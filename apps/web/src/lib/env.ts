import { z } from "zod";

const optionalUrl = z.string().url().optional();

const schema = z.object({
  JUNKDIFF_DEMO_MODE: z.enum(["true", "false"]).default("false"),
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  GITHUB_APP_ID: z.string().min(1).optional(),
  GITHUB_PRIVATE_KEY: z.string().min(1).optional(),
  GITHUB_WEBHOOK_SECRET: z.string().min(1).optional(),
  GITHUB_APP_SLUG: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_MODEL: z.string().min(1).default("openai/gpt-4.1-mini"),
  OPENROUTER_FALLBACK_MODEL: z.string().min(1).optional(),
  REVIEW_MAX_CHARACTERS: z.string().regex(/^\d+$/).optional(),
  JOB_PROCESSOR_SECRET: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL: optionalUrl
});

export function parseServerEnv(input: Record<string, string | undefined>) {
  const env = schema.parse(input);
  const demoMode = env.JUNKDIFF_DEMO_MODE === "true";
  if (!demoMode) {
    const required = [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
      "GITHUB_APP_ID",
      "GITHUB_PRIVATE_KEY",
      "GITHUB_WEBHOOK_SECRET",
      "GITHUB_APP_SLUG",
      "OPENROUTER_API_KEY"
    ] as const;
    const missing = required.filter((key) => !env[key]);
    if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
    if (!env.JOB_PROCESSOR_SECRET && !env.CRON_SECRET) {
      throw new Error("Missing environment variable: JOB_PROCESSOR_SECRET or CRON_SECRET");
    }
  }
  return { ...env, demoMode };
}

export function getServerEnv() {
  return parseServerEnv(process.env);
}

export const isDemoMode = () => process.env.JUNKDIFF_DEMO_MODE === "true";
