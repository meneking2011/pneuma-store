"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import SiteBackdrop from "../backdrop/SiteBackdrop";
import SiteHeader from "./SiteHeader";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import PromoBar from "./PromoBar";
import AnalyticsTracker from "./AnalyticsTracker";
import AuthModal from "./AuthModal";
import RefCapture from "./RefCapture";

/** Storefront frame. The Control Center (/control-center) gets none of it. */
export default function StoreChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/control-center")) return <>{children}</>;
  return (
    <>
      <SiteBackdrop />
      <PromoBar />
      <SiteHeader />
      {children}
      <Footer />
      <CartDrawer />
      <AuthModal />
      <AnalyticsTracker />
      <RefCapture />
    </>
  );
}
