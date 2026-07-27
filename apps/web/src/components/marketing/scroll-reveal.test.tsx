// @vitest-environment jsdom
import { render, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { ScrollRevealEffects } from "./scroll-reveal";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("reveals an intersecting section and stops observing it", async () => {
  let onIntersect: IntersectionObserverCallback = () => undefined;
  const unobserve = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) {
      onIntersect = callback;
    }
    observe = vi.fn();
    unobserve = unobserve;
    disconnect = vi.fn();
  });

  const { getByTestId } = render(
    <>
      <section data-reveal data-testid="section" />
      <ScrollRevealEffects />
    </>,
  );
  const section = getByTestId("section");

  const entry = { isIntersecting: true, target: section } as unknown as IntersectionObserverEntry;
  onIntersect([entry], {} as IntersectionObserver);

  await waitFor(() => expect(section).toHaveClass("is-revealed"));
  expect(unobserve).toHaveBeenCalledWith(section);
});

it("reveals content immediately when IntersectionObserver is unavailable", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  const { getByTestId } = render(
    <>
      <section data-reveal data-testid="section" />
      <ScrollRevealEffects />
    </>,
  );

  await waitFor(() => expect(getByTestId("section")).toHaveClass("is-revealed"));
});
