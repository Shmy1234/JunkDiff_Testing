import type { Octokit } from "@octokit/rest";

const marker = "<!-- junkdiff-summary -->";

type PublishClient = Pick<Octokit, "paginate" | "issues" | "pulls">;
type PublishRequest = { owner: string; repo: string; pullNumber: number; headSha: string; summary: string; findings: Array<{ file: string; line: number; body: string }> };

export function findingMarker(finding: PublishRequest["findings"][number]) {
  const value = `${finding.file}:${finding.line}:${finding.body}`;
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `<!-- junkdiff-finding:${(hash >>> 0).toString(16)} -->`;
}

export async function publishReview(client: PublishClient, input: PublishRequest) {
  const comments = await client.paginate(client.issues.listComments, { owner: input.owner, repo: input.repo, issue_number: input.pullNumber, per_page: 100 });
  const existing = comments.find((comment) => comment.body?.includes(marker));
  const body = `${marker}\n${input.summary}`;
  const summary = existing
    ? await client.issues.updateComment({ owner: input.owner, repo: input.repo, comment_id: existing.id, body })
    : await client.issues.createComment({ owner: input.owner, repo: input.repo, issue_number: input.pullNumber, body });
  const reviewComments = await client.paginate(client.pulls.listReviewComments, { owner: input.owner, repo: input.repo, pull_number: input.pullNumber, per_page: 100 });
  const inline = input.findings
    .filter((finding) => !reviewComments.some((comment) => comment.body?.includes(findingMarker(finding))))
    .slice(0, 5);
  if (inline.length) await client.pulls.createReview({ owner: input.owner, repo: input.repo, pull_number: input.pullNumber, commit_id: input.headSha, event: "COMMENT", comments: inline.map((finding) => ({ path: finding.file, line: finding.line, side: "RIGHT" as const, body: `${findingMarker(finding)}\n${finding.body}` })) });
  return { summaryCommentId: summary.data.id, inlineCount: inline.length };
}

export function formatSummary(input: { summary: string; riskLevel: string; stats: { filesChanged: number; additions: number; deletions: number; testsChanged: boolean }; findings: number; dashboardUrl?: string }) {
  return `## JunkDiff review\n\n**Risk: ${input.riskLevel.toUpperCase()}** · ${input.stats.filesChanged} files · +${input.stats.additions} / -${input.stats.deletions}\n\n${input.summary}\n\n### Checks\n- Tests changed: ${input.stats.testsChanged ? "Yes" : "No"}\n- Findings: ${input.findings}${input.dashboardUrl ? `\n\n[Open in JunkDiff](${input.dashboardUrl})` : ""}`;
}
