"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "./StoreProvider";
import Brand from "./Brand";
import CurrencyPicker from "./CurrencyPicker";
import ProfileMenu from "./ProfileMenu";
import { useCustomer } from "./CustomerProvider";
import CountBadge from "./CountBadge";
import { useUnread } from "../../lib/customer/useUnread";

export default function SiteHeader() {
  const { count, openDrawer, categories } = useStore();
  const customer = useCustomer();
  const unread = useUnread();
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
        <Brand height={36} />
        <nav className="nav-links" aria-label="Main">
          <Link href="/shop" onClick={() => setMenu(false)}>Shop</Link>
          {categories.slice(0, 3).map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} onClick={() => setMenu(false)}>{c.name}</Link>
          ))}
          <Link href="/track">Track order</Link>
        </nav>
        <div className="nav-actions">
          <button type="button" className="nav-menu-btn" aria-label="Menu" aria-expanded={menu} aria-controls="mobile-menu" onClick={() => setMenu((v) => !v)}>
            {menu ? "Close" : "Menu"}
            {!menu ? <CountBadge n={unread.total} className="corner" /> : null}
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
          <Link href="/shop" onClick={() => setMenu(false)}>Shop</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} onClick={() => setMenu(false)}>{c.name}</Link>
          ))}
          <Link href="/track" onClick={() => setMenu(false)}>Track an order</Link>
          <div className="mm-sep" />
          {customer.user ? (
            <>
              <div className="mm-who"><b>{customer.name || "Your account"}</b>{customer.user.email ? <small>{customer.user.email}</small> : null}</div>
              <Link href="/account" onClick={() => setMenu(false)}>My account</Link>
              <Link href="/account/orders" onClick={() => setMenu(false)}>Orders &amp; tracking<CountBadge n={unread.ordersUnread} /></Link>
              <Link href="/account/bookmarks" onClick={() => setMenu(false)}>Bookmarks</Link>
              {unread.isAffiliate ? <Link href="/affiliate/dashboard" onClick={() => setMenu(false)}>Dashboard<CountBadge n={unread.affiliateUnread} /></Link> : null}
              <Link href="/affiliate" onClick={() => setMenu(false)}>Earn as an affiliate</Link>
              <button type="button" className="mm-out" onClick={() => { setMenu(false); void customer.logOut(); }}>Sign out</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => { setMenu(false); customer.openAuth(); }}>Sign in or create account</button>
              <Link href="/account/bookmarks" onClick={() => setMenu(false)}>Bookmarks</Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
