import Hero from "../components/Hero";
import Patch from "../components/Patch";
import About from "../components/About";
import Work from "../components/Work";
import FeaturedProjects from "../components/FeaturedProjects";
import Education from "../components/Education";
import Contact from "../components/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <Patch />
      <About />
      <Work />
      <FeaturedProjects />
      <Education />
      <Contact />
    </>
  );
}
