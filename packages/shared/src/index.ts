import { z } from "zod";

export const reviewStatusSchema = z.enum([
  "queued",
  "analyzing",
  "completed",
  "skipped",
  "failed"
]);

export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

export type SafeError = {
  code: string;
  message: string;
  referenceId: string;
};
