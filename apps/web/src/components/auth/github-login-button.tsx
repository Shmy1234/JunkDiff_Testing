"use client";
import { Github } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function GitHubLoginButton() {
  async function signIn() {
    if (process.env.NEXT_PUBLIC_JUNKDIFF_DEMO_MODE === "true") { window.location.href = "/loading"; return; }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: "read:user user:email" } });
  }
  return <button onClick={signIn} className="focus-ring flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-white px-5 font-semibold text-black transition hover:bg-[#ececec]"><Github size={20} />Continue with GitHub</button>;
}
