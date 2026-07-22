import { describe, expect, it } from "vitest";
import { analyzePullRequest } from "./analyze";

describe("analyzePullRequest", () => {
  it("calculates statistics and flags source changes without tests", () => {
    const result = analyzePullRequest([{ filename: "src/auth.ts", status: "modified", additions: 8, deletions: 2, patch: "@@ -1 +1 @@\n+console.log(token)" }]);
    expect(result).toMatchObject({ filesChanged: 1, additions: 8, deletions: 2, sourceFiles: 1, testFiles: 0, sourceWithoutTests: true });
    expect(result.signals.some((signal) => signal.kind === "debug")).toBe(true);
  });

  it("detects high-signal risky patterns", () => {
    const result = analyzePullRequest([{ filename: "api.js", status: "modified", additions: 6, deletions: 0, patch: "+const api_key = 'sk-12345678901234567890'\n+eval(input)\n+db.query(`SELECT * FROM users WHERE id = ${id}`)\n+try { run() } catch (e) {}\n+rmSync(path, { recursive: true })" }]);
    expect(new Set(result.signals.map((signal) => signal.kind))).toEqual(new Set(["secret", "dynamic-eval", "raw-sql", "swallowed-error", "destructive"]));
  });

  it("recognizes common test file names", () => {
    const result = analyzePullRequest([{ filename: "src/auth.test.ts", status: "modified", additions: 4, deletions: 1, patch: "+expect(ok).toBe(true)" }]);
    expect(result.testsChanged).toBe(true);
    expect(result.sourceWithoutTests).toBe(false);
  });
});
