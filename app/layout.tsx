import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

// Design system Phase 1 (22 Dec 2026): Outfit is the one family —
// elegant, a little futuristic. Wired through a CSS variable that
// globals.css actually consumes (the old Geist load was overridden
// by an Arial body rule and never rendered).
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MomentumDesk — AI Revenue Operations",
  description:
    "Leads. Quotes. Invoices. Payments. Collections. One desk for turning enquiries into revenue.",
  openGraph: {
    title: "MomentumDesk — AI Revenue Operations",
    description:
      "AI Revenue Operations for growing businesses. Turn enquiries into revenue.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MomentumDesk — AI Revenue Operations",
    description:
      "AI Revenue Operations for growing businesses. Turn enquiries into revenue.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
