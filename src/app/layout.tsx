import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://25aralik2004.vercel.app"),
  title: "25 Aralık 2026 · Petek Hanım",
  description: "25 Aralık 2004 arşivinden özel bir yayın.",
  icons: {
    icon: "/sakura-icon.svg",
  },
  openGraph: {
    title: "Petek Hanım'a · 25 Aralık",
    description: "25 Aralık 2004 arşivinden özel bir yayın...",
    url: "https://25aralik2004.vercel.app",
    type: "website",
    images: [
      {
        url: "/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "Petek Hanım'a · 25 Aralık Özel Yayın",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Petek Hanım'a · 25 Aralık",
    description: "25 Aralık 2004 arşivinden özel bir yayın...",
    images: ["/og-cover.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${cormorant.variable} ${jakarta.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-[#fdf9f6] font-sans text-[#2e2026] antialiased selection:bg-[#f2c6d4]/50 selection:text-[#2e2026]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
