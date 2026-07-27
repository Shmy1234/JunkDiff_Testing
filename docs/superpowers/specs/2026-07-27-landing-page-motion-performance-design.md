# Landing Page Motion and Performance Design

## Goal

Improve the landing page’s responsiveness and polish without adding runtime dependencies or meaningful bundle weight.

## Design

- Keep the marketing header sticky. It uses a small client component with one passive scroll listener, scheduled through `requestAnimationFrame`, to enter a compact state after the page leaves the top and expand again at the top.
- Use a single shared `IntersectionObserver` client component to reveal marked landing-page sections. Reveals use opacity and transform transitions with a restrained orange gradient glow. Observed elements are unregistered after their first reveal.
- Respect `prefers-reduced-motion`; content remains visible and transitions are effectively disabled.
- Centralize interactive styles in `globals.css`: buttons use a slightly longer transition, while ordinary navigation and footer links transition to the orange brand color.
- Make the final “Install on GitHub” CTA use the same orange treatment as the primary hero CTA.
- Keep the page server-rendered except for the two small interaction boundaries. Do not add an animation package.
- Extract repeated landing-page markup or style constants only where doing so reduces duplication and improves readability.

## Accessibility and Failure Behavior

- Keyboard focus rings remain visible.
- Motion is disabled for users who request reduced motion.
- If `IntersectionObserver` is unavailable, reveal content immediately.
- Header layout remains usable at mobile and desktop widths.

## Verification

- Add focused component tests for compact header state and reveal fallback/activation.
- Extend the landing-page test to verify consistent primary install actions.
- Run the full test suite, TypeScript checks, and a production build.
- Inspect the landing page at desktop and mobile sizes for sticky-header behavior, overflow, reveal timing, and CTA consistency.
