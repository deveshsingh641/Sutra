import { NextResponse } from "next/server";
import { verifyDomainDns } from "@/lib/dnsVerify";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`verify-email:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      founderName?: string;
      domain?: string;
      teamSizeHint?: "small" | "growth";
    };

    const result = await verifyDomainDns(body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result.data);
  } catch (err) {
    console.error("Email verification error:", err);
    return NextResponse.json(
      { error: "Failed to verify domain MX records." },
      { status: 500 }
    );
  }
}
