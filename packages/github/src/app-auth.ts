import { createAppAuth } from "@octokit/auth-app";
import { Octokit } from "@octokit/rest";

export async function createInstallationClient(config: { appId: string; privateKey: string; installationId: number }) {
  const auth = createAppAuth({ appId: config.appId, privateKey: config.privateKey.replace(/\\n/g, "\n") });
  const installation = await auth({ type: "installation", installationId: config.installationId });
  return new Octokit({ auth: installation.token });
}

export async function syncInstallationRepositories(client: Octokit) {
  const repositories = await client.paginate(client.apps.listReposAccessibleToInstallation, { per_page: 100 });
  return repositories.map((repo) => ({
    githubId: repo.id,
    owner: repo.owner.login,
    name: repo.name,
    fullName: repo.full_name,
    private: repo.private,
    defaultBranch: repo.default_branch
  }));
}
