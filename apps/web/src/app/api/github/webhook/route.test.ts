import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const adminFrom = vi.hoisted(() => vi.fn());
const isDemoMode = vi.hoisted(() => vi.fn(() => false));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: adminFrom })
}));

vi.mock("@/lib/env", () => ({
  isDemoMode
}));

import { POST } from "./route";

const secret = "webhook-secret";

function signedRequest(body: Record<string, unknown>, overrides: { delivery?: string; event?: string; signature?: string } = {}) {
  const text = JSON.stringify(body);
  const signature = overrides.signature ?? `sha256=${createHmac("sha256", secret).update(text).digest("hex")}`;
  return new Request("http://localhost/api/github/webhook", {
    method: "POST",
    headers: {
      "x-hub-signature-256": signature,
      "x-github-delivery": overrides.delivery ?? "delivery-1",
      "x-github-event": overrides.event ?? "pull_request"
    },
    body: text
  });
}

function pullRequestPayload() {
  return {
    action: "opened",
    installation: { id: 99 },
    repository: { owner: { login: "junkdiff" }, name: "web" },
    pull_request: {
      id: 42,
      number: 7,
      title: "Fix auth callback",
      user: { login: "alex" },
      draft: false,
      head: { sha: "abc123", ref: "feature/auth" },
      base: { ref: "main" },
      state: "open",
      html_url: "https://github.com/junkdiff/web/pull/7",
      updated_at: "2026-07-27T12:00:00Z"
    }
  };
}

describe("GitHub webhook route", () => {
  beforeEach(() => {
    process.env.GITHUB_WEBHOOK_SECRET = secret;
    adminFrom.mockReset();
    isDemoMode.mockReset();
    isDemoMode.mockReturnValue(false);
  });

  it("rejects unsigned webhook bodies before writing deliveries", async () => {
    const response = await POST(signedRequest(pullRequestPayload(), { signature: "sha256=bad" }));

    expect(response.status).toBe(401);
    expect(adminFrom).not.toHaveBeenCalled();
  });

  it("records a pull request delivery and queues one review job for the synced repository", async () => {
    const webhookDeliveries = { insert: vi.fn().mockResolvedValue({ error: null }) };
    const repositories = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { id: 12 } })
    };
    const pullRequests = {
      upsert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { id: 34 }, error: null })
    };
    const reviewJobs = { upsert: vi.fn().mockResolvedValue({ error: null }) };
    adminFrom.mockImplementation((table: string) => ({
      webhook_deliveries: webhookDeliveries,
      repositories,
      pull_requests: pullRequests,
      review_jobs: reviewJobs
    })[table]);

    const response = await POST(signedRequest(pullRequestPayload()));

    expect(response.status).toBe(202);
    expect(webhookDeliveries.insert).toHaveBeenCalledWith({ id: "delivery-1", event: "pull_request" });
    expect(pullRequests.upsert).toHaveBeenCalledWith(expect.objectContaining({
      id: 42,
      repository_id: 12,
      number: 7,
      head_sha: "abc123"
    }));
    expect(reviewJobs.upsert).toHaveBeenCalledWith(
      { pull_request_id: 34, head_sha: "abc123", status: "queued" },
      { onConflict: "pull_request_id,head_sha" }
    );
  });

  it("treats duplicate delivery ids as already accepted without queueing another job", async () => {
    const webhookDeliveries = { insert: vi.fn().mockResolvedValue({ error: { code: "23505" } }) };
    adminFrom.mockImplementation((table: string) => ({ webhook_deliveries: webhookDeliveries })[table]);

    const response = await POST(signedRequest(pullRequestPayload()));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ accepted: true, duplicate: true });
    expect(adminFrom).toHaveBeenCalledTimes(1);
  });
});
