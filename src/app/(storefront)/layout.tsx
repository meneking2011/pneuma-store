import type { ReactNode } from "react";
import CustomerProvider from "@/components/store/CustomerProvider";
import StoreProvider from "@/components/store/StoreProvider";
import StoreChrome from "@/components/store/StoreChrome";
import Footer from "@/components/store/Footer";
import "../store.css";

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <CustomerProvider>
        <StoreChrome footer={<Footer />}>{children}</StoreChrome>
      </CustomerProvider>
    </StoreProvider>
  );
}
