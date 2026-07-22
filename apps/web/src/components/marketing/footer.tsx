import Link from "next/link";
import { Brand } from "@/components/brand";

export function Footer() { return <footer className="border-t border-white/8 py-12"><div className="container-shell flex flex-col justify-between gap-8 md:flex-row md:items-center"><Brand /><div className="flex flex-wrap gap-6 text-sm text-white/45"><Link href="#product">Product</Link><Link href="#security">Security</Link><Link href="/login">Log in</Link><span>Privacy</span><span>Terms</span></div><p className="text-xs text-white/30">© 2026 JunkDiff</p></div></footer>; }
