import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { Brand } from "@/components/brand";
import { GitHubLoginButton } from "@/components/auth/github-login-button";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return <main className="min-h-screen bg-[#050505] lg:grid lg:grid-cols-[1.25fr_.75fr]">
    <section className="relative hidden min-h-screen overflow-hidden border-r border-white/10 lg:flex lg:flex-col lg:justify-between p-12 xl:p-16">
      <div className="absolute inset-0 bg-[url('/art/login-horizon.png')] bg-cover bg-center opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/15 to-black/75" />
      <div className="relative"><Brand /></div>
      <div className="relative max-w-2xl pb-8"><p className="mb-5 font-mono text-xs uppercase tracking-[.25em] text-[var(--sunrise)]">Review before the merge</p><h1 className="text-5xl font-medium leading-[1.05] tracking-[-.045em] xl:text-7xl">Your pull requests deserve a second set of eyes.</h1><div className="mt-8 flex flex-wrap gap-3 text-sm text-white/75"><span className="flex items-center gap-2"><Check size={15} className="text-[var(--orange)]" />Focused AI feedback</span><span className="flex items-center gap-2"><Check size={15} className="text-[var(--orange)]" />No codebase indexing</span></div></div>
    </section>
    <section className="flex min-h-screen items-center justify-center p-6"><div className="w-full max-w-[430px]"><div className="mb-16 lg:hidden"><Brand /></div><Link href="/" className="focus-ring mb-12 inline-flex items-center gap-2 rounded text-sm text-white/55 hover:text-white"><ArrowLeft size={16} />Back home</Link><p className="mb-3 font-mono text-xs uppercase tracking-[.2em] text-[var(--orange)]">Welcome to JunkDiff</p><h2 className="text-4xl font-medium tracking-[-.04em]">Start reviewing.</h2><p className="mt-4 mb-9 leading-7 text-white/55">Sign in with GitHub. We’ll then help you install JunkDiff on all repositories or only the ones you choose.</p><GitHubLoginButton /><p className="mt-6 text-center text-xs leading-5 text-white/35">By continuing, you agree to the Terms and Privacy Policy.</p></div></section>
  </main>;
}
