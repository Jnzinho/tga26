import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, VT323 } from "next/font/google";
import "./globals.css";

const pixelify = Pixelify_Sans({
  variable: "--font-pixelify",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Bolão TGA Vaca Amarela",
  description: "O bolão do grupo para o The Game Awards 2026",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${pixelify.variable} ${vt323.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        {children}
        <div className="crt" aria-hidden="true" />
        <span className="crt-badge" aria-hidden="true">
          Vaca Amarela
        </span>
      </body>
    </html>
  );
}
