"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "./StoreProvider";
import Brand from "./Brand";
import CurrencyPicker from "./CurrencyPicker";
import ProfileMenu from "./ProfileMenu";
import { useCustomer } from "./CustomerProvider";

export default function SiteHeader() {
  const { count, openDrawer, categories } = useStore();
  const customer = useCustomer();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMenu(false));
  }, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  return (
    <>
      <header className="nav glass site-nav">
        <Brand height={36} />
        <nav className="nav-links" aria-label="Main">
          <Link href="/shop">Shop</Link>
          {categories.slice(0, 3).map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`}>{c.name}</Link>
          ))}
          <Link href="/track">Track order</Link>
        </nav>
        <div className="nav-actions">
          <button type="button" className="nav-menu-btn" aria-label="Menu" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu((v) => !v)}>
            {menu ? "Close" : "Menu"}
          </button>
          <CurrencyPicker />
          <ProfileMenu />
          <button type="button" className="bag" onClick={openDrawer} aria-label={count > 0 ? `Open bag, ${count} item${count === 1 ? "" : "s"}` : "Open bag, empty"}>
            Bag {count > 0 ? <span className="bag-count">{count}</span> : null}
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
          <div className="mm-sep" />
          {customer.user ? (
            <>
              <div className="mm-who"><b>{customer.name || "Your account"}</b>{customer.user.email ? <small>{customer.user.email}</small> : null}</div>
              <Link href="/account">My account</Link>
              <Link href="/account/orders">Orders &amp; tracking</Link>
              <Link href="/account/bookmarks">Bookmarks</Link>
              <Link href="/affiliate">Earn as an affiliate</Link>
              <button type="button" className="mm-out" onClick={() => { setMenu(false); void customer.logOut(); }}>Sign out</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => { setMenu(false); customer.openAuth(); }}>Sign in or create account</button>
              <Link href="/account/bookmarks">Bookmarks</Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
