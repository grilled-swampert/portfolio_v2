import CodeIcon from "~icons/solar/code-linear";
import ArrowUpRightIcon from "~icons/solar/arrow-right-up-linear";

export default function ProjectList({ items }) {
  return (
    <ul className="border-b border-stem/15">
      {items.map((p) => (
        <li key={p.slug} data-row className="relative">
          <span
            data-rule
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px origin-left bg-stem/15"
          />
          <div
            data-unfurl
            className="grid gap-4 py-10 md:grid-cols-[1fr_1.3fr] md:gap-12"
          >
          <div>
            <h3 className="text-3xl font-semibold leading-tight sm:text-4xl">
              {p.name}
            </h3>
            {p.context && <p className="mt-2 text-leaf">{p.context}</p>}
          </div>
          <div>
            <p className="max-w-measure text-lg">{p.summary}</p>
            <p className="mt-3 text-stem/65">
              <span className="sr-only">Built with </span>
              {p.stack.join(", ")}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {p.githubUrl ? (
                <a
                  href={p.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn bg-stem py-2 text-heart hover:bg-leaf"
                >
                  <CodeIcon aria-hidden="true" className="h-4 w-4" />
                  Code<span className="sr-only"> for {p.name}</span>
                </a>
              ) : (
                <span className="py-2 text-stem/60">Private repository</span>
              )}
              {p.liveUrl && (
                <a
                  href={p.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn border border-stem/30 py-2 hover:border-leaf hover:text-leaf"
                >
                  <ArrowUpRightIcon aria-hidden="true" className="h-4 w-4" />
                  Live site<span className="sr-only"> for {p.name}</span>
                </a>
              )}
            </div>
          </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
