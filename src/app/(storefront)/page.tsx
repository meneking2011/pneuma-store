import SmoothScroll from "@/components/immersive/SmoothScroll";
import LazyDive from "@/components/immersive/LazyDive";
import HeroVortex from "@/components/store/HeroVortex";
import HomeFeatured from "@/components/store/HomeFeatured";
import HomeCollections from "@/components/store/HomeCollections";

export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      <HeroVortex />
      <LazyDive />
      <HomeFeatured />
      <HomeCollections />
    </>
  );
}
