import { NextResponse } from "next/server";

const MODEL_NAME_REGEX = /^[a-zA-Z0-9._:/-]{1,64}$/;

export async function POST(request: Request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const {
      founderName,
      startupName,
      tagline,
      sharedFacts,
      userHeadline,
      model = "llama3.2",
    } = (await request.json()) as {
      founderName?: string;
      startupName?: string;
      tagline?: string;
      sharedFacts?: string[];
      userHeadline?: string;
      model?: string;
    };

    const safeModel = MODEL_NAME_REGEX.test(model) ? model : "llama3.2";
    const safeFounder = (founderName ?? "Founder").slice(0, 80);
    const safeStartup = (startupName ?? "Startup").slice(0, 80);
    const safeTagline = (tagline ?? "").slice(0, 220);
    const safeHeadline = (userHeadline ?? "").slice(0, 160);
    const safeFacts = (Array.isArray(sharedFacts) ? sharedFacts : [])
      .slice(0, 6)
      .map((f) => String(f).slice(0, 120));

    const prompt = `Write ONE concise, natural, anti-hype sentence (max 32 words) for a cold email to ${safeFounder} at ${safeStartup} (${safeTagline}).
ONLY reference these verified facts — do not invent anything:
- Candidate: ${safeHeadline}
- Shared facts: ${safeFacts.join("; ")}
Output only the single sentence, no quotes.`;

    const res = await fetch("http://127.0.0.1:11434/api/generate", {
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
