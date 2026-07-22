import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { demoDashboard, demoRepository } from "./demo";
import type { DashboardData, RepositoryDetail } from "./types";

export async function getDashboardData(): Promise<DashboardData> {
  if (isDemoMode()) return demoDashboard;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required");
  const { data: repositories, error } = await supabase.from("repositories").select("id,owner,name,is_private,default_branch,synced_at").order("synced_at", { ascending: false });
  if (error) throw new Error("Unable to load repositories");
  return { account: user.user_metadata.user_name ?? user.email ?? "GitHub account", repositories: (repositories ?? []).map((repo) => ({ id: repo.id, owner: repo.owner, name: repo.name, private: repo.is_private, defaultBranch: repo.default_branch, openPullRequests: 0, findingCount: 0, latestStatus: "synced", updatedAt: new Date(repo.synced_at).toLocaleDateString() })), reviews: [] };
}

export async function getRepositoryData(owner: string, name: string): Promise<RepositoryDetail | null> {
  if (isDemoMode()) return owner === "junkdiff" && name === "web" ? demoRepository : null;
  const dashboard = await getDashboardData();
  const repo = dashboard.repositories.find((item) => item.owner === owner && item.name === name);
  return repo ? { ...repo, reviews: [] } : null;
}
