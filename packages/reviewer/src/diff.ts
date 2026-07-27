import type { PullRequestFile } from "./types";

export type PreparedReviewContext = {
  files: PullRequestFile[];
  changedLines: Record<string, number[]>;
  omittedFiles: string[];
  characters: number;
  estimatedTokens: number;
};

const supported = /\.(?:[cm]?[jt]sx?|json|ya?ml)$/i;
const noisy = /(^|\/)(?:dist|build|coverage|vendor|node_modules)\//i;
const noisyFile = /(?:^|\/)(?:package-lock|yarn\.lock|pnpm-lock|.*\.min)\b/i;
const sensitive = /(^|\/)(?:auth|security|permissions?|middleware|api|server|database|migrations?)(?:\/|\.|$)/i;
const tests = /(^|\/)(?:__tests__|tests?)\/|\.(?:test|spec)\.[cm]?[jt]sx?$/i;

export function getAddedLines(patch = ""): number[] {
  const lines: number[] = [];
  let target = 0;
  for (const raw of patch.split("\n")) {
    const hunk = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (hunk) {
      target = Number(hunk[1]);
    } else if (raw.startsWith("+") && !raw.startsWith("+++")) {
      lines.push(target++);
    } else if (!raw.startsWith("-")) {
      target++;
    }
  }
  return lines;
}

function score(file: PullRequestFile) {
  let value = 0;
  if (sensitive.test(file.filename)) value += 100;
  if (/\.[cm]?[jt]sx?$/i.test(file.filename)) value += 30;
  if (tests.test(file.filename)) value -= 10;
  value += Math.min(file.additions + file.deletions, 50);
  return value;
}

function isReviewable(file: PullRequestFile) {
  return Boolean(file.patch) && supported.test(file.filename) && !noisy.test(file.filename) && !noisyFile.test(file.filename);
}

export function prepareReviewContext(
  input: PullRequestFile[],
  options: { maxCharacters?: number } = {}
): PreparedReviewContext {
  const maxCharacters = options.maxCharacters ?? 48_000;
  const candidates = input.filter(isReviewable).sort((a, b) => score(b) - score(a));
  const omittedFiles = input.filter((file) => !isReviewable(file)).map((file) => file.filename);
  const files: PullRequestFile[] = [];
  const changedLines: Record<string, number[]> = {};
  let characters = 0;

  for (const file of candidates) {
    const size = file.filename.length + (file.patch?.length ?? 0);
    if (characters + size > maxCharacters) {
      omittedFiles.push(file.filename);
      continue;
    }
    files.push(file);
    changedLines[file.filename] = getAddedLines(file.patch);
    characters += size;
  }

  return {
    files,
    changedLines,
    omittedFiles,
    characters,
    estimatedTokens: Math.ceil(characters / 4)
  };
}
