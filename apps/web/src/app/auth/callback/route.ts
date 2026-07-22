import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/login?error=oauth", url));
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=oauth", url));
  const { data: installations } = await supabase.from("installation_members").select("installation_id").limit(1);
  if (!installations?.length) {
    const slug = process.env.GITHUB_APP_SLUG;
    if (!slug) return NextResponse.redirect(new URL("/loading?state=install-required", url));
    return NextResponse.redirect(`https://github.com/apps/${slug}/installations/new`);
  }
  return NextResponse.redirect(new URL("/loading", url));
}
