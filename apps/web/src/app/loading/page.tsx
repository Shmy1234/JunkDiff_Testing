import { Brand } from "@/components/brand";
import { RepositorySync } from "@/components/auth/repository-sync";

export default function LoadingPage() {
  return <main className="grid min-h-screen place-items-center bg-[#050505] p-6"><div className="w-full max-w-md text-center"><div className="mb-10 flex justify-center"><Brand /></div><div className="relative mx-auto mb-8 h-20 w-20"><span className="absolute inset-0 rounded-full border border-[var(--orange)]/30" /><span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[var(--orange)]" /><span className="absolute inset-3 rounded-full bg-[radial-gradient(circle,var(--sunrise),var(--red-orange)_55%,transparent_70%)] blur-sm" /></div><h1 className="text-3xl font-medium tracking-[-.035em]">Syncing your repositories</h1><p className="mt-4 leading-7 text-white/50">We’re confirming your GitHub installation and bringing selected repositories into JunkDiff.</p><RepositorySync /></div></main>;
}
