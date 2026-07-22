import { describe, expect, it } from "vitest";
import { getReviewTrigger } from "./handle-event";

const base = { action: "opened", installation: { id: 9 }, repository: { owner: { login: "acme" }, name: "web" }, pull_request: { id: 1, number: 4, draft: false, head: { sha: "abc" } } };

describe("getReviewTrigger", () => {
  it("accepts supported non-draft pull request actions", () => expect(getReviewTrigger("pull_request", base)).toMatchObject({ pullNumber: 4, headSha: "abc" }));
  it("skips drafts and unsupported actions", () => {
    expect(getReviewTrigger("pull_request", { ...base, pull_request: { ...base.pull_request, draft: true } })).toBeNull();
    expect(getReviewTrigger("pull_request", { ...base, action: "closed" })).toBeNull();
  });
  it("accepts the exact manual command on pull requests", () => expect(getReviewTrigger("issue_comment", { ...base, action: "created", issue: { number: 4, pull_request: {} }, comment: { body: "/junkdiff" } })?.manual).toBe(true));
});
