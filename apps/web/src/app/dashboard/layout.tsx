import { Sidebar } from "@/components/dashboard/sidebar";
import { Brand } from "@/components/brand";

export default function DashboardLayout({ children }: { children: React.ReactNode }) { return <div className="min-h-screen bg-[#050505] lg:flex"><Sidebar /><header className="flex h-16 items-center border-b border-white/8 px-5 lg:hidden"><Brand /></header><main className="min-w-0 flex-1">{children}</main></div>; }
