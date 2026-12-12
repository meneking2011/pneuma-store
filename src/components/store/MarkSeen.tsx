"use client";

import { useEffect } from "react";
import { useUnread, type SeenKind } from "../../lib/customer/useUnread";

/** Put this on a page: while the shopper is looking at it, its "new" counter is cleared. */
export default function MarkSeen({ kind }: { kind: SeenKind }) {
  const { markSeen, ordersUnread, affiliateUnread } = useUnread();
  const pending = kind === "orders" ? ordersUnread : affiliateUnread;
  useEffect(() => {
    markSeen(kind);
  }, [markSeen, kind, pending]);
  return null;
}
