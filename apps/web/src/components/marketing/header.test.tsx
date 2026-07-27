// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { MarketingHeader } from "./header";

afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
});

it("compacts after the page scrolls away from the top", async () => {
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  Object.defineProperty(window, "scrollY", { configurable: true, value: 80 });

  render(<MarketingHeader />);
  fireEvent.scroll(window);

  await waitFor(() => {
    expect(screen.getByRole("banner")).toHaveAttribute("data-compact", "true");
  });
});
