import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://supreme-ai-app.vercel.app"),
  title: "Supreme AI — Supreme Facility Management",
  description:
    "Supreme AI — the official intelligent assistant of Supreme Facility Management Ltd (L. V. Shinde Group). Ask about IFM, transportation, food solutions, staffing and more.",
  keywords: ["Supreme Facility Management", "L. V. Shinde Group", "facility management", "Pune", "IFM", "AI assistant"],
  icons: {
    icon: [{ url: "/logo.png", type: "image/png" }],
    shortcut: "/logo.png",
    apple: "/logo.png"
  },
  openGraph: {
    title: "Supreme AI — Supreme Facility Management",
    description: "Official AI assistant of Supreme Facility Management Ltd (L. V. Shinde Group)",
    url: "https://supreme-ai-app.vercel.app",
    siteName: "Supreme AI",
    images: ["/logo.png"]
  }
};

export const viewport: Viewport = {
  themeColor: "#B6232A",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark">
      <body className="app-bg min-h-screen">{children}</body>
    </html>
  );
}
