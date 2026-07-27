import { describe, expect, it, vi } from "vitest";
import { findingMarker, publishReview } from "./publish";

describe("publishReview", () => {
  it("updates an existing marker summary and caps comments at five", async () => {
    const updateComment = vi.fn().mockResolvedValue({ data: { id: 7 } });
    const createReview = vi.fn();
    const client = {
      paginate: vi.fn()
        .mockResolvedValueOnce([{ id: 7, body: "<!-- junkdiff-summary --> old" }])
        .mockResolvedValueOnce([]),
      issues: { listComments: vi.fn(), updateComment, createComment: vi.fn().mockResolvedValue({ data: { id: 8 } }) },
      pulls: { listReviewComments: vi.fn(), createReview }
    };
    await publishReview(client as never, { owner: "o", repo: "r", pullNumber: 3, headSha: "abc", summary: "new", findings: Array.from({ length: 7 }, (_, i) => ({ file: "a.ts", line: i + 1, body: `Finding ${i}` })) });
    expect(updateComment).toHaveBeenCalledWith(expect.objectContaining({ comment_id: 7 }));
    expect(createReview.mock.calls[0][0].comments).toHaveLength(5);
  });

  it("does not republish a finding with an existing stable marker", async () => {
    const existing = findingMarker({ file: "a.ts", line: 4, body: "Repeated issue" });
    const createReview = vi.fn();
    const client = {
      paginate: vi.fn()
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ body: `${existing}\nold body` }]),
      issues: { listComments: vi.fn(), updateComment: vi.fn(), createComment: vi.fn().mockResolvedValue({ data: { id: 8 } }) },
      pulls: { listReviewComments: vi.fn(), createReview }
    };

    await publishReview(client as never, {
      owner: "o",
      repo: "r",
      pullNumber: 3,
      headSha: "abc",
      summary: "new",
      findings: [
        { file: "a.ts", line: 4, body: "Repeated issue" },
        { file: "b.ts", line: 8, body: "New issue" }
      ]
    });

    expect(createReview.mock.calls[0][0].comments).toHaveLength(1);
    expect(createReview.mock.calls[0][0].comments[0].body).toContain("junkdiff-finding");
  });
});
