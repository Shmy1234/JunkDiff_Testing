import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/reviews/process-review", () => ({
  processNextReviewJob: vi.fn().mockResolvedValue({ id: "job-1", status: "completed" })
}));

import { GET, POST } from "./route";

describe("job processor route", () => {
  beforeEach(() => {
    process.env.CRON_SECRET = "cron-secret";
    process.env.JOB_PROCESSOR_SECRET = "job-secret";
  });

  it("accepts Vercel Cron GET authentication", async () => {
    const response = await GET(new Request("http://localhost/api/jobs/process", {
      headers: { authorization: "Bearer cron-secret" }
    }));
    expect(response.status).toBe(200);
  });

  it("preserves manual POST authentication", async () => {
    const response = await POST(new Request("http://localhost/api/jobs/process", {
      method: "POST",
      headers: { authorization: "Bearer job-secret" }
    }));
    expect(response.status).toBe(200);
  });

  it("rejects an unknown token", async () => {
    const response = await GET(new Request("http://localhost/api/jobs/process", {
      headers: { authorization: "Bearer wrong" }
    }));
    expect(response.status).toBe(401);
  });
});
