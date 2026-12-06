import { Link } from "react-router-dom";
import { projects } from "../content";
import ProjectList from "./ProjectList";
import SplitText from "./SplitText";

export default function FeaturedProjects() {
  const featured = projects.filter((p) => p.featured);
  return (
    <section id="projects" aria-labelledby="projects-title" className="wrap py-20 sm:py-28">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <SplitText id="projects-title" className="text-4xl font-semibold sm:text-5xl" text="Projects" />
        <Link to="/projects" className="text-leaf underline underline-offset-4 hover:text-stem">
          All {projects.length} projects
        </Link>
      </div>
      <ProjectList items={featured} />
    </section>
  );
}
