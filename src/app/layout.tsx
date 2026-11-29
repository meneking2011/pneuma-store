import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./store.css";
import SiteBackdrop from "@/components/backdrop/SiteBackdrop";
import StoreProvider from "@/components/store/StoreProvider";
import SiteHeader from "@/components/store/SiteHeader";
import CartDrawer from "@/components/store/CartDrawer";
import DemoNotice from "@/components/store/DemoNotice";
import Footer from "@/components/store/Footer";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pneuma | Reimagine Your Comfort",
  description: "Premium solutions for better sleep, stronger posture and a healthier you. Sleep, back and neck recovery, plus solar and power.",
};

export const viewport: Viewport = { themeColor: "#050A1F", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} ${inter.variable}`}>
        <StoreProvider>
          <SiteBackdrop />
          <SiteHeader />
          {children}
          <Footer />
          <CartDrawer />
          <DemoNotice />
        </StoreProvider>
      </body>
    </html>
  );
}
