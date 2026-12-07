import { describe, it } from "node:test";
import assert from "node:assert/strict";
import startupsData from "../src/data/startups.json";
import {
  isProtectedStartupEmail,
  isValidEmailAddress,
  isValidPublicDomain,
} from "../src/lib/safety";
import {
  canonicalizeCollege,
  canonicalizeSkill,
  extractProfileFromText,
  normalizeCity,
} from "../src/lib/extractor";
import { isUserProfileEmpty, rankFoundersForUser } from "../src/lib/matcher";
import { buildLandingShowcase } from "../src/lib/landingData";
import { buildWorkspaceSearch, parseWorkspaceRoute } from "../src/lib/routing";
import { createSampleCvText, SAMPLE_TEST_CV_FILENAME } from "../src/lib/sampleCv";
import {
  applyTemplateVars,
  buildEmailDraft,
  composeEmailCopy,
  DEFAULT_EMAIL_TEMPLATE,
  validateOllamaSentence,
  validateTemplate,
} from "../src/lib/emailComposer";
import { generateFounderEmailPatterns } from "../src/lib/emailFinder";
import { parseCvFile } from "../src/lib/cvParser";
import { verifyDomainDns } from "../src/lib/dnsVerify";
import { processTestPreview } from "../src/lib/testMailer";
import {
  assignScheduleTimestamps,
  toIsoTimestampInTimezone,
  validateScheduleConfig,
} from "../src/lib/schedule";
import {
  createDefaultSchedule,
  createEmptyProfile,
  parsePersistedState,
  sanitizeDrafts,
  sanitizeSchedule,
} from "../src/lib/storage";
import { checkRateLimit, clearRateLimitBuckets } from "../src/lib/rateLimit";
import {
  outreachReducer,
  previewPastChatMatches,
  SAMPLE_PROFILES,
  withComputedFacts,
  type WorkspaceState,
} from "../src/lib/outreachReducer";
import type { FounderRecord, UserProfile } from "../src/types";

const records = startupsData as FounderRecord[];

const sampleProfile: UserProfile = {
  ...SAMPLE_PROFILES["fullstack-ai"],
  email: "aarav@gmail.com",
};

function makeBaseState(mode: "real" | "demo" = "real"): WorkspaceState {
  const profile =
    mode === "demo"
      ? withComputedFacts(SAMPLE_PROFILES["fullstack-ai"])
      : withComputedFacts(createEmptyProfile());
  return {
    mode,
    profile,
    drafts: {},
    customTemplate: DEFAULT_EMAIL_TEMPLATE,
    scheduleConfig: createDefaultSchedule(new Date("2026-12-05T10:00:00Z")),
    tone: "builder",
    selectedIds: [],
    inspectedFounderId: records[0].id,
    activeDraftId: null,
    messagesBucket: "draft",
  };
}

describe("dataset integrity & safety validators", () => {
  it("contains unique founder IDs and valid curated records", () => {
    assert.equal(records.length, new Set(records.map((r) => r.id)).size);
    for (const r of records) {
      assert.ok(r.founderName.trim().length > 0);
      assert.ok(r.startupName.trim().length > 0);
      assert.ok(/^https?:\/\//.test(r.website));
      assert.ok(/^https?:\/\//.test(r.sourceUrl));
      assert.ok(r.curatedAt);
    }
  });

  it("validates email syntax and blocks malformed or injection inputs", () => {
    assert.equal(isValidEmailAddress("candidate@gmail.com"), true);
    assert.equal(isValidEmailAddress("foo@"), false);
    assert.equal(isValidEmailAddress("@bar.com"), false);
    assert.equal(isValidEmailAddress("Foo <user@sarvam.ai>"), false);
    assert.equal(isValidEmailAddress("bad\nBcc:evil@x.com@gmail.com"), false);
  });

  it("blocks protected startup domains and subdomains", () => {
    assert.equal(isProtectedStartupEmail("vivek@sarvam.ai"), true);
    assert.equal(isProtectedStartupEmail("team@mail.sarvam.ai"), true);
    assert.equal(isProtectedStartupEmail("harshil@RAZORPAY.COM"), true);
    assert.equal(isProtectedStartupEmail("candidate@gmail.com"), false);
  });

  it("validates public startup hostnames", () => {
    assert.equal(isValidPublicDomain("sarvam.ai"), true);
    assert.equal(isValidPublicDomain("decentro.tech"), true);
    assert.equal(isValidPublicDomain("localhost"), false);
    assert.equal(isValidPublicDomain("my.local"), false);
    assert.equal(isValidPublicDomain("127.0.0.1"), false);
    assert.equal(isValidPublicDomain("invalid domain.com"), false);
  });
});

describe("onboarding, CV parsing & sample contamination prevention", () => {
  it("starts real mode with an empty profile and never leaks demo fields on CV apply", () => {
    const state = makeBaseState("real");
    assert.equal(isUserProfileEmpty(state.profile), true);

    const next = outreachReducer(state, {
      type: "APPLY_REVIEWED_CV",
      extraction: {
        fileName: "real-cv.txt",
        sizeBytes: 240,
        mimeType: "text/plain",
        isScannedWarning: false,
        textLength: 180,
        nameGuess: "Riya Verma",
        email: "riya@example.com",
        colleges: ["DTU"],
        skills: ["TypeScript", "React"],
        companies: [],
        interests: ["Developer Tools"],
        cities: ["New Delhi"],
      },
      selected: {
        applyName: true,
        applyEmail: true,
        applyCollege: true,
        applyCity: true,
        skills: ["TypeScript", "React"],
        companies: [],
        interests: ["Developer Tools"],
      },
    });

    assert.equal(next.profile.name, "Riya Verma");
    assert.equal(next.profile.college, "DTU");
    assert.equal(next.profile.pastCompanies.length, 0);
    assert.ok(!JSON.stringify(next.profile).includes("Aarav"));
    assert.ok(!JSON.stringify(next.profile).includes("BrowserStack"));
  });

  it("handles empty, oversized, unsupported, corrupted, and scanned PDF files safely", async () => {
    const empty = await parseCvFile({
      name: "empty.txt",
      size: 0,
      type: "text/plain",
      arrayBuffer: async () => new ArrayBuffer(0),
      text: async () => "",
    });
    assert.equal(empty.ok, false);

    const huge = await parseCvFile({
      name: "huge.pdf",
      size: 6 * 1024 * 1024,
      type: "application/pdf",
      arrayBuffer: async () => new ArrayBuffer(0),
      text: async () => "",
    });
    assert.equal(huge.ok, false);

    const badExt = await parseCvFile({
      name: "resume.docx",
      size: 100,
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      arrayBuffer: async () => new ArrayBuffer(100),
      text: async () => "",
    });
    assert.equal(badExt.ok, false);

    const badPdfHeader = await parseCvFile({
      name: "fake.pdf",
      size: 16,
      type: "application/pdf",
      arrayBuffer: async () => new TextEncoder().encode("NOT_A_PDF").buffer,
      text: async () => "",
    });
    assert.equal(badPdfHeader.ok, false);

    const validPdfBytes = new TextEncoder().encode("%PDF-1.4\n...").buffer;
    const scannedPdf = await parseCvFile(
      {
        name: "scan.pdf",
        size: 1024,
        type: "application/pdf",
        arrayBuffer: async () => validPdfBytes,
        text: async () => "",
      },
      { extractPdfText: async () => ({ totalPages: 2, text: "   " }) }
    );
    assert.equal(scannedPdf.ok, true);
    if (scannedPdf.ok) {
      assert.equal(scannedPdf.extraction.isScannedWarning, true);
    }

    const brokenPdf = await parseCvFile(
      {
        name: "broken.pdf",
        size: 1024,
        type: "application/pdf",
        arrayBuffer: async () => validPdfBytes,
        text: async () => "",
      },
      {
        extractPdfText: async () => {
          throw new Error("corrupt stream");
        },
      }
    );
    assert.equal(brokenPdf.ok, false);
    if (!brokenPdf.ok) {
      assert.equal(brokenPdf.status, 422);
    }
  });
});

describe("canonicalization, extraction & matching engine", () => {
  it("normalizes Indian cities, colleges, and skills canonically", () => {
    assert.equal(normalizeCity("Bangalore"), "Bengaluru");
    assert.equal(normalizeCity("Gurgaon"), "Gurugram");
    assert.equal(canonicalizeCollege("iitb"), "IIT Bombay");
    assert.equal(canonicalizeSkill("nextjs"), "Next.js");

    const res = extractProfileFromText(
      "Riya Verma\nriya@example.com\nB.Tech IIT Delhi\nIntern at BrowserStack\nTypeScript, Next.js, Python, AI Agents in Bangalore"
    );
    assert.ok(res.colleges.includes("IIT Delhi"));
    assert.ok(res.companies.includes("BrowserStack"));
    assert.ok(res.skills.includes("TypeScript"));
    assert.ok(res.cities.includes("Bengaluru"));

    const proseFalsePos = extractProfileFromText("Want to go explore ts and js ideas in Bangalore");
    assert.equal(proseFalsePos.skills.includes("Go"), false);
    assert.equal(proseFalsePos.skills.includes("TypeScript"), false);
    assert.equal(proseFalsePos.skills.includes("JavaScript"), false);

    const exactShortSkills = extractProfileFromText("Built systems with Go, TS, and JS");
    assert.ok(exactShortSkills.skills.includes("Go"));
    assert.ok(exactShortSkills.skills.includes("TypeScript"));
    assert.ok(exactShortSkills.skills.includes("JavaScript"));
  });

  it("handles empty candidate profiles gracefully without fabricated overlap", () => {
    const empty = createEmptyProfile();
    const ranked = rankFoundersForUser(empty, records);
    assert.equal(ranked.length, records.length);
    assert.equal(ranked[0].score, 0);
    assert.equal(ranked[0].isProfileIncomplete, true);
  });

  it("distinguishes exact institution vs IIT network, avoids substring bugs, and breaks ties deterministically", () => {
    const itProfile: UserProfile = {
      ...createEmptyProfile(),
      college: "IT Institute",
      skills: ["TypeScript"],
    };
    const rankedIt = rankFoundersForUser(itProfile, records);
    const iitFounder = rankedIt.find((r) => r.record.id === "sarvam-vivek");
    assert.ok(iitFounder);
    // "IT Institute" must NOT substring-match "IIT Delhi"
    assert.equal(
      iitFounder.connections.some((c) => c.category === "education"),
      false
    );

    const ranked = rankFoundersForUser(sampleProfile, records);
    assert.ok(ranked[0].scoreBreakdown.length >= 4);
    assert.ok(ranked[0].score >= ranked[ranked.length - 1].score);
  });
});

describe("drafting, manual edit preservation, template validation & Ollama guardrails", () => {
  it("never fabricates sample names on empty profile and preserves edits on tone switch", () => {
    const empty = createEmptyProfile();
    const rankedEmpty = rankFoundersForUser(empty, records);
    const emptyDraft = buildEmailDraft(rankedEmpty[0], empty, "builder");
    assert.ok(!emptyDraft.body.includes("Aarav"));
    assert.ok(!emptyDraft.body.includes("IIT Delhi"));

    const ranked = rankFoundersForUser(sampleProfile, records);
    let state = makeBaseState("demo");
    const targetId = ranked[0].record.id;
    state = outreachReducer(state, {
      type: "GENERATE_DRAFTS",
      founderIds: [targetId],
      rankedFounders: ranked,
    });

    state = outreachReducer(state, {
      type: "UPDATE_DRAFT_TEXT",
      founderId: targetId,
      subject: "Custom Subject Line",
      body: `Hi ${ranked[0].record.founderName.split(" ")[0]},\n\n${state.drafts[targetId].aiConnectionSentence}\n\nCustom paragraph I wrote myself.`,
      notes: "Important note",
    });

    // Switch tone -> preserves manual subject, custom paragraph, and notes
    state = outreachReducer(state, {
      type: "SWITCH_TONE",
      tone: "alumni",
      founderId: targetId,
      rankedFounders: ranked,
    });
    assert.equal(state.drafts[targetId].subject, "Custom Subject Line");
    assert.ok(state.drafts[targetId].body.includes("Custom paragraph I wrote myself."));
    assert.equal(state.drafts[targetId].notes, "Important note");
    assert.ok(state.drafts[targetId].versions.length >= 1);

    // Undo restores previous version
    state = outreachReducer(state, { type: "UNDO_DRAFT_VERSION", founderId: targetId });
    assert.ok(state.drafts[targetId].body.includes("Custom paragraph I wrote myself."));
  });

  it("preserves metadata on explicit regeneration and validates templates + Ollama output", () => {
    const ranked = rankFoundersForUser(sampleProfile, records);
    const sprintoMatch = ranked.find((r) => r.record.startupName === "Sprinto");
    assert.ok(sprintoMatch);

    let state = makeBaseState("demo");
    state = outreachReducer(state, {
      type: "GENERATE_DRAFTS",
      founderIds: [sprintoMatch.record.id],
      rankedFounders: ranked,
    });
    state = outreachReducer(state, {
      type: "UPDATE_DRAFT_TEXT",
      founderId: sprintoMatch.record.id,
      notes: "Keep this note",
    });
    state = outreachReducer(state, {
      type: "GENERATE_DRAFTS",
      founderIds: [sprintoMatch.record.id],
      rankedFounders: ranked,
      forceOverwrite: true,
    });
    assert.equal(state.drafts[sprintoMatch.record.id].notes, "Keep this note");

    const invalidTpl = validateTemplate("Hi {{unknown_var}}", "Body {{startup}}");
    assert.equal(invalidTpl.valid, false);
    assert.deepEqual(invalidTpl.unsupportedTokens, ["{{unknown_var}}"]);

    const rendered = applyTemplateVars("Hi {{first_name}} at {{startup}}", sprintoMatch, sampleProfile, "Hook.");
    assert.equal(rendered, "Hi Girish at Sprinto");

    const badOllama = validateOllamaSentence(
      "As a Stanford graduate who worked at Google, I admire Sprinto.",
      sprintoMatch,
      sampleProfile
    );
    assert.equal(badOllama.valid, false);
  });
});

describe("scheduling, pipeline state machine, previews & storage migrations", () => {
  it("computes real ISO timestamps in Asia/Kolkata and rejects disabled/past windows", () => {
    const fixedNow = new Date("2026-12-05T04:00:00Z"); // 9:30 AM IST Saturday
    const cfg = createDefaultSchedule(fixedNow);
    const res = assignScheduleTimestamps(["sarvam-vivek", "composio-soham"], cfg, fixedNow);
    assert.equal(res.error, undefined);
    assert.ok(res.assignments["sarvam-vivek"].scheduledForIso.endsWith("Z"));
    assert.ok(new Date(res.assignments["sarvam-vivek"].scheduledForIso).getTime() > fixedNow.getTime());

    const disabledCfg = {
      ...cfg,
      windows: Object.fromEntries(
        Object.entries(cfg.windows).map(([k, v]) => [k, { ...v, enabled: false }])
      ) as typeof cfg.windows,
    };
    const invalid = validateScheduleConfig(disabledCfg, fixedNow);
    assert.equal(invalid.valid, false);

    // Timezone offset check
    const istIso = toIsoTimestampInTimezone("2026-12-06", 600, "Asia/Kolkata"); // 10:00 AM IST = 04:30 UTC
    assert.equal(istIso, "2026-12-06T04:30:00.000Z");
  });

  it("keeps test preview outcomes separate from contacted outreach status and suppresses follow-ups on reply", async () => {
    const ranked = rankFoundersForUser(sampleProfile, records);
    let state = makeBaseState("demo");
    const id = ranked[0].record.id;

    state = outreachReducer(state, {
      type: "GENERATE_DRAFTS",
      founderIds: [id],
      rankedFounders: ranked,
    });

    // Test preview NEVER marks contacted
    state = outreachReducer(state, {
      type: "RECORD_PREVIEW_OUTCOME",
      founderId: id,
      previewStatus: "preview_created",
      recipient: "me@gmail.com",
      previewUrl: "https://ethereal.email/message/123",
    });
    assert.equal(state.drafts[id].status, "draft");
    assert.equal(state.drafts[id].previewStatus, "preview_created");

    // Manual contacted starts follow-up due dates
    state = outreachReducer(state, {
      type: "UPDATE_OUTREACH_STATUS",
      founderId: id,
      status: "contacted",
      nowIso: "2026-12-05T10:00:00.000Z",
    });
    assert.ok(state.drafts[id].followUps[0].dueAtIso);

    // Replied suppresses queued follow-ups
    state = outreachReducer(state, {
      type: "UPDATE_OUTREACH_STATUS",
      founderId: id,
      status: "replied",
      nowIso: "2026-12-06T10:00:00.000Z",
    });
    assert.ok(state.drafts[id].followUps.every((f) => f.status === "completed"));

    // Protected domain and attachment consent checks in testMailer
    const blocked = await processTestPreview({
      testEmail: "founder@sub.sarvam.ai",
      subject: "Hi",
      body: "Body",
    });
    assert.equal(blocked.status, 403);

    const noConsent = await processTestPreview({
      testEmail: "me@gmail.com",
      subject: "Hi",
      body: "Body",
      consentConfirmed: false,
      attachment: {
        fileName: "cv.pdf",
        mimeType: "application/pdf",
        contentBase64: Buffer.from("%PDF-1.4").toString("base64"),
        sizeBytes: 8,
      },
    });
    assert.equal(noConsent.status, 400);

    const mockedSuccess = await processTestPreview(
      {
        testEmail: "me@gmail.com",
        subject: "Hi",
        body: "Body",
        mode: "ethereal",
      },
      {
        createAccount: async () => ({
          user: "eth@ethereal.email",
          pass: "pw",
          smtp: { host: "smtp.ethereal.email", port: 587, secure: false },
        }),
        sendMail: async () => ({
          messageId: "<1@eth>",
          previewUrl: "https://ethereal.email/message/mocked",
        }),
      }
    );
    assert.equal(mockedSuccess.status, 200);
    assert.equal(mockedSuccess.body.outcome, "preview_created");
  });

  it("handles DNS null-MX, priority 0, DoH fallback, and timeouts accurately", async () => {
    const nullMx = await verifyDomainDns(
      { founderName: "Test Founder", domain: "example.com" },
      {
        resolveMx: async () => [{ priority: 0, exchange: "." }],
        resolveTxt: async () => [],
      }
    );
    assert.equal(nullMx.ok, true);
    if (nullMx.ok) {
      assert.equal(nullMx.data.mxStatus, "null_mx");
      assert.equal(nullMx.data.mxValid, false);
    }

    const prioZero = await verifyDomainDns(
      { founderName: "Vivek Raghavan", domain: "sarvam.ai" },
      {
        resolveMx: async () => [{ priority: 0, exchange: "smtp.google.com" }],
        resolveTxt: async () => [["v=spf1 include:_spf.google.com ~all"]],
      }
    );
    assert.equal(prioZero.ok, true);
    if (prioZero.ok) {
      assert.equal(prioZero.data.mxStatus, "mx_configured");
      assert.equal(prioZero.data.mxRecords[0].priority, 0);
    }

    const timeout = await verifyDomainDns(
      { founderName: "Vivek Raghavan", domain: "sarvam.ai" },
      {
        resolveMx: async () => {
          throw new Error("ETIMEOUT");
        },
        resolveTxt: async () => {
          throw new Error("ETIMEOUT");
        },
        fetchDoh: async () => [],
      }
    );
    assert.equal(timeout.ok, true);
    if (timeout.ok) {
      assert.equal(timeout.data.mxStatus, "dns_timeout");
      assert.equal(timeout.data.mxValid, false);
    }

    const patterns = generateFounderEmailPatterns("Harshil Mathur", "razorpay.com", "growth");
    assert.equal(patterns[0].email, "harshil.mathur@razorpay.com");
  });

  it("recovers from corrupted LocalStorage, migrates v1, deduplicates drafts, and flags ambiguous past chats", () => {
    const corrupt = parsePersistedState("{broken json", "real", DEFAULT_EMAIL_TEMPLATE);
    assert.equal(corrupt.corrupted, true);
    assert.equal(corrupt.state, null);

    const v1 = parsePersistedState(
      JSON.stringify({
        profile: { name: "Neha", skills: ["TypeScript"] },
        drafts: { "sarvam-vivek": { founderId: "sarvam-vivek", subject: "Hi", body: "Hello" } },
      }),
      "real",
      DEFAULT_EMAIL_TEMPLATE
    );
    assert.equal(v1.corrupted, false);
    assert.equal(v1.migratedFromV1, true);
    assert.equal(v1.state?.version, 2);

    const deduped = sanitizeDrafts({
      "a": { founderId: "sarvam-vivek", subject: "1", body: "1" },
      "b": { founderId: "sarvam-vivek", subject: "2", body: "2" },
    });
    assert.equal(Object.keys(deduped).length, 1);

    const ranked = rankFoundersForUser(sampleProfile, records);
    const pastPreview = previewPastChatMatches("Razorpay, Kumar", ranked);
    assert.ok(pastPreview.exact.length === 0); // Razorpay matches 2 founders -> requires confirmation!
    assert.ok(pastPreview.ambiguous.length >= 2);
  });

  it("composes deterministic hero preview copy matching draft templates across tones without timestamps", () => {
    const ranked = rankFoundersForUser(sampleProfile, records);
    const topMatch = ranked[0];
    const builderCopy = composeEmailCopy(topMatch, sampleProfile, "builder");
    const curiousCopy = composeEmailCopy(topMatch, sampleProfile, "curious");
    const builtDraft = buildEmailDraft(topMatch, sampleProfile, "builder");

    assert.equal(builderCopy.subject, builtDraft.subject);
    assert.equal(builderCopy.body, builtDraft.body);
    assert.equal(builderCopy.aiConnectionSentence, builtDraft.aiConnectionSentence);
    assert.notEqual(builderCopy.aiConnectionSentence, curiousCopy.aiConnectionSentence);
    assert.ok(builderCopy.body.includes(builderCopy.aiConnectionSentence));
  });

  it("builds unique multi-sector landing showcase items accurately from the curated dataset", () => {
    const result = buildLandingShowcase(records, 12);
    assert.equal(result.totalFounderCount, records.length);
    assert.ok(result.uniqueStartupCount >= 35);
    assert.equal(result.showcase.length, 12);

    const names = new Set(result.showcase.map((s) => s.startupName));
    assert.equal(names.size, 12);
    const sectors = new Set(result.showcase.map((s) => s.sector));
    assert.ok(sectors.size >= 4);
    assert.ok(result.showcase.every((s) => Boolean(s.founderId) && Boolean(s.city)));
  });

  it("parses and builds workspace query routes safely with invalid-param fallback", () => {
    assert.deepEqual(parseWorkspaceRoute(""), {
      viewMode: "landing",
      activeTab: "overview",
    });
    assert.deepEqual(parseWorkspaceRoute("?view=workspace&tab=directory"), {
      viewMode: "workspace",
      activeTab: "directory",
    });
    assert.deepEqual(parseWorkspaceRoute("?view=hacked&tab=<script>"), {
      viewMode: "landing",
      activeTab: "overview",
    });
    assert.deepEqual(parseWorkspaceRoute("?view=workspace&tab=invalid"), {
      viewMode: "workspace",
      activeTab: "overview",
    });
    assert.equal(buildWorkspaceSearch("landing", "directory"), "");
    assert.equal(
      buildWorkspaceSearch("workspace", "email-lab"),
      "?view=workspace&tab=email-lab"
    );
  });

  it("parses the 1-click sample CV fixture cleanly through parseCvFile without warnings", async () => {
    const raw = createSampleCvText();
    const encoded = new TextEncoder().encode(raw);
    const res = await parseCvFile({
      name: SAMPLE_TEST_CV_FILENAME,
      size: encoded.byteLength,
      type: "text/plain",
      arrayBuffer: async () => encoded.buffer,
      text: async () => raw,
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.extraction.isScannedWarning, false);
      assert.equal(res.extraction.colleges[0], "IIT Bombay");
      assert.ok(res.extraction.companies.includes("Razorpay"));
      assert.ok(res.extraction.skills.includes("TypeScript"));
      assert.ok(res.extraction.cities.includes("Bengaluru"));
    }
  });

  it("clamps stale past weekStartDate, validates malformed dates, rejects spoofed PDFs, and enforces draft target safety", async () => {
    const staleSched = sanitizeSchedule({ weekStartDate: "2020-01-01" });
    assert.ok(staleSched.weekStartDate > "2025-01-01");

    const malformedCheck = validateScheduleConfig({
      ...staleSched,
      weekStartDate: "not-a-date",
    });
    assert.equal(malformedCheck.valid, false);

    const fakePdfBase64 = Buffer.from("NOT_A_REAL_PDF", "utf8").toString("base64");
    const spoofedRes = await processTestPreview({
      testEmail: "candidate@gmail.com",
      subject: "Test",
      body: "Body copy",
      mode: "sandbox",
      consentConfirmed: true,
      attachment: {
        fileName: "resume.pdf",
        mimeType: "application/pdf",
        sizeBytes: 14,
        contentBase64: fakePdfBase64,
      },
    });
    assert.equal(spoofedRes.status, 400);

    const ranked = rankFoundersForUser(sampleProfile, records);
    const id0 = ranked[0].record.id;
    const id1 = ranked[1].record.id;
    let state = makeBaseState("real");
    state = { ...state, profile: sampleProfile };
    state = outreachReducer(state, {
      type: "GENERATE_DRAFTS",
      founderIds: [id0],
      rankedFounders: ranked,
    });
    state = outreachReducer(state, {
      type: "UPDATE_OUTREACH_STATUS",
      founderId: id0,
      status: "contacted",
    });
    // Regenerating batch containing [id0 (contacted), id1 (new)] must focus id1 in draft bucket
    state = outreachReducer(state, {
      type: "GENERATE_DRAFTS",
      founderIds: [id0, id1],
      rankedFounders: ranked,
    });
    assert.equal(state.activeDraftId, id1);
    assert.equal(state.messagesBucket, "draft");

    // Forced template re-apply should clear manuallyEdited flag
    state = outreachReducer(state, {
      type: "UPDATE_DRAFT_TEXT",
      founderId: id1,
      subject: "Edited Subject",
    });
    assert.equal(state.drafts[id1].manuallyEdited, true);
    state = outreachReducer(state, {
      type: "REAPPLY_TEMPLATE",
      onlyUnedited: false,
      rankedFounders: ranked,
    });
    assert.equal(state.drafts[id1].manuallyEdited, false);

    clearRateLimitBuckets();
    const rl1 = checkRateLimit("ip-1", 1, 1000, 100);
    const rl2 = checkRateLimit("ip-1", 1, 1000, 200);
    const rl3 = checkRateLimit("ip-1", 1, 1000, 1500);
    assert.equal(rl1.allowed, true);
    assert.equal(rl2.allowed, false);
    assert.equal(rl3.allowed, true);
    clearRateLimitBuckets();
  });
});
