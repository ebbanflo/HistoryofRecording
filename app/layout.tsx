import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);

  return {
    title: "The History of Recording",
    description: "An interactive journey from the first traced sound wave to streaming, with archival images and original audio demonstrations.",
    metadataBase: base,
    openGraph: {
      title: "The History of Recording",
      description: "From vibration to everywhere — an interactive history of recorded sound.",
      images: [{ url: new URL("/og.png", base), width: 1792, height: 1024, alt: "The History of Recording" }],
      type: "website",
    },
    twitter: { card: "summary_large_image", title: "The History of Recording", description: "From vibration to everywhere.", images: [new URL("/og.png", base)] },
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body>
    </html>
  );
}
