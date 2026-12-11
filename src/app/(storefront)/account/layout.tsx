"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useCustomer } from "@/components/store/CustomerProvider";

const TABS = [
  { href: "/account", label: "Profile" },
  { href: "/account/orders", label: "Orders & tracking" },
  { href: "/account/bookmarks", label: "Bookmarks" },
  { href: "/track", label: "Find an order" },
];

export default function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const c = useCustomer();
  return (
    <main className="inner">
      <header className="inner-head">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h1>{c.user ? `Hi, ${c.name || "there"}` : "Your account"}</h1>
      </header>
      <nav className="acct-tabs" aria-label="Account">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className={pathname === t.href ? "on" : ""}>{t.label}</Link>
        ))}
        <Link href="/checkout">Checkout</Link>
      </nav>
      {children}
    </main>
  );
}
