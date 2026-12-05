import { extractProfileFromText } from "./extractor";
import {
  hasPdfMagicHeader,
  MAX_CV_BYTES,
  validateAttachmentFile,
} from "./safety";
import type { PendingCvExtraction } from "@/types";

export interface PdfExtractorDeps {
  extractPdfText?: (
    data: Uint8Array
  ) => Promise<{ totalPages: number; text: string }>;
}

export async function parseCvFile(
  file: {
    name: string;
    size: number;
    type?: string;
    arrayBuffer: () => Promise<ArrayBuffer>;
    text: () => Promise<string>;
  },
  deps: PdfExtractorDeps = {}
): Promise<
  | { ok: true; extraction: PendingCvExtraction }
  | { ok: false; status: number; error: string }
> {
  const validation = validateAttachmentFile(file, MAX_CV_BYTES);
  if (!validation.valid) {
    return { ok: false, status: 400, error: validation.error || "Invalid CV file." };
  }

  const lower = file.name.toLowerCase();
  let rawText = "";
  let pageCount: number | undefined;

  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (!hasPdfMagicHeader(bytes)) {
      return {
        ok: false,
        status: 400,
        error: "Invalid or corrupted PDF file (missing %PDF header).",
      };
    }

    if (!deps.extractPdfText) {
      return {
        ok: false,
        status: 500,
        error: "PDF extractor dependency not configured.",
      };
    }

    try {
      const result = await deps.extractPdfText(bytes);
      rawText = result.text || "";
      pageCount = result.totalPages;
    } catch {
      return {
        ok: false,
        status: 422,
        error:
          "This PDF appears corrupted or password-protected. Export a standard PDF or upload a .txt/.md resume.",
      };
    }
  } else {
    rawText = await file.text();
  }

  const trimmed = rawText.trim();
  const isScannedWarning = Boolean(
    (lower.endsWith(".pdf") || file.type === "application/pdf") &&
      trimmed.length < 30
  );

  if (trimmed.length === 0 && !isScannedWarning) {
    return {
      ok: false,
      status: 400,
      error: "The uploaded file contains no readable text.",
    };
  }

  const extracted = extractProfileFromText(rawText);

  return {
    ok: true,
    extraction: {
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: file.type || (lower.endsWith(".pdf") ? "application/pdf" : "text/plain"),
      pageCount,
      isScannedWarning,
      textLength: trimmed.length,
      nameGuess: extracted.nameGuess,
      email: extracted.email,
      colleges: extracted.colleges,
      skills: extracted.skills,
      companies: extracted.companies,
      interests: extracted.interests,
      cities: extracted.cities,
    },
  };
}
