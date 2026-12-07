import nodemailer from "nodemailer";
import {
  hasPdfMagicHeader,
  isProtectedStartupEmail,
  isValidEmailAddress,
  MAX_BODY_LENGTH,
  MAX_PREVIEW_ATTACHMENT_BYTES,
  MAX_SUBJECT_LENGTH,
} from "./safety";

export interface SendTestPayload {
  testEmail?: string;
  subject?: string;
  body?: string;
  founderName?: string;
  startupName?: string;
  mode?: "ethereal" | "sandbox" | "mock";
  consentConfirmed?: boolean;
  attachment?: {
    fileName: string;
    mimeType: string;
    contentBase64: string;
    sizeBytes: number;
  };
}

export interface SendTestDeps {
  createAccount?: () => Promise<{
    user: string;
    pass: string;
    smtp: { host: string; port: number; secure: boolean };
  }>;
  sendMail?: (
    account: { user: string; pass: string; smtp: { host: string; port: number; secure: boolean } },
    mail: {
      from: string;
      to: string;
      subject: string;
      text: string;
      attachments?: { filename: string; content: Buffer; contentType: string }[];
    }
  ) => Promise<{ messageId: string; previewUrl?: string }>;
}

export async function processTestPreview(
  payload: SendTestPayload,
  deps: SendTestDeps = {}
): Promise<{
  status: number;
  body: Record<string, unknown>;
}> {
  const recipient = (payload.testEmail ?? "").trim();
  const mode = payload.mode ?? "ethereal";

  if (!isValidEmailAddress(recipient)) {
    return {
      status: 400,
      body: {
        outcome: "preview_failed",
        error: "Enter a valid personal email address for your test preview.",
      },
    };
  }

  if (isProtectedStartupEmail(recipient)) {
    return {
      status: 403,
      body: {
        outcome: "preview_failed",
        error:
          "Safety block: Cannot send to a startup founder domain (or subdomain) during the assignment. Use your own personal email for test previews.",
      },
    };
  }

  const cleanSubject = (payload.subject ?? "").replace(/[\r\n]+/g, " ").trim();
  const cleanBody = (payload.body ?? "").trim();
  if (!cleanSubject || !cleanBody) {
    return {
      status: 400,
      body: {
        outcome: "preview_failed",
        error: "Subject and body are required.",
      },
    };
  }
  if (cleanSubject.length > MAX_SUBJECT_LENGTH) {
    return {
      status: 400,
      body: {
        outcome: "preview_failed",
        error: `Subject exceeds ${MAX_SUBJECT_LENGTH} characters.`,
      },
    };
  }
  if (cleanBody.length > MAX_BODY_LENGTH) {
    return {
      status: 400,
      body: {
        outcome: "preview_failed",
        error: `Body exceeds ${MAX_BODY_LENGTH} characters.`,
      },
    };
  }

  let parsedAttachment:
    | { filename: string; content: Buffer; contentType: string }
    | undefined;

  if (payload.attachment) {
    if (!payload.consentConfirmed) {
      return {
        status: 400,
        body: {
          outcome: "preview_failed",
          error:
            "Explicit consent is required before transferring resume attachment contents to a third-party Ethereal preview server.",
        },
      };
    }
    if (payload.attachment.sizeBytes > MAX_PREVIEW_ATTACHMENT_BYTES) {
      return {
        status: 400,
        body: {
          outcome: "preview_failed",
          error: "Preview attachment exceeds the 2 MB transfer limit.",
        },
      };
    }
    const lowerName = payload.attachment.fileName.toLowerCase();
    if (
      !lowerName.endsWith(".pdf") &&
      !lowerName.endsWith(".txt") &&
      !lowerName.endsWith(".md")
    ) {
      return {
        status: 400,
        body: {
          outcome: "preview_failed",
          error: "Unsupported attachment type. Allowed: .pdf, .txt, .md.",
        },
      };
    }
    const buf = Buffer.from(payload.attachment.contentBase64, "base64");
    if (buf.byteLength > MAX_PREVIEW_ATTACHMENT_BYTES || buf.byteLength === 0) {
      return {
        status: 400,
        body: {
          outcome: "preview_failed",
          error: "Invalid or empty attachment payload.",
        },
      };
    }
    if (lowerName.endsWith(".pdf") && !hasPdfMagicHeader(new Uint8Array(buf))) {
      return {
        status: 400,
        body: {
          outcome: "preview_failed",
          error: "Attached .pdf does not have a valid %PDF header.",
        },
      };
    }
    parsedAttachment = {
      filename: payload.attachment.fileName.replace(/[\r\n/\\]/g, "_"),
      content: buf,
      contentType: payload.attachment.mimeType || "application/octet-stream",
    };
  }

  const safeFounder = (payload.founderName ?? "Founder").replace(/[\r\n]+/g, " ").trim();
  const safeStartup = (payload.startupName ?? "Startup").replace(/[\r\n]+/g, " ").trim();
  const timestamp = new Date().toISOString();

  if (mode === "sandbox") {
    return {
      status: 200,
      body: {
        outcome: "sandbox_simulated",
        delivered: false,
        mode: "sandbox",
        recipient,
        attachmentIncluded: Boolean(parsedAttachment),
        timestamp,
        note: `Sandbox simulation logged for draft targeting ${safeFounder} (${safeStartup}). No external email was sent, and outreach status was not marked Contacted.`,
      },
    };
  }

  if (mode === "mock") {
    return {
      status: 200,
      body: {
        outcome: "preview_created",
        delivered: true,
        mode: "mock",
        recipient,
        messageId: "<mock-preview@sutra-weld.vercel.app>",
        previewUrl: "https://ethereal.email/message/mock-preview",
        attachmentIncluded: Boolean(parsedAttachment),
        timestamp,
        note: "Mock preview created (test harness mode).",
      },
    };
  }

  try {
    const account = deps.createAccount
      ? await deps.createAccount()
      : await nodemailer.createTestAccount();

    const mailPayload = {
      from: `"Sutra Preview" <${account.user}>`,
      to: recipient,
      subject: `[Preview -> ${safeFounder} @ ${safeStartup}] ${cleanSubject}`,
      text: `${cleanBody}\n\n---\nAssignment-safe test preview generated via Ethereal SMTP (draft targeting ${safeFounder} at ${safeStartup}). Real founder was not emailed.`,
      attachments: parsedAttachment ? [parsedAttachment] : undefined,
    };

    const result = deps.sendMail
      ? await deps.sendMail(account, mailPayload)
      : await (async () => {
          const transporter = nodemailer.createTransport({
            host: account.smtp.host,
            port: account.smtp.port,
            secure: account.smtp.secure,
            auth: { user: account.user, pass: account.pass },
            connectionTimeout: 6000,
            greetingTimeout: 6000,
          });
          const info = await transporter.sendMail(mailPayload);
          return {
            messageId: info.messageId,
            previewUrl: nodemailer.getTestMessageUrl(info) || undefined,
          };
        })();

    return {
      status: 200,
      body: {
        outcome: "preview_created",
        delivered: true,
        mode: "ethereal",
        recipient,
        messageId: result.messageId,
        previewUrl: result.previewUrl,
        attachmentIncluded: Boolean(parsedAttachment),
        timestamp,
        note: "Ethereal test preview created (hosted preview link below). This does not mark the founder as contacted.",
      },
    };
  } catch (err) {
    console.warn("Ethereal preview failed:", err);
    return {
      status: 502,
      body: {
        outcome: "preview_failed",
        delivered: false,
        mode: "ethereal",
        recipient,
        timestamp,
        error:
          "Ethereal preview service is currently unreachable. You can run a local Sandbox Simulation instead.",
      },
    };
  }
}
