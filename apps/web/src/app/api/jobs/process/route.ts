import { NextResponse } from "next/server";
import { processNextReviewJob } from "@/lib/reviews/process-review";

export async function POST(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.JOB_PROCESSOR_SECRET}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ job: await processNextReviewJob() });
}
