import { describe, expect, it, vi } from "vitest";
import { publishReview } from "./publish";

describe("publishReview", () => {
  it("updates an existing marker summary and caps comments at five", async () => {
    const updateComment = vi.fn().mockResolvedValue({ data: { id: 7 } });
    const createReview = vi.fn();
    const client = { paginate: vi.fn().mockResolvedValue([{ id: 7, body: "<!-- junkdiff-summary --> old" }]), issues: { listComments: vi.fn(), updateComment, createComment: vi.fn().mockResolvedValue({ data: { id: 8 } }) }, pulls: { createReview } };
    await publishReview(client as never, { owner: "o", repo: "r", pullNumber: 3, headSha: "abc", summary: "new", findings: Array.from({ length: 7 }, (_, i) => ({ file: "a.ts", line: i + 1, body: `Finding ${i}` })) });
    expect(updateComment).toHaveBeenCalledWith(expect.objectContaining({ comment_id: 7 }));
    expect(createReview.mock.calls[0][0].comments).toHaveLength(5);
  });
});
