"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useStore } from "./StoreProvider";
import { formatCountdown, remainingMs, type Promo } from "../../lib/catalog/live";

/** Always-on offer; the owner can override or hide it in the Control Center using the "free-gifts" message id. */
const TEN_DAY_OFFER: Promo = { id: "free-gifts", message: "Buy a product and get your money back after 10 days", link: "/shop", active: true, loop: false, loopHours: 0 };
const fetchPromoSpots = async (url: string): Promise<{ remaining: number }> => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not load available offer spots");
  return response.json() as Promise<{ remaining: number }>;
};

/** Slim top banner: rotates through active promos and shows a live countdown (which can loop). */
export default function PromoBar({ audience = "all" }: { audience?: "all" | "affiliates" }) {
  const { promos } = useStore();
  const { data: spots } = useSWR(audience === "all" ? "/api/promo-spots" : null, fetchPromoSpots, {
    fallbackData: { remaining: 10 },
    refreshInterval: 15_000,
    revalidateOnFocus: true,
  });
  const [now, setNow] = useState(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const visible = useMemo(
    () =>
      (audience === "all" && !promos.some((p) => p.id === TEN_DAY_OFFER.id) ? [...promos, TEN_DAY_OFFER] : promos).filter((p) => {
        if (!p.active || !p.message.trim()) return false;
        if ((p.audience ?? "all") !== audience) return false;
        const left = remainingMs(p, now);
        return left === null || left > 0;
      }),
    [promos, now, audience],
  );

  useEffect(() => {
    if (visible.length < 2) return;
    const t = setInterval(() => setIndex((i) => i + 1), 6000);
    return () => clearInterval(t);
  }, [visible.length]);

  const has = visible.length > 0;
  useEffect(() => {
    if (audience !== "all") return;
    document.body.classList.toggle("has-promo", has);
    return () => document.body.classList.remove("has-promo");
  }, [has, audience]);

  if (!has) return null;
  const promo: Promo = visible[index % visible.length];
  const left = remainingMs(promo, now);
  const body = (
    <>
      <span>{promo.message}</span>
      {left !== null ? <b className="promo-count" aria-label="Time left">{formatCountdown(left)}</b> : null}
      {audience === "all" && promo.id === TEN_DAY_OFFER.id ? (
        <b className="promo-count" aria-live="polite">{spots?.remaining ?? 10} {(spots?.remaining ?? 10) === 1 ? "spot" : "spots"} left</b>
      ) : null}
    </>
  );

  return (
    <div className={audience === "all" ? "promo-bar" : "promo-bar promo-inline"} role="status">
      {promo.link ? (
        <Link href={promo.link} className="promo-inner">{body}</Link>
      ) : (
        <div className="promo-inner">{body}</div>
      )}
    </div>
  );
}
