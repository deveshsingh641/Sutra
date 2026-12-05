import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import { extractProfileFromText } from "@/lib/extractor";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF or text resume file." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 5 MB limit." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    let rawText = "";

    if (fileName.endsWith(".pdf")) {
      const buffer = await file.arrayBuffer();
      const result = await extractText(new Uint8Array(buffer), {
        mergePages: true,
      });
      rawText = result.text || "";
    } else if (
      fileName.endsWith(".txt") ||
      fileName.endsWith(".md") ||
      file.type.startsWith("text/")
    ) {
      rawText = await file.text();
    } else {
      return NextResponse.json(
        { error: "Unsupported format. Please upload a .pdf, .txt, or .md CV." },
        { status: 400 }
      );
    }

    const extracted = extractProfileFromText(rawText);

    return NextResponse.json({
      fileName: file.name,
      rawTextPreview: rawText.slice(0, 3000),
      extracted,
    });
  } catch (err) {
    console.error("CV parse error:", err);
    return NextResponse.json(
      { error: "Could not read this file. Try pasting your CV text or uploading a standard PDF." },
      { status: 500 }
    );
  }
}
