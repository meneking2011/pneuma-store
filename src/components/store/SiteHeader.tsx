"use client";

import Link from "next/link";
import { useStore } from "./StoreProvider";
import Brand from "./Brand";
import { useCustomer } from "./CustomerProvider";
import CurrencyPicker from "./CurrencyPicker";

export default function SiteHeader() {
  const { count, openDrawer, categories } = useStore();
  const customer = useCustomer();
  const initial = (customer.name || customer.user?.email || "?").trim().charAt(0).toUpperCase();
  return (
    <header className="nav glass site-nav">
      <Brand height={34} />
      <nav aria-label="Main">
        <Link href="/shop">Shop</Link>
        {categories.slice(0, 3).map((c) => (
          <Link key={c.slug} href={`/collections/${c.slug}`} className="nav-extra">{c.name}</Link>
        ))}
      </nav>
      <CurrencyPicker />
      {customer.user ? (
        <Link href="/account" className="acct-chip" aria-label="Your account">
          {customer.user.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={customer.user.photoURL} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span>{initial}</span>
          )}
        </Link>
      ) : (
        <button type="button" className="acct-signin" onClick={() => customer.openAuth()}>Sign in</button>
      )}
      <button type="button" className="bag" onClick={openDrawer} aria-label={`Open bag, ${count} items`}>
        Bag <span className="bag-count">{count}</span>
      </button>
    </header>
  );
}
