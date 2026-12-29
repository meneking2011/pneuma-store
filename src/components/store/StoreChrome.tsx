"use client";

import { Suspense, type ReactNode } from "react";
import LazyBackdrop from "../backdrop/LazyBackdrop";
import SiteHeader from "./SiteHeader";
import CartDrawer from "./CartDrawer";
import PromoBar from "./PromoBar";
import AnalyticsTracker from "./AnalyticsTracker";
import AuthModal from "./AuthModal";
import RefCapture from "./RefCapture";

/** Shared storefront frame; the admin routes use a separate route-group layout. */
export default function StoreChrome({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <>
      <LazyBackdrop />
      <PromoBar />
      <SiteHeader />
      {children}
      {footer}
      <CartDrawer />
      <AuthModal />
      <Suspense fallback={null}>
        <AnalyticsTracker />
      </Suspense>
      <RefCapture />
    </>
  );
}
