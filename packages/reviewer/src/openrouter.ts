import { generatedReviewSchema, type DeterministicAnalysis, type GeneratedReview, type PullRequestFile } from "./types";
import { prepareReviewContext, type PreparedReviewContext } from "./diff";

type PromptInput = {
  title: string;
  description: string;
  files: PullRequestFile[];
  analysis: DeterministicAnalysis;
  context?: PreparedReviewContext;
  repositoryInstructions?: string;
};

export function buildReviewPrompt(input: PromptInput) {
  const context = input.context ?? prepareReviewContext(input.files);
  const files = context.files.map((file) => ({
    path: file.filename,
    additions: file.additions,
    deletions: file.deletions,
    patch: file.patch
  }));
  const outputContract = {
    summary: "string",
    riskLevel: "low | medium | high | critical",
    testingAssessment: "string",
    notableChanges: ["string"],
    findings: [{
      category: "bug | security | regression | performance | maintainability | testing",
      severity: "critical | high | medium | low",
      confidence: "number 0..1",
      file: "changed file path",
      line: "added line number",
      title: "string",
      explanation: "string",
      impact: "string",
      suggestion: "string"
    }]
  };
  const payload = {
    title: input.title,
    description: input.description.slice(0, 4000),
    repositoryInstructions: input.repositoryInstructions?.slice(0, 4000) ?? "",
    deterministicAnalysis: input.analysis,
    omittedFiles: context.omittedFiles,
    files,
    outputContract
  };
  const instruction = "Review only issues introduced by this pull request. Report concrete correctness, security, regression, performance, maintainability, and testing problems. Return only one JSON object matching outputContract. Findings must reference added lines shown in the patches. Prefer no finding over speculation.";
  return `${instruction}\n${JSON.stringify(payload)}`.slice(0, 60000);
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

export function createOpenRouterReviewer(config: { apiKey: string; model: string; fallbackModel?: string; fetch?: typeof globalThis.fetch }) {
  const request = config.fetch ?? globalThis.fetch;
  const generate = async (input: PromptInput, model: string) => {
    const response = await request("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, response_format: { type: "json_object" }, messages: [{ role: "system", content: "You are JunkDiff, a precise pull request reviewer." }, { role: "user", content: buildReviewPrompt(input) }] })
    });
    if (!response.ok) throw new Error(`OpenRouter request failed (${response.status})`);
    const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = body.choices?.[0]?.message?.content;
    if (!content) throw new Error("OpenRouter returned no review");
    return sanitizeReview(JSON.parse(content), input.files);
  };
  return async (input: PromptInput) => {
    try {
      return await generate(input, config.model);
    } catch (error) {
      if (!config.fallbackModel || config.fallbackModel === config.model) throw error;
      return generate(input, config.fallbackModel);
    }
  };
}
