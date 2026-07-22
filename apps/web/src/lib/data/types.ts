export type DashboardRepository = { id: number; owner: string; name: string; private: boolean; defaultBranch: string; openPullRequests: number; findingCount: number; latestStatus: string; updatedAt: string };
export type DashboardReview = { id: string; repo: string; number: number; title: string; author: string; status: string; risk: string; findings: number; testsChanged: boolean; updatedAt: string };
export type DashboardData = { account: string; repositories: DashboardRepository[]; reviews: DashboardReview[] };

export type RepositoryDetail = DashboardRepository & { reviews: Array<DashboardReview & { summary: string; additions: number; deletions: number; filesChanged: number; findingsList: Array<{ severity: string; title: string; file: string; line: number; explanation: string; suggestion: string }> }> };
