// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RepositorySync } from "./repository-sync";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

describe("RepositorySync", () => {
  beforeEach(() => replace.mockReset());

  it("synchronizes repositories before opening the dashboard", async () => {
    const request = vi.fn().mockResolvedValue({ ok: true });
    render(<RepositorySync request={request as never} />);

    await waitFor(() => expect(request).toHaveBeenCalledWith("/api/installations/sync", { method: "POST" }));
    expect(replace).toHaveBeenCalledWith("/dashboard");
  });

  it("shows a retry action when synchronization fails", async () => {
    const request = vi.fn().mockResolvedValue({ ok: false });
    render(<RepositorySync request={request as never} />);

    expect(await screen.findByRole("button", { name: "Retry sync" })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
