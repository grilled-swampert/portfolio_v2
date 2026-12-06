import { useEffect, useRef } from "react";
import { usePageMotion } from "../lib/usePageMotion";
import SplitText from "../components/SplitText";
import { projects } from "../content";
import ProjectList from "../components/ProjectList";

export default function ProjectsPage() {
  const scope = useRef(null);
  usePageMotion(scope);
  useEffect(() => {
    document.title = "Projects by Swapnil Ranadive";
  }, []);
  return (
    <section ref={scope} aria-labelledby="all-projects-title" className="wrap py-16 sm:py-24">
      <SplitText
        as="h1"
        id="all-projects-title"
        className="text-5xl font-semibold sm:text-7xl"
        text="Projects"
      />
      <p className="mb-12 mt-4 max-w-measure text-lg text-stem/80">
        Everything I&rsquo;ve built that&rsquo;s worth a look, newest ideas first.
      </p>
      <ProjectList items={projects} />
    </section>
  );
}
