import { generatedReviewSchema, type DeterministicAnalysis, type GeneratedReview, type PullRequestFile } from "./types";

type PromptInput = { title: string; description: string; files: PullRequestFile[]; analysis: DeterministicAnalysis };

export function buildReviewPrompt(input: PromptInput) {
  const compact = input.files.map((file) => ({ path: file.filename, additions: file.additions, deletions: file.deletions, patch: file.patch?.slice(0, 12000) }));
  return `Review this pull request. Focus on concrete correctness, security, regression, performance, maintainability, and testing issues. Return only JSON matching the supplied schema. Do not comment on unchanged lines.\n${JSON.stringify({ title: input.title, description: input.description.slice(0, 4000), deterministicAnalysis: input.analysis, files: compact }).slice(0, 59600)}`.slice(0, 60000);
}

function addedLineSet(patch = "") {
  const lines = new Set<number>();
  let line = 0;
  for (const raw of patch.split("\n")) {
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (hunk) { line = Number(hunk[1]); continue; }
    if (raw.startsWith("+") && !raw.startsWith("+++")) { lines.add(line); line++; }
    else if (!raw.startsWith("-")) line++;
  }
  return lines;
}

export function sanitizeReview(raw: unknown, files: PullRequestFile[]): GeneratedReview {
  const review = generatedReviewSchema.parse(raw);
  const valid = new Map(files.map((file) => [file.filename, addedLineSet(file.patch)]));
  const seen = new Set<string>();
  const findings = review.findings.filter((finding) => {
    const key = `${finding.file}:${finding.line}:${finding.title.toLowerCase()}`;
    if (finding.confidence < .75 || !valid.get(finding.file)?.has(finding.line) || seen.has(key)) return false;
    seen.add(key); return true;
  }).slice(0, 5);
  return { ...review, findings };
}

export function createOpenRouterReviewer(config: { apiKey: string; model: string; fetch?: typeof globalThis.fetch }) {
  const request = config.fetch ?? globalThis.fetch;
  return async (input: PromptInput) => {
    const response = await request("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: config.model, response_format: { type: "json_object" }, messages: [{ role: "system", content: "You are JunkDiff, a precise pull request reviewer." }, { role: "user", content: buildReviewPrompt(input) }] })
    });
    if (!response.ok) throw new Error(`OpenRouter request failed (${response.status})`);
    const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = body.choices?.[0]?.message?.content;
    if (!content) throw new Error("OpenRouter returned no review");
    return sanitizeReview(JSON.parse(content), input.files);
  };
}
