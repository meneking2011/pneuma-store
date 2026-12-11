import { Suspense } from "react";
import ReferralPageContent from "./ReferralPageContent";

async function ReferralFromParams({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ReferralPageContent code={code} />;
}

export default function ReferralPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<main className="inner"><div className="aff-card glass"><p>Checking your code…</p></div></main>}>
      <ReferralFromParams params={params} />
    </Suspense>
  );
}
