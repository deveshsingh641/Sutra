import startups from "../data/startups.json";

const PROTECTED_DOMAINS = Array.from(
  new Set(startups.map((s) => s.domain.toLowerCase().trim()))
);

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@([a-z0-9-]+\.)+[a-z]{2,}$/i;
const HOSTNAME_REGEX =
  /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export const MAX_CV_BYTES = 5 * 1024 * 1024;
export const MAX_PREVIEW_ATTACHMENT_BYTES = 2 * 1024 * 1024;
export const MAX_SUBJECT_LENGTH = 200;
export const MAX_BODY_LENGTH = 6000;

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return EMAIL_REGEX.test(trimmed);
}

export function extractEmailDomain(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIdx = trimmed.lastIndexOf("@");
  if (atIdx === -1) return "";
  return trimmed.slice(atIdx + 1);
}

export function isProtectedStartupEmail(email: string): boolean {
  const domain = extractEmailDomain(email);
  if (!domain) return false;
  return PROTECTED_DOMAINS.some(
    (protectedDomain) =>
      domain === protectedDomain || domain.endsWith(`.${protectedDomain}`)
  );
}

export function isValidPublicDomain(domain: string): boolean {
  const clean = domain.trim().toLowerCase();
  if (!clean || clean.length > 253) return false;
  if (!HOSTNAME_REGEX.test(clean)) return false;
  const parts = clean.split(".");
  const tld = parts[parts.length - 1];
  if (!tld || tld.length < 2 || /^\d+$/.test(tld)) return false;
  if (clean === "localhost" || clean.endsWith(".local") || clean.endsWith(".internal")) {
    return false;
  }
  return true;
}

export function validateAttachmentFile(file: {
  name: string;
  size: number;
  type?: string;
}, maxBytes = MAX_CV_BYTES): { valid: boolean; error?: string } {
  if (file.size === 0) {
    return { valid: false, error: "File is empty (0 bytes)." };
  }
  if (file.size > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    return { valid: false, error: `File exceeds the ${mb} MB limit.` };
  }
  const lower = file.name.toLowerCase();
  const mime = (file.type ?? "").toLowerCase();
  const isAllowed =
    lower.endsWith(".pdf") ||
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    mime === "application/pdf" ||
    mime.startsWith("text/");
  if (!isAllowed) {
    return {
      valid: false,
      error: "Unsupported format. Allowed formats: .pdf, .txt, or .md.",
    };
  }
  return { valid: true };
}

export function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // %PDF-
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}
