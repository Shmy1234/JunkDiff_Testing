export function getPostAuthDestination(input: { authenticated: boolean; installed: boolean; installUrl: string }) {
  if (!input.authenticated) return "/login";
  return input.installed ? "/loading" : input.installUrl;
}

export function safeNext(value: string | null, fallback = "/dashboard") {
  return value?.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
