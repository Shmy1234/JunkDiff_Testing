import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createInstallationClient, syncInstallationRepositories } from "@junkdiff/github";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: member } = await supabase.from("installation_members").select("installation_id").limit(1).maybeSingle();
  if (!member) return NextResponse.json({ error: "Installation required" }, { status: 409 });
  const github = await createInstallationClient({ appId: process.env.GITHUB_APP_ID!, privateKey: process.env.GITHUB_PRIVATE_KEY!, installationId: member.installation_id });
  const repos = await syncInstallationRepositories(github);
  const admin = createAdminClient();
  await admin.from("repositories").upsert(repos.map(repo => ({ id: repo.githubId, installation_id: member.installation_id, owner: repo.owner, name: repo.name, full_name: repo.fullName, is_private: repo.private, default_branch: repo.defaultBranch, synced_at: new Date().toISOString() })));
  return NextResponse.json({ repositories: repos.length });
}
