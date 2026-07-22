import Link from "next/link";

export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link href="/" className="focus-ring inline-flex items-center gap-3 rounded-lg" aria-label="JunkDiff home"><span className="grid h-9 w-9 place-items-center overflow-hidden rounded-[10px] bg-[var(--orange)]"><img src="/brand/junkdiff-mark.png" width="29" height="29" alt="" /></span>{!compact && <span className="text-lg font-semibold tracking-[-0.02em]">JunkDiff</span>}</Link>;
}
