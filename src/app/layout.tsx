import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Pneuma | Reimagine Your Comfort",
  icons: { icon: [{ url: "/icon.png", type: "image/png" }], apple: "/apple-icon.png" },
  openGraph: { title: "Pneuma", description: "Premium solutions for better sleep, stronger posture and a healthier you.", images: ["/brand/email-logo.png"] },
  description: "Premium solutions for better sleep, stronger posture and a healthier you. Sleep, back and neck recovery, plus solar and power.",
};

export const viewport: Viewport = { themeColor: "#050A1F", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} ${inter.variable}`}>{children}</body>
    </html>
  );
}
