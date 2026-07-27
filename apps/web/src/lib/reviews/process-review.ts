import { analyzePullRequest, createOpenRouterReviewer, prepareReviewContext } from "@junkdiff/reviewer";
import { createInstallationClient, formatSummary, publishReview } from "@junkdiff/github";
import { createAdminClient } from "@/lib/supabase/admin";

type ReviewJobRow = {
  id: string;
  head_sha: string;
  attempts: number;
  pull_requests: {
    number: number;
    title: string;
    repositories: {
      installation_id: number;
      owner: string;
      name: string;
    };
  };
};

export const shouldSkipStaleJob = (jobHeadSha: string, currentHeadSha: string) =>
  jobHeadSha !== "resolve" && jobHeadSha !== currentHeadSha;

export const canAttemptJob = (attempts: number) => attempts < 3;

async function getRepositoryInstructions(
  github: Awaited<ReturnType<typeof createInstallationClient>>,
  owner: string,
  repo: string
) {
  try {
    const { data } = await github.repos.getContent({ owner, repo, path: ".github/junkdiff.yml" });
    if (!Array.isArray(data) && data.type === "file" && "content" in data && typeof data.content === "string") {
      return Buffer.from(data.content, "base64").toString("utf8").slice(0, 4000);
    }
  } catch {
    return "";
  }
  return "";
}

export async function processNextReviewJob() {
  const admin = createAdminClient();
  const { data } = await admin.from("review_jobs")
    .select("id,head_sha,attempts,pull_requests(number,title,repositories(installation_id,owner,name))")
    .in("status", ["queued", "failed"])
    .lt("attempts", 3)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const job = data as unknown as ReviewJobRow;
  if (!canAttemptJob(job.attempts)) return null;
  const attempt = job.attempts + 1;
  await admin.from("review_jobs").update({ status: "analyzing", attempts: attempt, safe_error: null, updated_at: new Date().toISOString() }).eq("id", job.id).in("status", ["queued", "failed"]);
  const pr = job.pull_requests;
  const repo = pr.repositories;
  try {
    const github = await createInstallationClient({ appId: process.env.GITHUB_APP_ID!, privateKey: process.env.GITHUB_PRIVATE_KEY!, installationId: repo.installation_id });
    const [{ data: current }, files, repositoryInstructions] = await Promise.all([
      github.pulls.get({ owner: repo.owner, repo: repo.name, pull_number: pr.number }),
      github.paginate(github.pulls.listFiles, { owner: repo.owner, repo: repo.name, pull_number: pr.number, per_page: 100 }),
      getRepositoryInstructions(github, repo.owner, repo.name)
    ]);
    if (shouldSkipStaleJob(job.head_sha, current.head.sha)) {
      await admin.from("review_jobs").update({ status: "skipped", safe_error: "A newer commit replaced this review.", updated_at: new Date().toISOString() }).eq("id", job.id);
      return { id: job.id, status: "skipped" };
    }
    const normalized = files.map(file => ({ filename: file.filename, status: file.status, additions: file.additions, deletions: file.deletions, patch: file.patch }));
    const analysis = analyzePullRequest(normalized);
    const context = prepareReviewContext(normalized, { maxCharacters: Number(process.env.REVIEW_MAX_CHARACTERS ?? 48_000) });
    const generate = createOpenRouterReviewer({
      apiKey: process.env.OPENROUTER_API_KEY!,
      model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4.1-mini",
      fallbackModel: process.env.OPENROUTER_FALLBACK_MODEL || undefined
    });
    const review = await generate({ title: current.title, description: current.body ?? "", files: normalized, analysis, context, repositoryInstructions });
    const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/repos/${repo.owner}/${repo.name}`;
    const summary = formatSummary({ summary: review.summary, riskLevel: review.riskLevel, stats: analysis, findings: review.findings.length, dashboardUrl });
    const published = await publishReview(github, { owner: repo.owner, repo: repo.name, pullNumber: pr.number, headSha: current.head.sha, summary, findings: review.findings.map(finding => ({ file: finding.file, line: finding.line, body: `**${finding.severity.toUpperCase()} · ${finding.title}**\n\n${finding.explanation}\n\n**Impact:** ${finding.impact}\n\n**Suggested action:** ${finding.suggestion}` })) });
    const { data: saved } = await admin.from("reviews").upsert({ job_id: job.id, summary: review.summary, risk_level: review.riskLevel, files_changed: analysis.filesChanged, additions: analysis.additions, deletions: analysis.deletions, tests_changed: analysis.testsChanged, signal_count: analysis.signals.length, github_summary_comment_id: published.summaryCommentId }, { onConflict: "job_id" }).select("id").single();
    if (saved) await admin.from("findings").delete().eq("review_id", saved.id);
    if (saved && review.findings.length) await admin.from("findings").insert(review.findings.map(finding => ({ review_id: saved.id, category: finding.category, severity: finding.severity, confidence: finding.confidence, file_path: finding.file, line: finding.line, title: finding.title, explanation: finding.explanation, impact: finding.impact, suggestion: finding.suggestion })));
    await admin.from("review_jobs").update({ status: "completed", updated_at: new Date().toISOString() }).eq("id", job.id);
    return { id: job.id, status: "completed" };
  } catch {
    await admin.from("review_jobs").update({ status: "failed", safe_error: "Review processing failed. Retry when provider access is available.", updated_at: new Date().toISOString() }).eq("id", job.id);
    return { id: job.id, status: "failed" };
  }
}
