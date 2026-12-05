import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import { parseCvFile } from "@/lib/cvParser";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`parse-cv:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF, TXT, or Markdown resume file." },
        { status: 400 }
      );
    }

    const result = await parseCvFile(file, {
      extractPdfText: async (data) => {
        const r = await extractText(data, { mergePages: true });
        return { totalPages: r.totalPages, text: r.text || "" };
      },
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ extraction: result.extraction });
  } catch (err) {
    console.error("CV parse error:", err);
    return NextResponse.json(
      { error: "Could not read this file. Try a standard PDF, .txt, or .md resume." },
      { status: 500 }
    );
  }
}
