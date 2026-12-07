import type { Metadata } from "next";
import { EB_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const ebGaramond = EB_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "https://sutra-weld.vercel.app")
  ),
  title: "Sutra — Cold Outreach for Indian Startups",
  description:
    "Match with Indian startup founders on shared background, write one honest personalized sentence, review side-by-side, and track every outreach.",
  openGraph: {
    title: "Sutra — Cold Outreach for Indian Startups",
    description:
      "Rank 44 Indian startup founders on shared background, write one factual connection sentence, and preview safely with zero paid API keys.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sutra — Cold Outreach for Indian Startups",
    description:
      "Local-first startup discovery and safe cold-outreach workspace for founders in India.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${ebGaramond.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F3F5F8] text-[#14171C] font-sans selection:bg-[#E8EEFF] selection:text-[#0032FF]">
        {children}
      </body>
    </html>
  );
}
