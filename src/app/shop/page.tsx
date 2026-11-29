import type { Metadata } from "next";
import ShopView from "@/components/store/ShopView";

export const metadata: Metadata = {
  title: "Shop | Pneuma Store",
  description: "Interactive 3D recovery and resilience essentials for sleep, back and neck, plus solar power for the home.",
};

export default function ShopPage() {
  return <ShopView />;
}
