import { z } from "zod";

export type PullRequestFile = {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  patch?: string;
};

export type RiskSignal = {
  kind: "secret" | "dynamic-eval" | "raw-sql" | "swallowed-error" | "debug" | "destructive" | "sensitive-config";
  file: string;
  line?: number;
  evidence: string;
};

export type DeterministicAnalysis = {
  filesChanged: number;
  additions: number;
  deletions: number;
  sourceFiles: number;
  testFiles: number;
  testsChanged: boolean;
  sourceWithoutTests: boolean;
  languages: Record<string, number>;
  signals: RiskSignal[];
};

export const findingSchema = z.object({
  category: z.enum(["bug", "security", "regression", "performance", "maintainability", "testing"]),
  severity: z.enum(["critical", "high", "medium", "low"]),
  confidence: z.number().min(0).max(1),
  file: z.string().min(1),
  line: z.number().int().positive(),
  title: z.string().min(1).max(120),
  explanation: z.string().min(1).max(1200),
  impact: z.string().min(1).max(600),
  suggestion: z.string().min(1).max(1200)
});

export const generatedReviewSchema = z.object({
  summary: z.string().min(1).max(4000),
  riskLevel: z.enum(["low", "medium", "high", "critical"]),
  testingAssessment: z.string().min(1).max(1000),
  notableChanges: z.array(z.string().min(1).max(300)).max(8),
  findings: z.array(findingSchema).max(20)
});

export type Finding = z.infer<typeof findingSchema>;
export type GeneratedReview = z.infer<typeof generatedReviewSchema>;
