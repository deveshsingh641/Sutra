export const SAMPLE_TEST_CV_FILENAME = "sample-student-cv.txt";

export function createSampleCvText(): string {
  return [
    "Rohan Sharma",
    "rohan.sample@example.com",
    "B.Tech Computer Science, IIT Bombay (2026)",
    "Location: Bengaluru, India",
    "",
    "Experience:",
    "- Software Engineering Intern, Razorpay (Bengaluru) — Built TypeScript and React payment workflow dashboards.",
    "- Open Source Contributor — Next.js, Node.js, PostgreSQL developer tooling and AI Agents.",
    "",
    "Skills: TypeScript, React, Next.js, Python, Node.js, PostgreSQL, AI Agents",
    "Interests: Developer Tools, Agentic AI, Fintech, Open Source",
  ].join("\n");
}
