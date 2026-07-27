import { NextResponse } from "next/server";
import { processNextReviewJob } from "@/lib/reviews/process-review";

async function handleProcess(request: Request) {
  const authorization = request.headers.get("authorization");
  const authorized = [process.env.CRON_SECRET, process.env.JOB_PROCESSOR_SECRET]
    .filter((secret): secret is string => Boolean(secret))
    .some((secret) => authorization === `Bearer ${secret}`);
  if (!authorized) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ job: await processNextReviewJob() });
}

export const GET = handleProcess;
export const POST = handleProcess;
