// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import React from "react";
import { expect, it } from "vitest";
import Home from "./page";

it("presents the product, workflow, security, and install action", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: /catch risky code/i })).toBeInTheDocument();
  const installLinks = screen.getAllByRole("link", { name: /install on github/i });
  expect(installLinks.length).toBeGreaterThan(1);
  installLinks.forEach((link) => expect(link).toHaveClass("button-primary"));
  expect(screen.getByText(/how junkdiff works/i)).toBeInTheDocument();
  expect(screen.getByText(/your code stays yours/i)).toBeInTheDocument();
});
