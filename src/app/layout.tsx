import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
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
  title: "25 Aralık 2026 · Petek Hanım",
  description:
    "22. yaşında sakuralar eşliğinde dünyaya senin adına açacak bir çiçek.",
  openGraph: {
    title: "Petek Hanım'a Özel · 25 Aralık 2026",
    description: "22. yaşın için naif bir sürpriz, iyilik seçimin ve 2027 zaman kapsülü.",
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
      </body>
    </html>
  );
}
