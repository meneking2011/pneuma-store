"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCustomer } from "./CustomerProvider";
import CountBadge from "./CountBadge";
import { useUnread } from "../../lib/customer/useUnread";

/** Profile icon in the header. Opens a small dropdown with account links (or sign-in options for visitors). */
export default function ProfileMenu() {
  const customer = useCustomer();
  const unread = useUnread();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const user = customer.user;
  const label = customer.name || user?.email || "";
  const initial = label.trim().charAt(0).toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="pf" ref={box}>
      <button type="button" className="pf-btn" aria-haspopup="menu" aria-expanded={open} aria-label="Profile" onClick={() => setOpen((v) => !v)}>
        {user?.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
        ) : user ? (
          <span>{initial || "?"}</span>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="8.5" r="3.6" />
            <path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" />
          </svg>
        )}
        {!open ? <CountBadge n={unread.total} className="corner" /> : null}
      </button>
      {open ? (
        <div className="pf-menu glass" role="menu">
          {user ? (
            <div className="pf-who">
              <b>{customer.name || "Your account"}</b>
              {user.email ? <small>{user.email}</small> : null}
            </div>
          ) : (
            <div className="pf-who">
              <b>{customer.guest ? "Guest" : "Welcome"}</b>
              <small>Sign in to save bookmarks and see orders</small>
            </div>
          )}
          {user ? (
            <>
              <Link role="menuitem" href="/account" onClick={() => setOpen(false)}>My account</Link>
              <Link role="menuitem" href="/account/orders" onClick={() => setOpen(false)}>Orders &amp; tracking<CountBadge n={unread.ordersUnread} /></Link>
              <Link role="menuitem" href="/account/bookmarks" onClick={() => setOpen(false)}>Bookmarks</Link>
              {unread.isAffiliate ? <Link role="menuitem" href="/affiliate/dashboard" onClick={() => setOpen(false)}>Dashboard<CountBadge n={unread.affiliateUnread} /></Link> : null}
              <Link role="menuitem" href="/affiliate" onClick={() => setOpen(false)}>Earn as an affiliate</Link>
              <Link role="menuitem" href="/checkout" onClick={() => setOpen(false)}>Checkout</Link>
              <Link role="menuitem" href="/track" onClick={() => setOpen(false)}>Find an order</Link>
              <button role="menuitem" type="button" className="pf-out" onClick={() => { setOpen(false); void customer.logOut(); }}>Sign out</button>
            </>
          ) : (
            <>
              <button role="menuitem" type="button" className="pf-primary" onClick={() => { setOpen(false); customer.openAuth(); }}>Sign in or create account</button>
              <Link role="menuitem" href="/account/bookmarks" onClick={() => setOpen(false)}>Bookmarks</Link>
              <Link role="menuitem" href="/track" onClick={() => setOpen(false)}>Find an order</Link>
              <Link role="menuitem" href="/checkout" onClick={() => setOpen(false)}>Checkout</Link>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
