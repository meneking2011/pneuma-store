"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "./StoreProvider";
import Brand from "./Brand";
import CurrencyPicker from "./CurrencyPicker";
import ProfileMenu from "./ProfileMenu";

export default function SiteHeader() {
  const { count, openDrawer, categories } = useStore();
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  return (
    <>
      <header className="nav glass site-nav">
        <Brand height={34} />
        <nav className="nav-links" aria-label="Main">
          <Link onClick={() => setMenu(false)} href="/shop">Shop</Link>
          {categories.slice(0, 3).map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`}>{c.name}</Link>
          ))}
          <Link onClick={() => setMenu(false)} href="/track">Track order</Link>
        </nav>
        <div className="nav-actions">
          <button type="button" className="nav-menu-btn" aria-label="Menu" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu((v) => !v)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
              {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
          <CurrencyPicker />
          <ProfileMenu />
          <button type="button" className="bag" onClick={openDrawer} aria-label={`Open bag, ${count} items`}>
            Bag <span className="bag-count">{count}</span>
          </button>
        </div>
      </header>

      <div className={`mobile-menu${menu ? " open" : ""}`} id="mobile-menu" aria-hidden={!menu}>
        <button type="button" className="mobile-menu-backdrop" aria-label="Close menu" tabIndex={menu ? 0 : -1} onClick={() => setMenu(false)} />
        <nav className="mobile-menu-panel glass" aria-label="Menu">
          <Link onClick={() => setMenu(false)} href="/shop">Shop</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`}>{c.name}</Link>
          ))}
          <Link onClick={() => setMenu(false)} href="/track">Track an order</Link>
        </nav>
      </div>
    </>
  );
}
