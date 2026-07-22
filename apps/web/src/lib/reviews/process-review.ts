import { analyzePullRequest, createOpenRouterReviewer } from "@junkdiff/reviewer";
import { createInstallationClient, formatSummary, publishReview } from "@junkdiff/github";
import { createAdminClient } from "@/lib/supabase/admin";

export async function processNextReviewJob() {
  const admin = createAdminClient();
  const { data: job } = await admin.from("review_jobs").select("id,head_sha,pull_request_id,pull_requests(number,title,head_sha,repository_id,repositories(id,installation_id,owner,name))").eq("status", "queued").order("created_at").limit(1).maybeSingle();
  if (!job) return null;
  await admin.from("review_jobs").update({ status: "analyzing", attempts: 1, updated_at: new Date().toISOString() }).eq("id", job.id).eq("status", "queued");
  const pr: any = job.pull_requests;
  const repo: any = pr.repositories;
  try {
    const github = await createInstallationClient({ appId: process.env.GITHUB_APP_ID!, privateKey: process.env.GITHUB_PRIVATE_KEY!, installationId: repo.installation_id });
    const [{ data: current }, files] = await Promise.all([
      github.pulls.get({ owner: repo.owner, repo: repo.name, pull_number: pr.number }),
      github.paginate(github.pulls.listFiles, { owner: repo.owner, repo: repo.name, pull_number: pr.number, per_page: 100 })
    ]);
    if (current.head.sha !== job.head_sha && job.head_sha !== "resolve") { await admin.from("review_jobs").update({ status: "skipped", safe_error: "A newer commit replaced this review." }).eq("id", job.id); return { id: job.id, status: "skipped" }; }
    const normalized = files.map(file => ({ filename: file.filename, status: file.status, additions: file.additions, deletions: file.deletions, patch: file.patch }));
    const analysis = analyzePullRequest(normalized);
    const generate = createOpenRouterReviewer({ apiKey: process.env.OPENROUTER_API_KEY!, model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4.1-mini" });
    const review = await generate({ title: current.title, description: current.body ?? "", files: normalized, analysis });
    const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/repos/${repo.owner}/${repo.name}`;
    const summary = formatSummary({ summary: review.summary, riskLevel: review.riskLevel, stats: analysis, findings: review.findings.length, dashboardUrl });
    const published = await publishReview(github, { owner: repo.owner, repo: repo.name, pullNumber: pr.number, headSha: current.head.sha, summary, findings: review.findings.map(finding => ({ file: finding.file, line: finding.line, body: `**${finding.severity.toUpperCase()} · ${finding.title}**\n\n${finding.explanation}\n\n**Impact:** ${finding.impact}\n\n**Suggested action:** ${finding.suggestion}` })) });
    const { data: saved } = await admin.from("reviews").insert({ job_id: job.id, summary: review.summary, risk_level: review.riskLevel, files_changed: analysis.filesChanged, additions: analysis.additions, deletions: analysis.deletions, tests_changed: analysis.testsChanged, signal_count: analysis.signals.length, github_summary_comment_id: published.summaryCommentId }).select("id").single();
    if (saved && review.findings.length) await admin.from("findings").insert(review.findings.map(finding => ({ review_id: saved.id, category: finding.category, severity: finding.severity, confidence: finding.confidence, file_path: finding.file, line: finding.line, title: finding.title, explanation: finding.explanation, impact: finding.impact, suggestion: finding.suggestion })));
    await admin.from("review_jobs").update({ status: "completed", updated_at: new Date().toISOString() }).eq("id", job.id);
    return { id: job.id, status: "completed" };
  } catch {
    await admin.from("review_jobs").update({ status: "failed", safe_error: "Review processing failed. Retry when provider access is available.", updated_at: new Date().toISOString() }).eq("id", job.id);
    return { id: job.id, status: "failed" };
  }
}
