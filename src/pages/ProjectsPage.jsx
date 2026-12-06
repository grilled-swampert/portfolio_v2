import { useEffect } from "react";
import { projects } from "../content";
import ProjectList from "../components/ProjectList";

export default function ProjectsPage() {
  useEffect(() => {
    document.title = "Projects by Swapnil Ranadive";
  }, []);
  return (
    <section aria-labelledby="all-projects-title" className="wrap py-16 sm:py-24">
      <h1 id="all-projects-title" className="text-5xl font-semibold sm:text-7xl">
        Projects
      </h1>
      <p className="mb-12 mt-4 max-w-measure text-lg text-stem/80">
        Everything I&rsquo;ve built that&rsquo;s worth a look, newest ideas first.
      </p>
      <ProjectList items={projects} />
    </section>
  );
}
