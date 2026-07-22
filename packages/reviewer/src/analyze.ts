import type { DeterministicAnalysis, PullRequestFile, RiskSignal } from "./types";

const testPattern = /(^|\/)(__tests__\/|test\/|tests\/)|\.(test|spec)\.[cm]?[jt]sx?$/i;
const sourcePattern = /\.[cm]?[jt]sx?$/i;
const extension = (file: string) => file.split(".").pop()?.toLowerCase() ?? "other";

const rules: Array<{ kind: RiskSignal["kind"]; pattern: RegExp }> = [
  { kind: "secret", pattern: /(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{12,}["']/i },
  { kind: "dynamic-eval", pattern: /\b(?:eval|Function)\s*\(/ },
  { kind: "raw-sql", pattern: /(?:SELECT|INSERT|UPDATE|DELETE).*(?:\$\{|\+\s*\w+)/i },
  { kind: "swallowed-error", pattern: /catch\s*\([^)]*\)\s*\{\s*\}/ },
  { kind: "debug", pattern: /\b(?:console\.(?:log|debug)|debugger)\b/ },
  { kind: "destructive", pattern: /\b(?:rmSync|rmdirSync|unlinkSync)\s*\(/ }
];

function addedLines(patch = "") {
  let targetLine = 0;
  const result: Array<{ line: number; text: string }> = [];
  for (const raw of patch.split("\n")) {
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (hunk) { targetLine = Number(hunk[1]); continue; }
    if (raw.startsWith("+") && !raw.startsWith("+++")) { result.push({ line: targetLine, text: raw.slice(1) }); targetLine++; }
    else if (!raw.startsWith("-")) targetLine++;
  }
  return result;
}

export function analyzePullRequest(files: PullRequestFile[]): DeterministicAnalysis {
  const languages: Record<string, number> = {};
  const signals: RiskSignal[] = [];
  let sourceFiles = 0;
  let testFiles = 0;
  for (const file of files) {
    languages[extension(file.filename)] = (languages[extension(file.filename)] ?? 0) + 1;
    if (testPattern.test(file.filename)) testFiles++;
    else if (sourcePattern.test(file.filename)) sourceFiles++;
    if (/(^|\/)(\.env|auth|permissions?|secrets?|package(?:-lock)?\.json)/i.test(file.filename)) {
      signals.push({ kind: "sensitive-config", file: file.filename, evidence: "Sensitive configuration or dependency file changed" });
    }
    for (const added of addedLines(file.patch)) {
      for (const rule of rules) if (rule.pattern.test(added.text)) signals.push({ kind: rule.kind, file: file.filename, line: added.line || undefined, evidence: added.text.trim().slice(0, 180) });
    }
  }
  return {
    filesChanged: files.length,
    additions: files.reduce((sum, file) => sum + file.additions, 0),
    deletions: files.reduce((sum, file) => sum + file.deletions, 0),
    sourceFiles,
    testFiles,
    testsChanged: testFiles > 0,
    sourceWithoutTests: sourceFiles > 0 && testFiles === 0,
    languages,
    signals
  };
}
