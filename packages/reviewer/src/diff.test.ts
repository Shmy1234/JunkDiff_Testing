import { describe, expect, it } from "vitest";
import { prepareReviewContext } from "./diff";

const file = (filename: string, patch: string, additions = 1) => ({
  filename,
  status: "modified",
  additions,
  deletions: 0,
  patch
});

describe("prepareReviewContext", () => {
  it("filters noisy files and reports them as omitted", () => {
    const result = prepareReviewContext([
      file("src/auth.ts", "@@ -1 +1 @@\n+secure()"),
      file("package-lock.json", "@@ -1 +1 @@\n+noise"),
      file("dist/app.js", "@@ -1 +1 @@\n+generated")
    ]);

    expect(result.files.map((item) => item.filename)).toEqual(["src/auth.ts"]);
    expect(result.omittedFiles).toEqual(["package-lock.json", "dist/app.js"]);
  });

  it("records only new-side added lines", () => {
    const result = prepareReviewContext([
      file("src/a.ts", "@@ -8,3 +8,4 @@\n same\n-old\n+new\n+next\n tail", 2)
    ]);

    expect(result.changedLines["src/a.ts"]).toEqual([9, 10]);
  });

  it("prioritizes sensitive production changes", () => {
    const result = prepareReviewContext([
      file("docs/readme.md", "@@ -1 +1 @@\n+docs"),
      file("src/view.tsx", "@@ -1 +1 @@\n+view"),
      file("src/auth/session.ts", "@@ -1 +1 @@\n+session")
    ]);

    expect(result.files[0].filename).toBe("src/auth/session.ts");
  });

  it("fits complete hunks to the budget and reports omitted files", () => {
    const patch = "@@ -1,2 +1,2 @@\n-old\n+" + "x".repeat(300) + "\n tail";
    const result = prepareReviewContext(
      [file("src/auth.ts", patch), file("src/other.ts", patch)],
      { maxCharacters: 430 }
    );

    expect(result.characters).toBeLessThanOrEqual(430);
    expect(result.files).toHaveLength(1);
    expect(result.omittedFiles).toContain("src/other.ts");
  });
});
