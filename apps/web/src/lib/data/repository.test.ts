import { describe, expect, it } from "vitest";
import { buildDashboardData, buildRepositoryData } from "./repository";

const rows = {
  repositories: [{ id: 1, owner: "junkdiff", name: "web", is_private: true, default_branch: "main", synced_at: "2026-07-27T10:00:00Z" }],
  pullRequests: [{ id: 10, repository_id: 1, number: 42, title: "Fix auth", author_login: "max", state: "open", updated_at: "2026-07-27T11:00:00Z" }],
  jobs: [{ id: "job-1", pull_request_id: 10, status: "completed", updated_at: "2026-07-27T12:00:00Z" }],
  reviews: [{ id: "review-1", job_id: "job-1", summary: "Safer auth.", risk_level: "medium", tests_changed: true, files_changed: 2, additions: 12, deletions: 3, completed_at: "2026-07-27T12:00:00Z" }],
  findings: [{ id: "finding-1", review_id: "review-1", severity: "high", title: "Missing guard", file_path: "src/auth.ts", line: 9, explanation: "Input is not checked.", suggestion: "Validate it." }]
};

describe("dashboard data mapping", () => {
  it("aggregates repositories, pull requests, reviews, and findings", () => {
    const data = buildDashboardData("JunkDiff Labs", rows);

    expect(data.repositories[0]).toMatchObject({ openPullRequests: 1, findingCount: 1, latestStatus: "completed" });
    expect(data.reviews[0]).toMatchObject({ title: "Fix auth", risk: "medium", findings: 1, testsChanged: true });
  });

  it("builds repository review details", () => {
    const detail = buildRepositoryData("junkdiff", "web", rows);

    expect(detail?.reviews[0]).toMatchObject({ summary: "Safer auth.", additions: 12, deletions: 3, filesChanged: 2 });
    expect(detail?.reviews[0].findingsList[0]).toMatchObject({ file: "src/auth.ts", line: 9 });
  });
});
