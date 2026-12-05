import { NextResponse } from "next/server";
import { processTestPreview, type SendTestPayload } from "@/lib/testMailer";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`send-test:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        outcome: "preview_failed",
        error: `Rate limit exceeded. Wait ${rl.retryAfterSeconds}s before creating another preview.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as SendTestPayload;
    const result = await processTestPreview(body);
    return NextResponse.json(result.body, { status: result.status });
  } catch (err) {
    console.error("Test send error:", err);
    return NextResponse.json(
      { outcome: "preview_failed", error: "Malformed request payload." },
      { status: 400 }
    );
  }
}
