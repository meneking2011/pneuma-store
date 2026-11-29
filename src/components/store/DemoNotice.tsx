"use client";

import { useStore } from "./StoreProvider";

/** Honest label shown while the placeholder catalogue is on screen. */
export default function DemoNotice() {
  const { isDemo } = useStore();
  if (!isDemo) return null;
  return (
    <p className="demo-notice" role="note">
      <i /> Demo catalogue. Replace it from Admin.
    </p>
  );
}
