# Landing Page Motion and Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add lightweight sticky-header compaction, branded scroll reveals, consistent interactions, and cleaner landing-page code without adding dependencies.

**Architecture:** Keep the page server-rendered. Isolate browser behavior in a compact client header and one observer component; centralize repeated interaction styling in CSS and CTA markup in a small server component.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS 4, Vitest, Testing Library.

## Global Constraints

- Add no runtime dependencies.
- Respect `prefers-reduced-motion`.
- Preserve keyboard focus visibility and responsive layouts.
- Unobserve sections after their first reveal.

---

### Task 1: Sticky compact header

**Files:**
- Modify: `apps/web/src/components/marketing/header.tsx`
- Create: `apps/web/src/components/marketing/header.test.tsx`

**Interfaces:**
- Produces: `MarketingHeader`, with `data-compact="true"` after `window.scrollY > 24`.

- [ ] Write a test that renders the header, changes `scrollY` to `80`, dispatches `scroll`, and expects the header to enter compact state.
- [ ] Run `npm test -- apps/web/src/components/marketing/header.test.tsx` and confirm the missing compact behavior fails.
- [ ] Add a passive scroll listener that batches updates through `requestAnimationFrame` and cleans up both the listener and pending frame.
- [ ] Re-run the focused test and confirm it passes.

### Task 2: Shared reveal observer

**Files:**
- Create: `apps/web/src/components/marketing/scroll-reveal.tsx`
- Create: `apps/web/src/components/marketing/scroll-reveal.test.tsx`

**Interfaces:**
- Produces: `ScrollRevealEffects`, which observes `[data-reveal]`, adds `is-revealed`, and unobserves activated nodes.

- [ ] Write tests proving intersecting sections reveal and the no-`IntersectionObserver` fallback reveals immediately.
- [ ] Run `npm test -- apps/web/src/components/marketing/scroll-reveal.test.tsx` and confirm the missing module fails.
- [ ] Implement one observer with `rootMargin: "0px 0px -12% 0px"` and `threshold: 0.12`.
- [ ] Re-run the focused tests and confirm they pass.

### Task 3: Interaction styling and page cleanup

**Files:**
- Create: `apps/web/src/components/marketing/install-link.tsx`
- Modify: `apps/web/src/app/globals.css`
- Modify: `apps/web/src/app/page.tsx`
- Modify: `apps/web/src/components/marketing/footer.tsx`
- Modify: `apps/web/src/app/page.test.tsx`

**Interfaces:**
- Produces: `InstallLink`, shared primary CTA styling, `.text-link`, and `[data-reveal]` animation styles.

- [ ] Extend the page test to require all full “Install on GitHub” CTAs to share the primary button class.
- [ ] Run the page test and confirm inconsistent CTA styling fails.
- [ ] Add shared CTA/link classes, orange reveal gradients, reduced-motion overrides, reveal markers, and the observer mount.
- [ ] Reformat repeated page content into readable data-driven sections without changing copy.
- [ ] Run the focused page test and the full test suite.

### Task 4: Production verification

**Files:**
- Modify only if verification exposes a defect.

**Interfaces:**
- Consumes all prior tasks; produces a production-buildable landing page.

- [ ] Run `npm run typecheck`.
- [ ] Run `npm run build`.
- [ ] Inspect desktop and mobile rendering for overflow, sticky behavior, CTA consistency, and reveal visibility.
- [ ] Run `git diff --check` and review the final diff for unnecessary code.
