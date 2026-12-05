import { describe, it } from "node:test";
import assert from "node:assert/strict";
import startupsData from "../src/data/startups.json";
import {
  isProtectedStartupEmail,
  isValidEmailAddress,
  isValidPublicDomain,
} from "../src/lib/safety";
import { extractProfileFromText, normalizeCity } from "../src/lib/extractor";
import { rankFoundersForUser } from "../src/lib/matcher";
import {
  applyTemplateVars,
  buildConnectionSentence,
  buildEmailDraft,
} from "../src/lib/emailComposer";
import { generateFounderEmailPatterns } from "../src/lib/emailFinder";
import type { FounderRecord, UserProfile } from "../src/types";

const sampleProfile: UserProfile = {
  name: "Aarav Mehta",
  email: "aarav@gmail.com",
  headline: "Final-year CS builder shipping Next.js, TypeScript & Agentic AI tools",
  college: "IIT Delhi",
  degree: "B.Tech, Computer Science & Engineering",
  graduationYear: "2027",
  city: "Bengaluru",
  hometown: "New Delhi",
  pastCompanies: ["BrowserStack"],
  skills: ["TypeScript", "Next.js", "React", "Python", "AI Agents"],
  interests: ["Agentic AI", "Developer Tools", "Open Source"],
  targetSectors: ["Developer Tools", "Agentic & Voice AI"],
  targetRoles: ["Founding Engineering Intern"],
  outsideWorkAnswer: "Building TypeScript AI agents and open-source developer tools.",
  whyStartupsAnswer: "Want direct ownership in Bengaluru startups.",
  extractedFacts: [],
};

describe("safety validators", () => {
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
    assert.equal(isProtectedStartupEmail("me@example.com"), false);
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

describe("extractor and city normalization", () => {
  it("normalizes Indian city aliases", () => {
    assert.equal(normalizeCity("Bangalore"), "Bengaluru");
    assert.equal(normalizeCity("Gurgaon"), "Gurugram");
    assert.equal(normalizeCity("Delhi"), "New Delhi");
  });

  it("extracts colleges, skills, and companies from CV text", () => {
    const res = extractProfileFromText(
      "Aarav Mehta\naarav@example.com\nB.Tech IIT Delhi\nIntern at BrowserStack\nTypeScript, Next.js, Python, AI Agents in Bangalore"
    );
    assert.ok(res.colleges.includes("IIT Delhi"));
    assert.ok(res.companies.includes("BrowserStack"));
    assert.ok(res.skills.includes("TypeScript"));
    assert.ok(res.skills.includes("Next.js"));
    assert.ok(res.cities.includes("Bengaluru"));
    assert.equal(res.email, "aarav@example.com");
  });
});

describe("matcher, composer, and email pattern finder", () => {
  it("ranks founders with overlapping alma mater, stack, and sector highest", () => {
    const ranked = rankFoundersForUser(sampleProfile, startupsData as FounderRecord[]);
    assert.equal(ranked.length, startupsData.length);
    assert.ok(ranked[0].score >= ranked[ranked.length - 1].score);
    assert.ok(ranked[0].score <= 98 && ranked[ranked.length - 1].score >= 25);
    assert.ok(ranked[0].connections.length > 0);
  });

  it("preserves B2B SaaS and AI casing and generates Day 7/14/21 follow-ups", () => {
    const ranked = rankFoundersForUser(sampleProfile, startupsData as FounderRecord[]);
    const sprintoMatch = ranked.find((r) => r.record.startupName === "Sprinto");
    assert.ok(sprintoMatch);
    const draft = buildEmailDraft(sprintoMatch, sampleProfile, "builder");
    assert.ok(draft.body.includes(draft.aiConnectionSentence));
    assert.ok(!draft.body.includes("b2b saas"));
    assert.equal(draft.followUps.length, 3);
    assert.deepEqual(
      draft.followUps.map((f) => f.day),
      [7, 14, 21]
    );

    const alumniSentence = buildConnectionSentence(sprintoMatch, sampleProfile, "alumni");
    assert.ok(!alumniSentence.includes("automated security compliance") || alumniSentence.length > 20);

    const rendered = applyTemplateVars("Hi {{first_name}} at {{startup}}", sprintoMatch, sampleProfile, "Hook.");
    assert.equal(rendered, "Hi Girish at Sprinto");
  });

  it("prioritizes first@domain for early-stage teams and first.last@domain for growth teams", () => {
    const small = generateFounderEmailPatterns("Vivek Raghavan", "https://www.sarvam.ai", "small");
    assert.equal(small[0].email, "vivek@sarvam.ai");

    const growth = generateFounderEmailPatterns("Harshil Mathur", "razorpay.com", "growth");
    assert.equal(growth[0].email, "harshil.mathur@razorpay.com");

    const singleName = generateFounderEmailPatterns("Pawan", "topmate.io", "small");
    assert.equal(singleName[0].email, "pawan@topmate.io");
  });
});
