import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Devanagari, Noto_Sans_Oriya } from "next/font/google";
import { Providers } from "./providers";
import { RegisterServiceWorker } from "@/components/pwa";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Hindi and Odia for the public website's language switch; not preloaded, fetched only when used.
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "600", "700"], variable: "--font-deva", display: "swap", preload: false });
const odia = Noto_Sans_Oriya({ subsets: ["oriya"], weight: ["400", "600", "700"], variable: "--font-odia", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "ChefoTrack — attendance and field tracking for real teams", template: "%s · ChefoTrack" },
  description:
    "ChefoTrack by ChefoTech: geofenced attendance, honest live tracking during working hours, breaks, leaves and reports — with an Android app for your field team.",
  icons: { icon: "/chefotech-logo.png", apple: "/app-icons/apple-180.png" },
  appleWebApp: { capable: true, title: "ChefoTrack", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1F5FAF", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${deva.variable} ${odia.variable}`}>
      <body className="min-h-dvh font-sans">
        <Providers>{children}</Providers>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
