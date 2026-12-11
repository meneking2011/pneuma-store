import ShopView from "@/components/store/ShopView";
import { DEFAULT_CATEGORIES } from "@/lib/catalog/types";

export function generateStaticParams() {
  return DEFAULT_CATEGORIES.map((c) => ({ key: c.slug }));
}

// Categories added in the Control Center are rendered on demand (dynamicParams is on by default).
export default async function CollectionPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <ShopView forced={key} />;
}
