# JunkDiff First Release Design

**Status:** Approved for implementation planning  
**Date:** 2026-07-22

## 1. Product Goal

JunkDiff is a GitHub App and web application that automatically reviews pull
requests. The first release combines deterministic checks with a direct
OpenRouter model call, publishes a concise GitHub summary and limited inline
feedback, and lets authenticated users monitor reviews by repository.

This release deliberately excludes RAG, embeddings, Pinecone, repository-wide
semantic indexing, model training, and a custom ML pipeline.

## 2. First-Release Scope

### Included

- Dark marketing website with original generated supporting artwork
- GitHub-only authentication through Supabase
- Mandatory JunkDiff GitHub App installation after first login
- GitHub installation options for all or selected repositories
- Repository synchronization and access-aware dashboard
- Automatic reviews for opened, reopened, ready-for-review, and synchronized PRs
- Manual review requests using `/junkdiff`
- File statistics, risky-pattern detection, and test-change detection
- Direct OpenRouter generation of structured PR summaries and findings
- One updateable PR summary and at most five valid inline findings
- Repository statistics, PR review history, summaries, and feedback

### Excluded

- RAG, vector storage, embeddings, and repository-wide code indexing
- Custom model training or an independent ML pipeline
- Merge blocking and required status checks
- Billing, paid plans, teams, and enterprise administration
- GitLab, Bitbucket, and Azure DevOps
- Google or other authentication providers
- Analytics unrelated to pull requests processed by JunkDiff

## 3. Architecture

Use an npm monorepo with strict TypeScript and ESM:

```text
apps/web/          Next.js UI, auth, callbacks, API routes, and webhook intake
packages/github/   GitHub App authentication and REST adapters
packages/reviewer/ deterministic analysis, OpenRouter review, and validation
packages/shared/   schemas, types, configuration, and shared constants
supabase/          migrations, RLS policies, and database setup
```

The initial release is a modular Next.js application. Review work is persisted
as jobs and processed asynchronously within the initial deployment boundary.
The reviewer interface must allow moving processing to a dedicated worker later
without changing webhook, dashboard, or persistence contracts.

Provider SDKs remain behind adapters. All external input and output is schema
validated. Server credentials never reach browser code.

## 4. Routes and Onboarding

### Routes

- `/`: product marketing homepage
- `/login`: Supabase GitHub authentication
- `/loading`: installation verification and repository synchronization
- `/dashboard`: connected repositories and recent review activity
- `/dashboard/repos/[owner]/[repo]`: repository statistics and feedback
- `/auth/callback`: Supabase OAuth callback
- `/github/setup`: GitHub App installation callback
- `/api/github/webhook`: verified GitHub webhook intake

### Authentication and installation flow

1. The user selects **Continue with GitHub**.
2. Supabase completes GitHub OAuth and creates or resumes the user session.
3. The callback checks for a linked, active JunkDiff GitHub App installation.
4. A user without an installation is immediately redirected to JunkDiff's
   GitHub App installation page.
5. GitHub allows installation on all repositories or selected repositories.
6. GitHub returns the user to `/github/setup` with the installation identifier.
7. JunkDiff links the installation, then sends the user to `/loading`.
8. Accessible repositories synchronize and the user enters `/dashboard`.
9. Returning users with an active installation skip installation and proceed
   through synchronization to the dashboard.

GitHub OAuth identifies the user; the GitHub App installation grants repository
access. These identities must not be treated as interchangeable.

## 5. Website Design

The experience is a distinct JunkDiff design inspired by polished technology
company homepages, not a copy of CodeRabbit, Shopify, or supplied references.

### Visual system

- Page background: `#050505`
- Elevated surface: `#0d0d0e`
- Primary text: `#fafafa`
- Secondary text: `#a1a1aa`
- Primary orange: `#ff5a1f`
- Red-orange: `#e43d18`
- Sunrise highlight: `#ffb15c`
- Borders: translucent warm gray

Use clean sans-serif typography and monospace only for code, paths, branches,
and commit identifiers. Orange is reserved for calls to action, active states,
review visualization, and sunrise illumination. Dashboard screens are calmer
and denser than marketing screens.

The supplied black trash/code mark is the source logo and favicon. Preserve the
black artwork and place it on a light or orange plate where a dark background
would otherwise make it disappear.

### Generated artwork

Use GPT image generation for original dark artwork featuring abstract sunrise
horizons, restrained code geometry, warm red-orange light, and subtle grain.
Generate supporting artwork for the home and login pages. Do not bake interface
text, buttons, or dashboard screenshots into images; product demonstrations are
real HTML components with accessible content.

### Homepage order

1. Navigation with logo, Product, How it works, Features, Security, Login, and
   **Install on GitHub**.
2. Outcome-led sunrise hero: “Catch risky code before it reaches production,”
   with install and sample-review actions.
3. Realistic review preview showing statistics, risk, test status, summary, and
   findings.
4. Four-step explanation: connect, open a PR, receive analysis, monitor results.
5. Benefit sections for faster understanding, risky-pattern detection, missing
   test visibility, and centralized review history.
6. Security and privacy explanation.
7. Sunrise-themed final installation call to action.
8. Product, legal, documentation, and GitHub footer links.

All screens require responsive layouts, semantic landmarks, keyboard support,
visible focus, WCAG AA contrast, reduced-motion support, and 44px touch targets.

## 6. GitHub Review Flow

Review automatically when a non-draft PR is opened, reopened, marked ready for
review, or synchronized. Accept `/junkdiff` on a PR as a manual trigger.

1. Verify the webhook HMAC before trusting its payload.
2. Deduplicate using `X-GitHub-Delivery`.
3. Confirm the installation and repository are linked and active.
4. Persist an idempotent review job and acknowledge GitHub quickly.
5. Fetch PR metadata, changed files, patches, and existing JunkDiff output.
6. Run deterministic checks.
7. Send a bounded PR title, description, diff, and check results directly to the
   configured OpenRouter model.
8. Schema-validate the structured model response.
9. Deduplicate findings, enforce confidence, map them to valid changed lines,
   and retain at most five inline comments.
10. Confirm the PR head SHA is still current.
11. Create or update one JunkDiff summary and publish valid inline feedback.
12. Persist the review, statistics, findings, provider-safe status, and GitHub
    output identifiers for the dashboard.

### Deterministic analysis

- Changed-file count, additions, deletions, and total change size
- File-type and source/test distribution
- Source changes without corresponding test changes
- Dependency, sensitive configuration, and permission-related changes
- Configurable high-signal patterns including apparent secrets, unsafe dynamic
  evaluation, raw SQL construction, weak authentication checks, broad swallowed
  exceptions, debugging statements, and accidental destructive operations

Pattern matches are signals supplied to the model, not automatically asserted
as confirmed vulnerabilities.

### OpenRouter response

Require structured data for:

- Overall summary and risk level
- Notable changes and testing assessment
- Finding category, severity, confidence, file, changed line, explanation,
  evidence, impact, and suggested action

Malformed, low-confidence, duplicate, off-diff, or stale findings must never be
published. Explicit size limits bound model input; truncated reviews disclose
their limited coverage.

### GitHub output

The replaceable summary includes what changed, overall risk, file/line
statistics, test-change status, deterministic signals, generated assessment,
finding totals, coverage limits, and a dashboard link. Inline comments include
severity, explanation, impact, and suggested action. Reviews are informational
and never block merging in this release.

## 7. Dashboard

### Main dashboard

- Connected account and installation state
- Repository count and synchronization status
- Recent pull requests across accessible repositories
- Queued, analyzing, completed, skipped, and failed review states
- Aggregate reviewed files, changed lines, findings, and test-change rate
- Repository, status, severity, and date filters
- GitHub installation management action

Repository rows show visibility, default branch, latest activity, open PR count,
latest review state, and finding totals.

### Repository details

- Repository identity and GitHub link
- Review totals and recent activity
- PR author, branches, commit, state, and timestamps
- Files, additions, deletions, and review-scoped trends
- Finding totals by severity and category
- Test-change results
- Review history with expandable summaries and findings
- Safe retry for eligible failed reviews

Never fabricate metrics. Empty states explain that data appears after the first
JunkDiff review.

## 8. Persistence and Authorization

Supabase stores profiles, installations, installation membership, repositories,
pull requests, webhook deliveries, review jobs, reviews, deterministic results,
findings, and GitHub comment identifiers.

Row Level Security limits all dashboard data to users linked to the owning
installation. Server-side operations additionally scope queries by installation
and repository. Installation and repository webhooks keep access synchronized.
Removed repository access must disappear from the dashboard promptly.

On uninstall, delete installation-owned product data after retaining only the
minimum non-sensitive operational record needed to diagnose the uninstall.

## 9. Reliability and Error Handling

- Webhook and job idempotency precedes all retry behavior.
- A newer PR head supersedes stale queued or running output.
- Reprocessing updates the existing summary and avoids comment spam.
- Retry temporary rate limits and provider failures with bounded backoff.
- Do not indefinitely retry invalid, unauthorized, or malformed requests.
- A critical failure prevents partial publication.
- User-facing errors are safe explanations with retry actions where applicable
  and a non-sensitive reference ID.
- Never log private keys, tokens, repository code, raw prompts, or model input.

The UI explicitly represents OAuth progress, installation required, repository
sync, empty installation, empty review history, queued review, analyzing review,
completed review, recoverable failure, and removed permission states.

## 10. Verification Requirements

Automated coverage must include:

- GitHub webhook signature verification and delivery deduplication
- OAuth completion and mandatory installation redirect
- Installation linking and repository synchronization
- Supabase RLS and cross-installation isolation
- File statistics, risk patterns, and test-change analysis
- Diff and prompt size limits
- OpenRouter response validation
- Finding confidence, deduplication, cap, and diff-line mapping
- Existing summary replacement and stale-head rejection
- Provider failures and safe retry behavior
- Repository removal and installation cleanup

Verify UI behavior at desktop and mobile widths, including keyboard navigation,
focus visibility, contrast, reduced motion, loading, empty, and error states.

Real integration claims require controlled tests with actual GitHub App,
Supabase, and OpenRouter credentials. Tests without credentials must clearly be
reported as local or mocked verification.

## 11. Implementation Constraints

- Preserve the user's unrelated working-tree changes.
- Use npm, strict TypeScript, ESM, shared runtime schemas, and validated startup
  configuration.
- Keep business rules framework-independent and external providers behind typed
  adapters.
- Do not expose secrets or service credentials to the browser.
- Keep modules small enough to test review behavior without GitHub or OpenRouter.
- Update the relevant context documents as implementation decisions become real.

