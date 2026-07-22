export type ReviewTrigger = { installationId: number; owner: string; repo: string; pullNumber: number; headSha: string; manual: boolean };

export function getReviewTrigger(event: string, payload: Record<string, any>): ReviewTrigger | null {
  const installationId = payload.installation?.id;
  if (!Number.isInteger(installationId)) return null;
  if (event === "pull_request") {
    if (!["opened", "reopened", "ready_for_review", "synchronize"].includes(payload.action) || payload.pull_request?.draft) return null;
    return { installationId, owner: payload.repository.owner.login, repo: payload.repository.name, pullNumber: payload.pull_request.number, headSha: payload.pull_request.head.sha, manual: false };
  }
  if (event === "issue_comment" && payload.action === "created" && payload.issue?.pull_request && payload.comment?.body?.trim() === "/junkdiff") {
    return { installationId, owner: payload.repository.owner.login, repo: payload.repository.name, pullNumber: payload.issue.number, headSha: "resolve", manual: true };
  }
  return null;
}
