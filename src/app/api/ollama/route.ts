import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const MODEL_NAME_REGEX = /^[a-zA-Z0-9._:/-]{1,64}$/;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`ollama:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { available: false, reason: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const raw = (await request.json()) as Record<string, unknown>;
    const founderName = typeof raw.founderName === "string" ? raw.founderName.slice(0, 80) : "Founder";
    const startupName = typeof raw.startupName === "string" ? raw.startupName.slice(0, 80) : "Startup";
    const tagline = typeof raw.tagline === "string" ? raw.tagline.slice(0, 220) : "";
    const userHeadline = typeof raw.userHeadline === "string" ? raw.userHeadline.slice(0, 160) : "";
    const rawModel = typeof raw.model === "string" ? raw.model : "llama3.2";
    const safeModel = MODEL_NAME_REGEX.test(rawModel) ? rawModel : "llama3.2";

    const safeFacts = (Array.isArray(raw.sharedFacts) ? raw.sharedFacts : [])
      .slice(0, 6)
      .map((f) => String(f).slice(0, 120));

    if (safeFacts.length === 0) {
      return NextResponse.json(
        { available: false, reason: "No confirmed shared facts to ground Ollama prompt." },
        { status: 200 }
      );
    }

    const rawBaseUrl = (process.env.OLLAMA_BASE_URL || "").trim().replace(/\/+$/, "");
    if (!rawBaseUrl) {
      return NextResponse.json(
        {
          available: false,
          reason: "Optional Ollama endpoint (OLLAMA_BASE_URL) is not configured — keeping deterministic factual sentence.",
        },
        { status: 200 }
      );
    }

    let endpointUrl: string;
    try {
      const parsedUrl = new URL(rawBaseUrl);
      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        throw new Error("Unsupported protocol");
      }
      endpointUrl = `${parsedUrl.origin}${parsedUrl.pathname.replace(/\/+$/, "")}/api/generate`;
    } catch {
      return NextResponse.json(
        { available: false, reason: "Invalid OLLAMA_BASE_URL configuration." },
        { status: 200 }
      );
    }

    const prompt = `Write ONE concise, natural, anti-hype sentence (max 28 words) for a cold email to ${founderName} at ${startupName} (${tagline}).
STRICT RULE: ONLY reference these verified facts — do not invent any college, company, skill, or product familiarity:
- Candidate: ${userHeadline || "applicant"}
- Confirmed shared facts: ${safeFacts.join("; ")}
Output only the single sentence, no quotes.`;

    const res = await fetch(endpointUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: safeModel,
        prompt,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return NextResponse.json({ available: false }, { status: 200 });
    }

    const data = (await res.json()) as { response?: string };
    const sentence = data.response?.trim().replace(/^["']|["']$/g, "");

    return NextResponse.json({
      available: true,
      model: safeModel,
      sentence: sentence || null,
    });
  } catch {
    return NextResponse.json({ available: false }, { status: 200 });
  } finally {
    clearTimeout(timer);
  }
}
