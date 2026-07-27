import { beforeEach, describe, expect, it, vi } from "vitest";

const createClient = vi.hoisted(() => vi.fn());
const adminFrom = vi.hoisted(() => vi.fn());
const createInstallationClient = vi.hoisted(() => vi.fn());
const syncInstallationRepositories = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/server", () => ({
  createClient
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: adminFrom })
}));

vi.mock("@junkdiff/github", () => ({
  createInstallationClient,
  syncInstallationRepositories
}));

import { POST } from "./route";

function userClient(user: unknown, installationId?: number) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } })
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({
        data: installationId ? { installation_id: installationId } : null
      })
    }))
  };
}

describe("installation sync route", () => {
  beforeEach(() => {
    process.env.GITHUB_APP_ID = "123";
    process.env.GITHUB_PRIVATE_KEY = "private-key";
    createClient.mockReset();
    adminFrom.mockReset();
    createInstallationClient.mockReset();
    syncInstallationRepositories.mockReset();
  });

  it("rejects unauthenticated users before checking installations", async () => {
    const supabase = userClient(null);
    createClient.mockResolvedValue(supabase);

    const response = await POST();

    expect(response.status).toBe(401);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("requires a GitHub App installation for the signed-in user", async () => {
    const supabase = userClient({ id: "user-1" });
    createClient.mockResolvedValue(supabase);

    const response = await POST();

    expect(response.status).toBe(409);
    expect(createInstallationClient).not.toHaveBeenCalled();
  });

  it("syncs installation repositories into Supabase", async () => {
    const github = { paginate: vi.fn() };
    const repos = [{
      githubId: 101,
      owner: "junkdiff",
      name: "web",
      fullName: "junkdiff/web",
      private: true,
      defaultBranch: "main"
    }];
    const repositories = { upsert: vi.fn().mockResolvedValue({ error: null }) };
    createClient.mockResolvedValue(userClient({ id: "user-1" }, 99));
    createInstallationClient.mockResolvedValue(github);
    syncInstallationRepositories.mockResolvedValue(repos);
    adminFrom.mockImplementation((table: string) => ({ repositories })[table]);

    const response = await POST();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ repositories: 1 });
    expect(createInstallationClient).toHaveBeenCalledWith({
      appId: "123",
      privateKey: "private-key",
      installationId: 99
    });
    expect(repositories.upsert).toHaveBeenCalledWith([expect.objectContaining({
      id: 101,
      installation_id: 99,
      owner: "junkdiff",
      name: "web",
      full_name: "junkdiff/web"
    })]);
  });
});
