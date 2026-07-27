import { describe, expect, it } from "vitest";
import { canAttemptJob, selectIncrementalBase, shouldSkipStaleJob } from "./process-review";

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
