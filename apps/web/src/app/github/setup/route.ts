import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const installationId = Number(url.searchParams.get("installation_id"));
  if (!Number.isInteger(installationId)) return NextResponse.redirect(new URL("/loading?error=installation", url));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", url));
  const admin = createAdminClient();
  await admin.from("profiles").upsert({ id: user.id, github_login: user.user_metadata.user_name ?? user.email ?? "github-user", avatar_url: user.user_metadata.avatar_url });
  await admin.from("installations").upsert({ id: installationId, account_login: user.user_metadata.user_name ?? "GitHub", account_type: "User", repository_selection: "selected" });
  await admin.from("installation_members").upsert({ installation_id: installationId, user_id: user.id });
  return NextResponse.redirect(new URL(`/loading?installation_id=${installationId}`, url));
}
