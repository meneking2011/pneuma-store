import type { ReactNode } from "react";
import { preconnect, preload } from "react-dom";
import CustomerProvider from "@/components/store/CustomerProvider";
import StoreProvider from "@/components/store/StoreProvider";
import StoreChrome from "@/components/store/StoreChrome";
import Footer from "@/components/store/Footer";
import "../store.css";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  // Start the two things the home page waits for as early as possible: the product list, and the picture server.
  preload("/api/catalog", { as: "fetch", crossOrigin: "anonymous" });
  preconnect("https://res.cloudinary.com");
  return (
    <StoreProvider>
      <CustomerProvider>
        <StoreChrome footer={<Footer />}>{children}</StoreChrome>
      </CustomerProvider>
    </StoreProvider>
  );
}
