import { beforeEach, describe, expect, it, vi } from "vitest";
import { canAttemptJob, selectIncrementalBase, shouldSkipStaleJob } from "./process-review";

const adminFrom = vi.hoisted(() => vi.fn());
const createInstallationClient = vi.hoisted(() => vi.fn());
const publishReview = vi.hoisted(() => vi.fn());
const createOpenRouterReviewer = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: adminFrom })
}));

vi.mock("@junkdiff/github", async () => {
  const actual = await vi.importActual<typeof import("@junkdiff/github")>("@junkdiff/github");
  return {
    ...actual,
    createInstallationClient,
    publishReview
  };
});

vi.mock("@junkdiff/reviewer", async () => {
  const actual = await vi.importActual<typeof import("@junkdiff/reviewer")>("@junkdiff/reviewer");
  return {
    ...actual,
    createOpenRouterReviewer
  };
});

import { processNextReviewJob } from "./process-review";

const job = {
  id: "job-1",
  head_sha: "old-head",
  attempts: 0,
  pull_request_id: 44,
  pull_requests: {
    number: 7,
    title: "Fix auth callback",
    repositories: {
      installation_id: 99,
      owner: "junkdiff",
      name: "web"
    }
  }
};

function updateBuilder() {
  return {
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockResolvedValue({ error: null })
  };
}

function reviewJobsTable(options: { queuedJob?: unknown; history?: Array<{ head_sha: string }> }) {
  const firstSelect = {
    in: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: options.queuedJob ?? null })
  };
  const historySelect = {
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: options.history ?? [] })
  };
  const table = {
    updates: [] as ReturnType<typeof updateBuilder>[],
    select: vi.fn()
      .mockReturnValueOnce(firstSelect)
      .mockReturnValueOnce(historySelect),
    update: vi.fn(function () {
      const builder = updateBuilder();
      table.updates.push(builder);
      return builder;
    })
  };
  return table;
}

function reviewsTable(savedId = "review-1") {
  return {
    upsert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: { id: savedId } })
  };
}

describe("review job guards", () => {
  it("skips a resolved job when the current head changed", () => {
    expect(shouldSkipStaleJob("old", "new")).toBe(true);
    expect(shouldSkipStaleJob("same", "same")).toBe(false);
  });

  it("allows at most three attempts", () => {
    expect(canAttemptJob(0)).toBe(true);
    expect(canAttemptJob(2)).toBe(true);
    expect(canAttemptJob(3)).toBe(false);
  });

  it("selects the newest different completed head for incremental review", () => {
    expect(selectIncrementalBase("current", ["current", "resolve", "previous", "older"])).toBe("previous");
    expect(selectIncrementalBase("current", ["current", "resolve"])).toBeUndefined();
  });
});

describe("processNextReviewJob", () => {
  beforeEach(() => {
    process.env.GITHUB_APP_ID = "123";
    process.env.GITHUB_PRIVATE_KEY = "private-key";
    process.env.OPENROUTER_API_KEY = "openrouter-key";
    process.env.OPENROUTER_MODEL = "primary-model";
    process.env.OPENROUTER_FALLBACK_MODEL = "fallback-model";
    process.env.REVIEW_MAX_CHARACTERS = "48000";
    process.env.NEXT_PUBLIC_APP_URL = "https://app.junkdiff.dev";
    adminFrom.mockReset();
    createInstallationClient.mockReset();
    publishReview.mockReset();
    createOpenRouterReviewer.mockReset();
  });

  it("marks stale jobs skipped before listing files or calling the reviewer", async () => {
    const reviewJobs = reviewJobsTable({ queuedJob: job });
    const github = {
      pulls: {
        get: vi.fn().mockResolvedValue({ data: { title: job.pull_requests.title, body: "", head: { sha: "new-head" } } }),
        listFiles: vi.fn()
      },
      repos: {
        getContent: vi.fn().mockRejectedValue(new Error("missing")),
        compareCommitsWithBasehead: vi.fn()
      },
      paginate: vi.fn()
    };
    createInstallationClient.mockResolvedValue(github);
    adminFrom.mockImplementation((table: string) => ({ review_jobs: reviewJobs })[table]);

    const result = await processNextReviewJob();

    expect(result).toEqual({ id: "job-1", status: "skipped" });
    expect(github.paginate).not.toHaveBeenCalled();
    expect(createOpenRouterReviewer).not.toHaveBeenCalled();
    expect(reviewJobs.update).toHaveBeenLastCalledWith(expect.objectContaining({
      status: "skipped",
      safe_error: "A newer commit replaced this review."
    }));
  });

  it("reviews an incremental diff, stores findings, and completes the job", async () => {
    const reviewJobs = reviewJobsTable({ queuedJob: { ...job, head_sha: "current-head" }, history: [{ head_sha: "previous-head" }] });
    const reviews = reviewsTable();
    const findings = {
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockResolvedValue({ error: null }),
      insert: vi.fn().mockResolvedValue({ error: null })
    };
    const comparedFiles = [{
      filename: "src/auth.ts",
      status: "modified",
      additions: 1,
      deletions: 0,
      patch: "@@ -1,1 +1,2 @@\n const user = getUser()\n+if (!user) throw new Error('missing')"
    }];
    const github = {
      pulls: {
        get: vi.fn().mockResolvedValue({ data: { title: job.pull_requests.title, body: "Body", head: { sha: "current-head" } } }),
        listFiles: vi.fn()
      },
      repos: {
        getContent: vi.fn().mockResolvedValue({ data: { type: "file", content: Buffer.from("Prefer auth negative-path tests.").toString("base64") } }),
        compareCommitsWithBasehead: vi.fn().mockResolvedValue({ data: { files: comparedFiles } })
      },
      paginate: vi.fn()
    };
    const review = {
      summary: "Auth path is safer.",
      riskLevel: "medium",
      testingAssessment: "Needs negative-path test.",
      notableChanges: [],
      findings: [{
        category: "bug",
        severity: "high",
        confidence: 0.91,
        file: "src/auth.ts",
        line: 2,
        title: "Missing auth guard",
        explanation: "The negative path can fail.",
        impact: "Unauthenticated access may break.",
        suggestion: "Add an explicit guard."
      }]
    };
    const generate = vi.fn().mockResolvedValue(review);
    createInstallationClient.mockResolvedValue(github);
    createOpenRouterReviewer.mockReturnValue(generate);
    publishReview.mockResolvedValue({ summaryCommentId: 700, inlineCount: 1 });
    adminFrom.mockImplementation((table: string) => ({
      review_jobs: reviewJobs,
      reviews,
      findings
    })[table]);

    const result = await processNextReviewJob();

    expect(result).toEqual({ id: "job-1", status: "completed" });
    expect(github.repos.compareCommitsWithBasehead).toHaveBeenCalledWith(expect.objectContaining({
      basehead: "previous-head...current-head"
    }));
    expect(github.paginate).not.toHaveBeenCalledWith(github.pulls.listFiles, expect.anything());
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({
      title: "Fix auth callback",
      repositoryInstructions: "Prefer auth negative-path tests."
    }));
    expect(publishReview).toHaveBeenCalledWith(github, expect.objectContaining({
      pullNumber: 7,
      headSha: "current-head"
    }));
    expect(reviews.upsert).toHaveBeenCalledWith(expect.objectContaining({
      job_id: "job-1",
      summary: "Auth path is safer.",
      github_summary_comment_id: 700
    }), { onConflict: "job_id" });
    expect(findings.insert).toHaveBeenCalledWith([expect.objectContaining({
      review_id: "review-1",
      file_path: "src/auth.ts",
      line: 2,
      title: "Missing auth guard"
    })]);
    expect(reviewJobs.update).toHaveBeenLastCalledWith(expect.objectContaining({ status: "completed" }));
  });
});
