import type { DashboardData, RepositoryDetail } from "./types";

const reviews = [
  { id: "r1", repo: "junkdiff/web", number: 42, title: "Harden GitHub installation callback", author: "maya", status: "completed", risk: "medium", findings: 3, testsChanged: true, updatedAt: "12 minutes ago" },
  { id: "r2", repo: "junkdiff/api", number: 118, title: "Add team invitation roles", author: "niko", status: "analyzing", risk: "—", findings: 0, testsChanged: false, updatedAt: "2 minutes ago" },
  { id: "r3", repo: "junkdiff/web", number: 39, title: "Improve repository sync states", author: "alex", status: "completed", risk: "low", findings: 1, testsChanged: true, updatedAt: "Yesterday" }
];

export const demoDashboard: DashboardData = {
  account: "JunkDiff Labs",
  repositories: [
    { id: 1, owner: "junkdiff", name: "web", private: false, defaultBranch: "main", openPullRequests: 4, findingCount: 14, latestStatus: "completed", updatedAt: "12 minutes ago" },
    { id: 2, owner: "junkdiff", name: "api", private: true, defaultBranch: "main", openPullRequests: 2, findingCount: 8, latestStatus: "analyzing", updatedAt: "2 minutes ago" },
    { id: 3, owner: "junkdiff", name: "sdk", private: false, defaultBranch: "main", openPullRequests: 1, findingCount: 3, latestStatus: "completed", updatedAt: "3 days ago" }
  ],
  reviews
};

export const demoRepository: RepositoryDetail = {
  ...demoDashboard.repositories[0],
  reviews: reviews.filter((review) => review.repo === "junkdiff/web").map((review) => ({ ...review, summary: "This change strengthens the installation callback and prevents stale installation state from reaching the dashboard.", additions: 184, deletions: 47, filesChanged: 8, findingsList: [{ severity: "high", title: "Callback state can be reused", file: "src/app/github/setup/route.ts", line: 47, explanation: "The callback accepts state without invalidating it after use.", suggestion: "Bind state to the session and delete it immediately after a successful exchange." }, { severity: "medium", title: "Source changed without a new negative-path test", file: "src/lib/installations.ts", line: 82, explanation: "The error branch changed but the associated test only covers success.", suggestion: "Add a test for an expired or already-consumed installation state." }] }))
};
