import { isDemoMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { demoDashboard, demoRepository } from "./demo";
import type { DashboardData, DashboardReview, RepositoryDetail } from "./types";

type RepositoryRow = { id: number; owner: string; name: string; is_private: boolean; default_branch: string; synced_at: string };
type PullRequestRow = { id: number; repository_id: number; number: number; title: string; author_login: string; state: string; updated_at: string };
type JobRow = { id: string; pull_request_id: number; status: string; updated_at: string };
type ReviewRow = { id: string; job_id: string; summary: string; risk_level: string; tests_changed: boolean; files_changed: number; additions: number; deletions: number; completed_at: string };
type FindingRow = { id: string; review_id: string; severity: string; title: string; file_path: string; line: number; explanation: string; suggestion: string };

export type DashboardRows = {
  repositories: RepositoryRow[];
  pullRequests: PullRequestRow[];
  jobs: JobRow[];
  reviews: ReviewRow[];
  findings: FindingRow[];
};

const displayDate = (value: string) => new Date(value).toLocaleDateString();

function indexes(rows: DashboardRows) {
  const repositories = new Map(rows.repositories.map((row) => [row.id, row]));
  const pullRequests = new Map(rows.pullRequests.map((row) => [row.id, row]));
  const jobs = new Map(rows.jobs.map((row) => [row.id, row]));
  const reviewsByJob = new Map(rows.reviews.map((row) => [row.job_id, row]));
  const findingsByReview = new Map<string, FindingRow[]>();
  for (const finding of rows.findings) {
    findingsByReview.set(finding.review_id, [...(findingsByReview.get(finding.review_id) ?? []), finding]);
  }
  return { repositories, pullRequests, jobs, reviewsByJob, findingsByReview };
}

function toDashboardReview(job: JobRow, rows: DashboardRows): DashboardReview | null {
  const maps = indexes(rows);
  const pullRequest = maps.pullRequests.get(job.pull_request_id);
  if (!pullRequest) return null;
  const repository = maps.repositories.get(pullRequest.repository_id);
  if (!repository) return null;
  const review = maps.reviewsByJob.get(job.id);
  return {
    id: review?.id ?? job.id,
    repo: `${repository.owner}/${repository.name}`,
    number: pullRequest.number,
    title: pullRequest.title,
    author: pullRequest.author_login,
    status: job.status,
    risk: review?.risk_level ?? "—",
    findings: review ? (maps.findingsByReview.get(review.id)?.length ?? 0) : 0,
    testsChanged: review?.tests_changed ?? false,
    updatedAt: displayDate(review?.completed_at ?? job.updated_at)
  };
}

export function buildDashboardData(account: string, rows: DashboardRows): DashboardData {
  const maps = indexes(rows);
  const jobsNewestFirst = [...rows.jobs].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
  const latestJobByPullRequest = new Map<number, JobRow>();
  for (const job of jobsNewestFirst) {
    if (!latestJobByPullRequest.has(job.pull_request_id)) latestJobByPullRequest.set(job.pull_request_id, job);
  }

  const repositories = rows.repositories.map((repository) => {
    const pullRequests = rows.pullRequests.filter((pullRequest) => pullRequest.repository_id === repository.id);
    const pullRequestIds = new Set(pullRequests.map((pullRequest) => pullRequest.id));
    const repositoryJobs = jobsNewestFirst.filter((job) => pullRequestIds.has(job.pull_request_id));
    const reviewIds = new Set(repositoryJobs.map((job) => maps.reviewsByJob.get(job.id)?.id).filter((id): id is string => Boolean(id)));
    return {
      id: repository.id,
      owner: repository.owner,
      name: repository.name,
      private: repository.is_private,
      defaultBranch: repository.default_branch,
      openPullRequests: pullRequests.filter((pullRequest) => pullRequest.state === "open").length,
      findingCount: rows.findings.filter((finding) => reviewIds.has(finding.review_id)).length,
      latestStatus: repositoryJobs[0]?.status ?? "synced",
      updatedAt: displayDate(repositoryJobs[0]?.updated_at ?? repository.synced_at)
    };
  });

  const reviews = [...latestJobByPullRequest.values()]
    .map((job) => toDashboardReview(job, rows))
    .filter((review): review is DashboardReview => Boolean(review));
  return { account, repositories, reviews };
}

export function buildRepositoryData(owner: string, name: string, rows: DashboardRows): RepositoryDetail | null {
  const dashboard = buildDashboardData("", rows);
  const repository = dashboard.repositories.find((item) => item.owner === owner && item.name === name);
  const repositoryRow = rows.repositories.find((item) => item.owner === owner && item.name === name);
  if (!repository || !repositoryRow) return null;
  const maps = indexes(rows);
  const pullRequestIds = new Set(rows.pullRequests.filter((pullRequest) => pullRequest.repository_id === repositoryRow.id).map((pullRequest) => pullRequest.id));
  const reviews = rows.jobs
    .filter((job) => pullRequestIds.has(job.pull_request_id))
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
    .map((job) => {
      const base = toDashboardReview(job, rows);
      const review = maps.reviewsByJob.get(job.id);
      if (!base) return null;
      return {
        ...base,
        summary: review?.summary ?? `Review ${job.status}.`,
        additions: review?.additions ?? 0,
        deletions: review?.deletions ?? 0,
        filesChanged: review?.files_changed ?? 0,
        findingsList: (review ? maps.findingsByReview.get(review.id) ?? [] : []).map((finding) => ({
          severity: finding.severity,
          title: finding.title,
          file: finding.file_path,
          line: finding.line,
          explanation: finding.explanation,
          suggestion: finding.suggestion
        }))
      };
    })
    .filter((review): review is NonNullable<typeof review> => Boolean(review));
  return { ...repository, reviews };
}

async function loadAuthenticatedRows() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Authentication required");

  const repositoryResult = await supabase.from("repositories").select("id,owner,name,is_private,default_branch,synced_at").order("synced_at", { ascending: false });
  if (repositoryResult.error) throw new Error("Unable to load repositories");
  const repositories = (repositoryResult.data ?? []) as RepositoryRow[];
  const repositoryIds = repositories.map((row) => row.id);

  const pullRequestResult = repositoryIds.length
    ? await supabase.from("pull_requests").select("id,repository_id,number,title,author_login,state,updated_at").in("repository_id", repositoryIds)
    : { data: [], error: null };
  if (pullRequestResult.error) throw new Error("Unable to load pull requests");
  const pullRequests = (pullRequestResult.data ?? []) as PullRequestRow[];
  const pullRequestIds = pullRequests.map((row) => row.id);

  const jobResult = pullRequestIds.length
    ? await supabase.from("review_jobs").select("id,pull_request_id,status,updated_at").in("pull_request_id", pullRequestIds)
    : { data: [], error: null };
  if (jobResult.error) throw new Error("Unable to load review jobs");
  const jobs = (jobResult.data ?? []) as JobRow[];
  const jobIds = jobs.map((row) => row.id);

  const reviewResult = jobIds.length
    ? await supabase.from("reviews").select("id,job_id,summary,risk_level,tests_changed,files_changed,additions,deletions,completed_at").in("job_id", jobIds)
    : { data: [], error: null };
  if (reviewResult.error) throw new Error("Unable to load reviews");
  const reviews = (reviewResult.data ?? []) as ReviewRow[];
  const reviewIds = reviews.map((row) => row.id);

  const findingResult = reviewIds.length
    ? await supabase.from("findings").select("id,review_id,severity,title,file_path,line,explanation,suggestion").in("review_id", reviewIds)
    : { data: [], error: null };
  if (findingResult.error) throw new Error("Unable to load findings");

  return {
    account: user.user_metadata.user_name ?? user.email ?? "GitHub account",
    rows: { repositories, pullRequests, jobs, reviews, findings: (findingResult.data ?? []) as FindingRow[] }
  };
}

export async function getDashboardData(): Promise<DashboardData> {
  if (isDemoMode()) return demoDashboard;
  const { account, rows } = await loadAuthenticatedRows();
  return buildDashboardData(account, rows);
}

export async function getRepositoryData(owner: string, name: string): Promise<RepositoryDetail | null> {
  if (isDemoMode()) return owner === "junkdiff" && name === "web" ? demoRepository : null;
  const { rows } = await loadAuthenticatedRows();
  return buildRepositoryData(owner, name, rows);
}
