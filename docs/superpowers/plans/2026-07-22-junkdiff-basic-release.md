# JunkDiff Basic Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working JunkDiff prototype with a polished dark website, GitHub-only Supabase authentication, GitHub App installation and repository synchronization, deterministic PR analysis, direct OpenRouter reviews, GitHub publishing, and repository-scoped review dashboards.

**Architecture:** Use an npm-workspace monorepo with a Next.js App Router application and focused shared packages for GitHub and reviewer behavior. Supabase persists tenant-scoped product data; webhook intake is fast and idempotent, while a protected processing endpoint handles queued reviews in the basic deployment. External services are represented by typed adapters so core analysis remains testable without credentials.

**Tech Stack:** Next.js 15, React 19, strict TypeScript, Tailwind CSS 4, Supabase SSR/PostgreSQL/RLS, Octokit, Zod, Vitest, OpenRouter HTTP API, GPT image generation.

## Global Constraints

- Do not add RAG, embeddings, Pinecone, codebase indexing, model training, or a custom ML pipeline.
- GitHub OAuth is the only login method; users without an active GitHub App installation are redirected to the JunkDiff installation URL.
- Automatic reviews cover opened, reopened, ready-for-review, and synchronized non-draft PRs; `/junkdiff` is the manual trigger.
- Publish one replaceable summary and no more than five high-confidence inline findings on valid changed lines.
- Never log credentials, repository source, raw prompts, or model input.
- Preserve existing unrelated working-tree changes.
- Use the supplied black trash/code mark as the source logo and favicon, presented on an orange or light plate on dark surfaces.
- The UI palette is black, white, `#ff5a1f`, `#e43d18`, and `#ffb15c`, with original sunrise artwork.

---

### Task 1: Monorepo and application foundation

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/next.config.ts`
- Create: `apps/web/postcss.config.mjs`
- Create: `apps/web/src/app/layout.tsx`
- Create: `apps/web/src/app/globals.css`
- Create: `apps/web/src/lib/env.ts`
- Create: `packages/shared/package.json`
- Create: `packages/shared/src/index.ts`
- Create: `packages/github/package.json`
- Create: `packages/reviewer/package.json`

**Interfaces:**
- Produces: npm workspace scripts `dev`, `build`, `test`, `typecheck`; validated `publicEnv` and `serverEnv`; workspace imports `@junkdiff/shared`, `@junkdiff/github`, and `@junkdiff/reviewer`.

- [ ] Write a failing environment-schema test that rejects missing required server configuration and permits explicit demo mode.
- [ ] Run `npm test -- apps/web/src/lib/env.test.ts` and confirm failure because the module is absent.
- [ ] Create the workspace manifests, Next.js shell, strict TypeScript configuration, test configuration, and environment schemas.
- [ ] Install the declared dependencies with npm and run the environment test until it passes.
- [ ] Run `npm run typecheck` and resolve foundation errors.

### Task 2: Reviewer domain and deterministic analysis

**Files:**
- Create: `packages/reviewer/src/types.ts`
- Create: `packages/reviewer/src/analyze.ts`
- Create: `packages/reviewer/src/analyze.test.ts`
- Create: `packages/reviewer/src/openrouter.ts`
- Create: `packages/reviewer/src/openrouter.test.ts`
- Create: `packages/reviewer/src/validate.ts`
- Create: `packages/reviewer/src/index.ts`

**Interfaces:**
- Consumes: shared Zod and result helpers.
- Produces: `analyzePullRequest(files: PullRequestFile[]): DeterministicAnalysis`; `createOpenRouterReviewer(config): ReviewGenerator`; `sanitizeReview(review, files): GeneratedReview`.

- [ ] Write failing tests for file totals, source-without-test detection, secret-like values, dynamic evaluation, raw SQL construction, swallowed exceptions, debugging calls, and destructive-operation signals.
- [ ] Run the reviewer test file and confirm failures because analysis is absent.
- [ ] Implement pure deterministic analysis with typed, evidence-carrying signals.
- [ ] Run the analysis tests and confirm they pass.
- [ ] Write failing tests for bounded prompt construction, strict structured OpenRouter output, confidence filtering, finding deduplication, valid changed-line mapping, and the five-comment cap.
- [ ] Implement the OpenRouter adapter and validation pipeline, then run the full reviewer suite.

### Task 3: GitHub verification, authentication, and publishing adapters

**Files:**
- Create: `packages/github/src/webhooks.ts`
- Create: `packages/github/src/webhooks.test.ts`
- Create: `packages/github/src/app-auth.ts`
- Create: `packages/github/src/client.ts`
- Create: `packages/github/src/publish.ts`
- Create: `packages/github/src/publish.test.ts`
- Create: `packages/github/src/index.ts`

**Interfaces:**
- Produces: `verifyWebhookSignature(secret, body, signature): boolean`; `createInstallationClient(installationId): GitHubClient`; `syncInstallationRepositories(client): RepositoryInput[]`; `publishReview(client, request): PublishResult`.

- [ ] Write and run failing signature tests for valid, invalid, missing, and malformed `sha256` signatures.
- [ ] Implement constant-time HMAC webhook verification and pass the tests.
- [ ] Write and run failing publishing tests proving one marker-based summary is updated and inline comments are capped and pinned to the head SHA.
- [ ] Implement typed Octokit adapters and marker-based publishing; pass the GitHub package tests.

### Task 4: Supabase schema and access policies

**Files:**
- Create: `supabase/migrations/202607220001_initial_schema.sql`
- Create: `supabase/seed.sql`
- Create: `apps/web/src/lib/supabase/client.ts`
- Create: `apps/web/src/lib/supabase/server.ts`
- Create: `apps/web/src/lib/supabase/admin.ts`
- Create: `apps/web/src/lib/data/types.ts`
- Create: `apps/web/src/lib/data/demo.ts`
- Create: `apps/web/src/lib/data/repository.ts`
- Create: `apps/web/src/lib/data/repository.test.ts`

**Interfaces:**
- Produces: tenant-scoped tables for profiles, installations, members, repositories, pull requests, deliveries, review jobs, reviews, and findings; `getDashboardData(userId)` and `getRepositoryData(userId, owner, name)` with demo fallbacks only when demo mode is explicit.

- [ ] Write a failing repository test that rejects data outside the user's installation and returns repository-scoped review data.
- [ ] Create normalized SQL tables, unique idempotency constraints, indexes, timestamp triggers, and RLS policies based on installation membership.
- [ ] Implement browser/server/admin Supabase factories and tenant-scoped repository functions.
- [ ] Run repository tests and inspect SQL for every public table having RLS enabled.

### Task 5: Authentication and GitHub installation onboarding

**Files:**
- Create: `apps/web/src/app/login/page.tsx`
- Create: `apps/web/src/components/auth/github-login-button.tsx`
- Create: `apps/web/src/app/auth/callback/route.ts`
- Create: `apps/web/src/app/github/setup/route.ts`
- Create: `apps/web/src/app/loading/page.tsx`
- Create: `apps/web/src/components/auth/sync-installation.tsx`
- Create: `apps/web/src/app/api/installations/sync/route.ts`
- Create: `apps/web/src/lib/auth/next-destination.ts`
- Create: `apps/web/src/lib/auth/next-destination.test.ts`

**Interfaces:**
- Produces: `getPostAuthDestination({installationId, installUrl}): string`; OAuth callback and installation linking routes; sync endpoint and loading-state UI.

- [ ] Write and run failing redirect tests proving unauthenticated users go to login, authenticated uninstalled users go to the GitHub App URL, and installed users go through `/loading`.
- [ ] Implement Supabase GitHub login, secure `next` handling, callback exchange, installation callback, and repository sync.
- [ ] Run auth tests and manually inspect that no service key enters client components.

### Task 6: Original brand assets and marketing website

**Files:**
- Create: `apps/web/public/brand/junkdiff-mark.png`
- Create: `apps/web/public/brand/favicon.png`
- Create: `apps/web/public/art/sunrise-hero.webp`
- Create: `apps/web/public/art/login-horizon.webp`
- Create: `apps/web/src/components/marketing/header.tsx`
- Create: `apps/web/src/components/marketing/review-preview.tsx`
- Create: `apps/web/src/components/marketing/footer.tsx`
- Create: `apps/web/src/app/page.tsx`
- Create: `apps/web/src/app/page.test.tsx`

**Interfaces:**
- Produces: responsive company-style home page, real HTML review preview, and original raster artwork saved in the application.

- [ ] Write a failing page test for the outcome headline, install CTA, sample-review CTA, product proof, workflow, security, and final CTA.
- [ ] Generate a wide abstract sunrise/code-geometry hero and login-horizon image using the image-generation skill; inspect them and copy final assets into `public/art`.
- [ ] Extract the supplied black trash/code mark into the project and generate favicon derivatives without changing its core artwork.
- [ ] Implement navigation, hero, product proof, benefit narrative, security section, final CTA, footer, and responsive visual styling.
- [ ] Run the page test and accessibility-focused static checks.

### Task 7: Dashboard and repository feedback pages

**Files:**
- Create: `apps/web/src/app/dashboard/layout.tsx`
- Create: `apps/web/src/components/dashboard/sidebar.tsx`
- Create: `apps/web/src/components/dashboard/stat-card.tsx`
- Create: `apps/web/src/components/dashboard/status-badge.tsx`
- Create: `apps/web/src/components/dashboard/repository-table.tsx`
- Create: `apps/web/src/components/dashboard/review-list.tsx`
- Create: `apps/web/src/app/dashboard/page.tsx`
- Create: `apps/web/src/app/dashboard/repos/[owner]/[repo]/page.tsx`
- Create: `apps/web/src/app/dashboard/dashboard.test.tsx`

**Interfaces:**
- Consumes: `getDashboardData` and `getRepositoryData`.
- Produces: protected dashboard and repository details with loading, empty, populated, and safe error states.

- [ ] Write failing component tests for synced repository rows, review states, statistics, findings, empty state, and repository details.
- [ ] Implement the responsive dashboard shell, mobile navigation, filters, statistics, repository table/cards, review history, and finding panels.
- [ ] Run dashboard tests and verify no fabricated values appear outside explicit demo mode.

### Task 8: Webhook intake and review processing

**Files:**
- Create: `apps/web/src/app/api/github/webhook/route.ts`
- Create: `apps/web/src/app/api/github/webhook/route.test.ts`
- Create: `apps/web/src/app/api/jobs/process/route.ts`
- Create: `apps/web/src/lib/reviews/handle-event.ts`
- Create: `apps/web/src/lib/reviews/process-review.ts`
- Create: `apps/web/src/lib/reviews/process-review.test.ts`

**Interfaces:**
- Consumes: GitHub verification/client adapters, reviewer pipeline, and Supabase repository functions.
- Produces: idempotent webhook acceptance, persisted jobs, protected processor, stale-head rejection, GitHub output, and dashboard persistence.

- [ ] Write failing route tests for invalid signatures, duplicate deliveries, supported PR actions, draft skipping, `/junkdiff`, and unsupported events.
- [ ] Implement verified fast webhook intake and idempotent job creation.
- [ ] Write failing processor tests for state transitions, stale SHA, provider failure, and no partial publication.
- [ ] Implement processing orchestration and run webhook plus processor tests.

### Task 9: Configuration, documentation, and complete verification

**Files:**
- Modify: `.env.example`
- Modify: `README.md`
- Modify: `context/architecture.md`
- Modify: `context/project-overview.md`
- Modify: `context/progress-tracker.md`
- Modify: `context/ui-tokens.md`

**Interfaces:**
- Produces: exact local setup, GitHub App permissions/events, Supabase migration instructions, OpenRouter configuration, demo mode, deployment notes, and accurate implementation status.

- [ ] Document every environment variable and GitHub App permission/event required by the implementation.
- [ ] Update context files to remove Pinecone/RAG from the first release and record actual code paths and verification status.
- [ ] Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`; fix every failure.
- [ ] Start the production server and verify `/`, `/login`, `/loading`, `/dashboard`, and a repository-detail page in the in-app browser at desktop and mobile widths.
- [ ] Inspect the final git diff for secrets, generated junk, accidental user-file overwrites, and scope gaps.

