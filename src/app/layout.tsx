import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Bricolage_Grotesque } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { profile } from "@/content/profile";
import { identityGraph, jsonLd } from "@/lib/seo";
import { getPosts } from "@/lib/blog";
import "./globals.css";
import "./experience.css";
import "./showcase.css";
import "./interactive.css";
import "./blog.css";
import "./stack.css";
import { SmoothScroll } from "@/components/animations/SmoothScroll";
import { Cursor } from "@/components/animations/Cursor";
import { CommandPalette } from "@/components/interactive/CommandPalette";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(profile.url),
  title: {
    default: "Wajahat Naqvi | Full-Stack Developer",
    template: "%s — Wajahat Naqvi",
  },
  description:
    "Wajahat Naqvi is a full-stack developer in Lahore, Pakistan, building web applications end to end with React, Next.js, TypeScript, PHP, Laravel, REST and GraphQL APIs, and third-party integrations including Shopify.",
  keywords: [
    "Wajahat Naqvi",
    "Full-Stack Developer",
    "Full-Stack Web Developer",
    "React Developer",
    "Next.js Developer",
    "Laravel Developer",
    "PHP Developer",
    "API Integration",
    "Shopify Integration",
    "GraphQL",
    "Ecommerce Developer",
    "Lahore Pakistan",
  ],
  authors: [
    { name: "Wajahat Naqvi", url: "https://wajahatalinaqvi.github.io/" },
  ],
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": "/blog/rss.xml" },
  },
  openGraph: {
    title: "Wajahat Naqvi | Full-Stack Developer",
    description:
      "Full-stack developer building web applications end to end: React and Next.js interfaces, Laravel and PHP backends, APIs, and integrations.",
    url: "/",
    siteName: "Wajahat Naqvi",
    type: "profile",
    locale: "en_US",
    images: [
      {
        url: "/images/social-card.png",
        width: 1200,
        height: 630,
        alt: "Wajahat Naqvi | Full-Stack Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wajahat Naqvi | Full-Stack Developer",
    description:
      "Full-stack developer in Lahore, Pakistan: React, Next.js, Laravel, APIs and integrations.",
    images: ["/images/social-card.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { "max-image-preview": "large" },
  },
  icons: { icon: "/icon.svg" },
  verification: { google: "tEo1fM4wNdMSfOtfsmYj9SyXsNDRicm3eKm-3C_vpFg" },
};
export const viewport: Viewport = {
  themeColor: "#E4E7E1",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable}`}
    >
      <body id="top">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
        <SmoothScroll />
        <Cursor />
        <CommandPalette
          articles={getPosts().map(({ slug, title, tags }) => ({
            slug,
            title,
            tags,
          }))}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd(identityGraph())}
        />
      </body>
    </html>
  );
}
