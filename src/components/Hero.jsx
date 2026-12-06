import { Link } from "react-router-dom";
import DocumentIcon from "~icons/solar/document-text-linear";
import { person, pitch } from "../content";

export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-loam text-heart"
    >
      <div className="wrap pb-28 pt-20 sm:pb-36 sm:pt-28">
        <h1
          id="hero-title"
          className="max-w-[11ch] text-[clamp(3.5rem,11vw,9.5rem)] font-semibold leading-[0.92] tracking-[-0.03em]"
        >
          hey, I&rsquo;m {person.short}.
        </h1>
        <p className="mt-8 max-w-measure text-xl leading-relaxed text-heart/85 sm:text-2xl">
          {pitch}
        </p>
        <p className="mt-4 text-heart/60">
          Online I go by {person.handle}. I live in {person.location}.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/#projects" className="btn bg-rib text-stem hover:bg-heart">
            See the work
          </Link>
          <a
            href={person.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn border border-heart/30 text-heart hover:border-rib hover:text-rib"
          >
            <DocumentIcon aria-hidden="true" className="h-5 w-5" />
            Read my resume
          </a>
        </div>
      </div>
      {/* Soil line: the page grows from soil (above) into light (below). */}
      <div
        aria-hidden="true"
        className="h-24 bg-gradient-to-b from-loam to-heart sm:h-32"
      />
    </section>
  );
}
