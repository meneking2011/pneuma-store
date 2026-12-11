import { Suspense } from "react";
import ProductEditor from "./ProductEditor";

async function ProductEditorFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductEditor id={id} />;
}

export default function ProductEditorPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <ProductEditorFromParams params={params} />
    </Suspense>
  );
}
