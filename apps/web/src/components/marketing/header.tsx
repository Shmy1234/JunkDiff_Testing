import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "@/components/brand";

export function MarketingHeader() {
  return <header className="absolute inset-x-0 top-0 z-20 border-b border-white/8 bg-black/20 backdrop-blur-xl"><div className="container-shell flex h-20 items-center justify-between"><span className="sm:hidden"><Brand compact /></span><span className="hidden sm:block"><Brand /></span><nav className="hidden items-center gap-8 text-sm text-white/60 md:flex"><Link href="#product" className="hover:text-white">Product</Link><Link href="#how" className="hover:text-white">How it works</Link><Link href="#security" className="hover:text-white">Security</Link></nav><div className="absolute right-4 top-[18px] flex items-center gap-3 sm:static"><Link href="/login" className="focus-ring hidden rounded-lg px-3 py-2 text-sm text-white/65 hover:text-white sm:block">Log in</Link><Link href="/login" className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--orange)] px-3 text-sm font-semibold text-black transition hover:bg-[var(--sunrise)] sm:px-4"><span className="sm:hidden">Install</span><span className="hidden sm:inline">Install on GitHub</span><ArrowUpRight size={16} /></Link></div></div></header>;
}
