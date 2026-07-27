# JunkDiff

JunkDiff combines deterministic checks with a direct OpenRouter model call to
review GitHub pull requests. The website provides GitHub-only Supabase login,
mandatory GitHub App installation, repository sync, review history, and
repository-level feedback. This release has no RAG, embeddings, Pinecone, or
repository-wide code index.

## Local preview

```bash
cp .env.example .env.local
npm install
npm run dev
```

Demo mode shows complete sample dashboard data without external credentials.
Production mode requires every provider variable in `.env.example`.

## GitHub App

- Setup URL: `https://YOUR_DOMAIN/github/setup`
- Webhook URL: `https://YOUR_DOMAIN/api/github/webhook`
- Events: pull request, issue comment, installation, repositories
- Permissions: metadata read, contents read, pull requests read/write, issues read/write

Enable GitHub OAuth in Supabase and apply
`supabase/migrations/202607220001_initial_schema.sql`.

Webhooks create idempotent jobs. Vercel Cron calls `GET /api/jobs/process` every
minute with `Authorization: Bearer $CRON_SECRET`; local processors may use
`POST` with `$JOB_PROCESSOR_SECRET`. The processor filters and ranks patches,
fits them to `REVIEW_MAX_CHARACTERS`, runs deterministic checks, requests
structured OpenRouter feedback with an optional fallback model, updates one
summary, and publishes at most five deduplicated valid inline findings.

Set `.github/junkdiff.yml` in a connected repository to provide up to 4,000
characters of repository-specific review instructions.

## Verify

```bash
npm test
npm run typecheck
npm run build
```
