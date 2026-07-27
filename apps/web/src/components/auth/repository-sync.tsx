"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function RepositorySync({ request = fetch }: { request?: typeof fetch }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  const synchronize = useCallback(async () => {
    setFailed(false);
    const response = await request("/api/installations/sync", { method: "POST" });
    if (!response.ok) {
      setFailed(true);
      return;
    }
    router.replace("/dashboard");
  }, [request, router]);

  useEffect(() => {
    void synchronize();
  }, [synchronize]);

  if (!failed) return null;
  return <button className="mt-6 min-h-11 rounded-lg border border-white/15 px-4 text-sm" onClick={() => void synchronize()}>Retry sync</button>;
}
