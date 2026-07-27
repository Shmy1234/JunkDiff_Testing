# JunkDiff PR-Agent-Inspired Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete JunkDiff's real dashboard and add PR-Agent-inspired, token-aware, validated pull-request reviews without RAG.

**Architecture:** Keep the existing TypeScript monorepo. GitHub webhooks enqueue head-SHA-scoped jobs; the protected processor prepares a bounded diff, performs deterministic analysis, calls OpenRouter once with fallback support, validates findings, publishes idempotently, and persists dashboard data.

**Tech Stack:** TypeScript, Next.js 15, React 19, Supabase, Octokit, OpenRouter, Zod, Vitest, Vercel Cron.

## Global Constraints

- No subagents, RAG, embeddings, Pinecone, LangChain, training, or Python ports.
- Preserve package boundaries and strict TypeScript.
- Never log secrets, repository code, or prompts.
- New behavior follows test-driven development.

---

### Task 1: Token-Aware Diff Preparation

**Files:**
- Create: `packages/reviewer/src/diff.ts`
- Create: `packages/reviewer/src/diff.test.ts`
- Modify: `packages/reviewer/src/types.ts`
- Modify: `packages/reviewer/src/index.ts`

**Interfaces:**
- Produces: `prepareReviewContext(files, options): PreparedReviewContext`

- [ ] Write failing tests for noisy-file filtering, valid changed lines, ranking, omission reporting, and budget enforcement.
- [ ] Run `npm test -- packages/reviewer/src/diff.test.ts` and confirm feature failures.
- [ ] Implement patch parsing, deterministic ranking, asymmetric hunk retention, and character-budget compression.
- [ ] Run the focused test and commit.

### Task 2: Structured Review Generation

**Files:**
- Modify: `packages/reviewer/src/openrouter.ts`
- Modify: `packages/reviewer/src/openrouter.test.ts`
- Modify: `.env.example`

**Interfaces:**
- Consumes: `PreparedReviewContext`
- Produces: validated `GeneratedReview` with fallback model support

- [ ] Write failing tests for prepared context, exact JSON contract, repository instructions, fallback, and finding deduplication.
- [ ] Run the focused test and confirm failures.
- [ ] Implement the structured prompt and one fallback attempt.
- [ ] Run the focused reviewer tests and commit.

### Task 3: Idempotent Processing and Publishing

**Files:**
- Modify: `packages/github/src/publish.ts`
- Modify: `packages/github/src/publish.test.ts`
- Modify: `apps/web/src/lib/reviews/process-review.ts`
- Create: `apps/web/src/lib/reviews/process-review.test.ts`
- Add: `supabase/migrations/202607270001_review_pipeline.sql`

**Interfaces:**
- Produces: stale-head rejection, retry accounting, review upsert, and deduplicated inline comments

- [ ] Write failing tests for prior inline-comment deduplication and processor state transitions.
- [ ] Run focused tests and confirm failures.
- [ ] Implement stable finding markers, existing-comment checks, retries, and review/finding replacement.
- [ ] Run focused tests and commit.

### Task 4: Onboarding and Real Dashboard

**Files:**
- Create: `apps/web/src/components/auth/repository-sync.tsx`
- Modify: `apps/web/src/app/loading/page.tsx`
- Modify: `apps/web/src/lib/data/repository.ts`
- Create: `apps/web/src/lib/data/repository.test.ts`

**Interfaces:**
- Produces: repository synchronization before dashboard navigation and real aggregate dashboard data

- [ ] Write failing tests for sync navigation and repository/review aggregation.
- [ ] Run focused tests and confirm failures.
- [ ] Implement the sync client and user-scoped Supabase data mapping.
- [ ] Run focused tests and commit.

### Task 5: Scheduling, Documentation, and Verification

**Files:**
- Create: `vercel.json`
- Modify: `README.md`
- Modify: `context/progress-tracker.md`

- [ ] Configure Vercel Cron to call the protected processor and document bearer-secret requirements.
- [ ] Run `npm test`, `npm run typecheck`, `npm run build`, and `git diff --check`.
- [ ] Review the implementation against the design, record any external verification still required, and commit.
