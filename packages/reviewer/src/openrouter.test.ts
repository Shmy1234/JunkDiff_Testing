import { describe, expect, it } from "vitest";
import { buildReviewPrompt, sanitizeReview } from "./openrouter";

const files = [{ filename: "src/a.ts", status: "modified", additions: 2, deletions: 0, patch: "@@ -0,0 +1,2 @@\n+const a = 1\n+return a" }];

describe("review output", () => {
  it("bounds prompt size", () => {
    const prompt = buildReviewPrompt({ title: "x", description: "y", files: [{ ...files[0], patch: "+x".repeat(100000) }], analysis: { filesChanged: 1, additions: 1, deletions: 0, sourceFiles: 1, testFiles: 0, testsChanged: false, sourceWithoutTests: true, languages: { ts: 1 }, signals: [] } });
    expect(prompt.length).toBeLessThanOrEqual(60000);
  });

  it("keeps unique high-confidence findings on added lines and caps at five", () => {
    const findings = Array.from({ length: 8 }, (_, i) => ({ category: "bug" as const, severity: "medium" as const, confidence: .9, file: "src/a.ts", line: i < 2 ? 1 : 2, title: i < 2 ? "Duplicate" : `Issue ${i}`, explanation: "Explanation", impact: "Impact", suggestion: "Suggestion" }));
    const result = sanitizeReview({ summary: "Summary", riskLevel: "medium", testingAssessment: "Tests missing", notableChanges: [], findings }, files);
    expect(result.findings).toHaveLength(5);
    expect(result.findings.filter((finding) => finding.title === "Duplicate")).toHaveLength(1);
  });
});
