import SmoothScroll from "@/components/immersive/SmoothScroll";
import LazyDive from "@/components/immersive/LazyDive";
import LazyHero from "@/components/store/LazyHero";
import HomeFeatured from "@/components/store/HomeFeatured";
import HomeCollections from "@/components/store/HomeCollections";

export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      <LazyHero />
      <LazyDive />
      <HomeFeatured />
      <HomeCollections />
    </>
  );
}
