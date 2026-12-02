"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "./StoreProvider";
import Brand from "./Brand";
import { useCustomer } from "./CustomerProvider";
import CurrencyPicker from "./CurrencyPicker";

export default function SiteHeader() {
  const { count, openDrawer, categories } = useStore();
  const customer = useCustomer();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const initial = (customer.name || customer.user?.email || "?").trim().charAt(0).toUpperCase();

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  return (
    <>
      <header className="nav glass site-nav">
        <Brand height={44} />
        <nav className="nav-links" aria-label="Main">
          <Link href="/shop">Shop</Link>
          {categories.slice(0, 3).map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`}>{c.name}</Link>
          ))}
          <Link href="/track">Track order</Link>
        </nav>
        <div className="nav-actions">
          <button type="button" className="nav-menu-btn" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu((v) => !v)}>
            {menu ? "Close" : "Menu"}
          </button>
          <CurrencyPicker />
          {customer.user ? (
            <Link href="/account" className="acct-chip nav-acct" aria-label="Your account">
              {customer.user.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={customer.user.photoURL} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span>{initial}</span>
              )}
            </Link>
          ) : (
            <button type="button" className="acct-signin nav-acct" onClick={() => customer.openAuth()}>Sign in</button>
          )}
          <button type="button" className="bag" onClick={openDrawer} aria-label={`Open bag, ${count} items`}>
            Bag <span className="bag-count">{count}</span>
          </button>
        </div>
      </header>

      <div className={`mobile-menu${menu ? " open" : ""}`} id="mobile-menu" aria-hidden={!menu}>
        <button type="button" className="mobile-menu-backdrop" aria-label="Close menu" tabIndex={menu ? 0 : -1} onClick={() => setMenu(false)} />
        <nav className="mobile-menu-panel glass" aria-label="Menu">
          <Link href="/shop">Shop</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`}>{c.name}</Link>
          ))}
          <Link href="/track">Track an order</Link>
          <Link href="/account/bookmarks">Bookmarks</Link>
          {customer.user ? (
            <>
              <Link href="/account/orders">My orders</Link>
              <Link href="/account">Account{customer.name ? ` · ${customer.name}` : ""}</Link>
            </>
          ) : (
            <button type="button" onClick={() => { setMenu(false); customer.openAuth(); }}>Sign in or create account</button>
          )}
        </nav>
      </div>
    </>
  );
}
