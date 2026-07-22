import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@junkdiff/github";
import { getReviewTrigger } from "@/lib/reviews/handle-event";
import { createAdminClient } from "@/lib/supabase/admin";
import { isDemoMode } from "@/lib/env";

export async function POST(request: Request) {
  const body = await request.text();
  if (!verifyWebhookSignature(process.env.GITHUB_WEBHOOK_SECRET ?? "", body, request.headers.get("x-hub-signature-256"))) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  const delivery = request.headers.get("x-github-delivery");
  const event = request.headers.get("x-github-event") ?? "unknown";
  if (!delivery) return NextResponse.json({ error: "Missing delivery ID" }, { status: 400 });
  let payload: Record<string, any>;
  try { payload = JSON.parse(body); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const trigger = getReviewTrigger(event, payload);
  if (isDemoMode()) return NextResponse.json({ accepted: Boolean(trigger), demo: true });
  const admin = createAdminClient();
  const { error: deliveryError } = await admin.from("webhook_deliveries").insert({ id: delivery, event });
  if (deliveryError?.code === "23505") return NextResponse.json({ accepted: true, duplicate: true });
  if (deliveryError) return NextResponse.json({ error: "Unable to record delivery" }, { status: 500 });
  if (!trigger) return NextResponse.json({ accepted: false });
  const { data: repository } = await admin.from("repositories").select("id").eq("installation_id", trigger.installationId).eq("owner", trigger.owner).eq("name", trigger.repo).maybeSingle();
  if (!repository) return NextResponse.json({ accepted: false, reason: "repository-not-synced" });
  const pr = payload.pull_request ?? payload.issue;
  const { data: pullRequest, error } = await admin.from("pull_requests").upsert({ id: pr.id, repository_id: repository.id, number: trigger.pullNumber, title: pr.title, author_login: pr.user.login, head_sha: trigger.headSha, head_ref: pr.head?.ref ?? "manual", base_ref: pr.base?.ref ?? "manual", state: pr.state ?? "open", html_url: pr.html_url, updated_at: pr.updated_at ?? new Date().toISOString() }).select("id").single();
  if (error || !pullRequest) return NextResponse.json({ error: "Unable to queue review" }, { status: 500 });
  await admin.from("review_jobs").upsert({ pull_request_id: pullRequest.id, head_sha: trigger.headSha, status: "queued" }, { onConflict: "pull_request_id,head_sha" });
  return NextResponse.json({ accepted: true }, { status: 202 });
}
