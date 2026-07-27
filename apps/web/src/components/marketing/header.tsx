"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Brand } from "@/components/brand";
import { InstallLink } from "./install-link";

export function MarketingHeader() {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    let frame: number | undefined;
    const update = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        setCompact(window.scrollY > 24);
        frame = undefined;
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      data-compact={compact}
      className="sticky inset-x-0 top-0 z-20 border-b border-white/8 bg-black/70 backdrop-blur-xl"
    >
      <div className={`container-shell flex items-center justify-between transition-[height] duration-300 ${compact ? "h-16" : "h-20"}`}>
        <span className="sm:hidden"><Brand compact /></span>
        <span className="hidden sm:block"><Brand /></span>
        <nav className="hidden items-center gap-8 text-sm text-white/60 md:flex">
          <Link href="#product" className="text-link">Product</Link>
          <Link href="#how" className="text-link">How it works</Link>
          <Link href="#security" className="text-link">Security</Link>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-link focus-ring hidden rounded-lg px-3 py-2 text-sm text-white/65 sm:block">Log in</Link>
          <InstallLink compact />
        </div>
      </div>
    </header>
  );
}
