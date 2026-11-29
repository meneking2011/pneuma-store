import SmoothScroll from "@/components/immersive/SmoothScroll";
import DiveStage from "@/components/immersive/DiveStage";
import HeroVortex from "@/components/store/HeroVortex";
import HomeFeatured from "@/components/store/HomeFeatured";
import HomeCollections from "@/components/store/HomeCollections";

export default function HomePage() {
  return (
    <>
      <SmoothScroll />
      <HeroVortex />
      <DiveStage />
      <HomeFeatured />
      <HomeCollections />
    </>
  );
}
