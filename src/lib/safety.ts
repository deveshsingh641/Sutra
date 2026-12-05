import startups from "../data/startups.json";

const PROTECTED_DOMAINS = Array.from(
  new Set(startups.map((s) => s.domain.toLowerCase().trim()))
);

const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:"']+@([a-z0-9-]+\.)+[a-z]{2,}$/i;
const HOSTNAME_REGEX =
  /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i;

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
