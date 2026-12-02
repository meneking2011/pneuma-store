import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./store.css";
import StoreProvider from "@/components/store/StoreProvider";
import StoreChrome from "@/components/store/StoreChrome";
import CustomerProvider from "@/components/store/CustomerProvider";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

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
      <body className={`${jakarta.variable} ${inter.variable}`}>
        <StoreProvider>
          <CustomerProvider>
            <StoreChrome>{children}</StoreChrome>
          </CustomerProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
