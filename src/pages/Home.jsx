import { useEffect, useRef } from "react";
import { usePageMotion } from "../lib/usePageMotion";
import Hero from "../components/Hero";
import Patch from "../components/Patch";
import About from "../components/About";
import Work from "../components/Work";
import FeaturedProjects from "../components/FeaturedProjects";
import Education from "../components/Education";
import Contact from "../components/Contact";

export default function Home() {
  const scope = useRef(null);
  usePageMotion(scope);
  useEffect(() => {
    document.title = "Swapnil Ranadive (crisplettuce): AI and backend engineer";
  }, []);
  return (
    <div ref={scope}>
      <Hero />
      <Patch />
      <About />
      <Work />
      <FeaturedProjects />
      <Education />
      <Contact />
    </div>
  );
}
