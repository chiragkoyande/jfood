import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Mukta } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  variable: "--font-mukta",
  display: "swap",
  weight: ["400", "500", "700"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "Jagruti Foods · Order Management",
    template: "%s · Jagruti Foods",
  },
  description:
    "Private order, customer and production management for Jagruti Foods.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  applicationName: "Jagruti Foods",
  icons: {
    icon: "/brand/jagruti-mark.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#3a1117",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-IN"
      className={`${mukta.variable} ${fraunces.variable} ${plexMono.variable}`}
    >
      <body className="antialiased">
        {children}
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            style: {
              borderRadius: "8px",
              border: "1px solid rgba(107, 24, 34, 0.18)",
              fontFamily: "var(--font-mukta), sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}
