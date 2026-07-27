import Link from "next/link";
import { ArrowRight } from "lucide-react";

type InstallLinkProps = {
  compact?: boolean;
  className?: string;
};

export function InstallLink({ compact = false, className = "" }: InstallLinkProps) {
  return (
    <Link
      href="/login"
      className={`button-primary focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-6 font-semibold text-black ${compact ? "min-h-11 px-3 text-sm sm:px-4" : "min-h-12"} ${className}`}
    >
      {compact ? (
        <>
          <span className="sm:hidden">Install</span>
          <span className="hidden sm:inline">Install on GitHub</span>
        </>
      ) : (
        "Install on GitHub"
      )}
      <ArrowRight size={compact ? 16 : 18} />
    </Link>
  );
}
