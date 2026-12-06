import { useEffect, useState } from "react";
import GithubIcon from "~icons/logos/github-icon";
import LinkedinIcon from "~icons/logos/linkedin-icon";
import { person } from "../content";
import { countViewOnce } from "../lib/counters";

export default function SiteFooter() {
  const [views, setViews] = useState(null);

  useEffect(() => {
    let live = true;
    countViewOnce()
      .then((v) => live && setViews(v))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <footer className="bg-humus text-heart/70">
      <div className="wrap flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {person.handle}, {new Date().getFullYear()}.
          {views !== null && (
            <span className="text-heart/50">
              {" "}
              {views.toLocaleString()} visits to the patch so far.
            </span>
          )}
        </p>
        <div className="flex items-center gap-3">
          <a
            href={person.links.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="grid h-10 w-10 place-items-center rounded-full bg-heart transition-transform hover:scale-105"
          >
            <GithubIcon aria-hidden="true" className="h-5 w-5" />
          </a>
          <a
            href={person.links.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="grid h-10 w-10 place-items-center rounded-full bg-heart transition-transform hover:scale-105"
          >
            <LinkedinIcon aria-hidden="true" className="h-5 w-5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
