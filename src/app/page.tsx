import Link from "next/link";
import SmoothScroll from "@/components/immersive/SmoothScroll";
import DiveStage from "@/components/immersive/DiveStage";
import HeroVortex from "@/components/store/HeroVortex";
import HomeFeatured from "@/components/store/HomeFeatured";

export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      <HeroVortex />
      <DiveStage />
      <HomeFeatured />
      <section className="home-cols" aria-label="Collections">
        <Link href="/collections/sleep-recovery" className="home-col glass">
          <p className="eyebrow">COLLECTION</p>
          <h2>Sleep &amp; <span>Recovery</span></h2>
          <p>Back and neck support for deeper rest.</p>
          <b>Shop sleep →</b>
        </Link>
        <Link href="/collections/solar" className="home-col glass">
          <p className="eyebrow">COLLECTION</p>
          <h2>Solar &amp; <span>Power</span></h2>
          <p>Sun-charged light, fans and power for anywhere.</p>
          <b>Shop solar →</b>
        </Link>
      </section>
    </>
  );
}
