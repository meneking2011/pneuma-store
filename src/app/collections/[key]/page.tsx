import { notFound } from "next/navigation";
import ShopView from "@/components/store/ShopView";
import { COLLECTION_LABEL, type CollectionKey } from "@/lib/catalog/types";

export function generateStaticParams() {
  return Object.keys(COLLECTION_LABEL).map((key) => ({ key }));
}

export default async function CollectionPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!(key in COLLECTION_LABEL)) notFound();
  return <ShopView forced={key as CollectionKey} />;
}
