# JunkDiff PR-Agent-Inspired Architecture

## Goal

Complete JunkDiff as a GitHub App that reviews JavaScript and TypeScript pull
requests using deterministic checks and one bounded, structured OpenRouter call.
PR-Agent is an architectural reference; no Python code is copied.

## Stack

- Strict TypeScript npm monorepo
- Next.js 15, React 19, Tailwind CSS 4
- Supabase Auth, PostgreSQL, and RLS
- GitHub App, Octokit, and verified webhooks
- OpenRouter HTTP API, Zod, and Vitest
- Vercel web deployment and scheduled job processing

RAG, embeddings, Pinecone, LangChain, training, and autonomous tool loops are
excluded.

## Architecture

GitHub webhooks are verified and deduplicated before a head-SHA-scoped job is
persisted. A protected processor fetches PR metadata and patches with a GitHub
installation token, prepares a token-bounded diff, computes deterministic
signals, requests structured review output, validates every finding, publishes
one updateable summary plus at most five inline comments, and persists results
for the dashboard.

Existing ownership remains:

- `apps/web`: auth, onboarding, dashboard, webhook, and processor routes
- `packages/github`: GitHub authentication, fetching, and publishing
- `packages/reviewer`: diff preparation, analysis, prompts, and validation
- `packages/shared`: shared schemas and types
- `supabase`: data model and tenant isolation

## Review Context

The reviewer filters binaries, generated files, lock files, and unsupported
languages. It parses patches into new-side line-aware hunks, adds bounded
asymmetric context, ranks security-sensitive and production-code changes, and
compresses the selected patches to a configurable token budget. Omitted files
are reported in the summary.

Incremental review prefers changes since the last reviewed head SHA and falls
back to the complete PR diff when the range is unavailable. Jobs are skipped if
their head SHA is stale.

## Generation and Validation

The prompt contains PR metadata, selected patches, deterministic statistics,
risk signals, repository instructions, and an exact JSON output contract. The
normal path uses one OpenRouter call. A configured fallback model is attempted
only for provider or malformed-output failures.

Zod validates the response. Findings are removed when they are duplicated,
speculative, low-confidence, outside supported files, or not attached to valid
changed lines. Publishing is idempotent and limited to five findings.

## Product Integration

Onboarding must create installation membership and call repository sync before
opening the dashboard. Production dashboard queries aggregate repositories,
open pull requests, jobs, reviews, and findings through user-scoped Supabase
access. Review failures expose safe retryable states without provider details.

## Verification

Unit tests cover patch parsing, ranking, compression, deterministic checks,
structured output, deduplication, and changed-line mapping. Integration tests
cover webhook idempotency, repository sync, stale jobs, publishing, dashboard
queries, and tenant isolation. Completion requires `npm test`,
`npm run typecheck`, and `npm run build`.
