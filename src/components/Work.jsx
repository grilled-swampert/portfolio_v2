import { work } from "../content";
import SplitText from "./SplitText";

// Growth rings: newest role is the outer ring. Phase 2 grows them on scroll.
export default function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="bg-stem text-heart">
      <div className="wrap py-20 sm:py-28">
        <SplitText id="work-title" className="text-4xl font-semibold sm:text-5xl" text="Work" />

        <ol className="relative mt-14 space-y-16">
          {/* The stem the rings grow along; it lengthens as you scroll. */}
          <span
            data-stem
            aria-hidden="true"
            className="absolute bottom-0 left-7 top-7 hidden w-px origin-top bg-rib/30 md:block"
          />
          {work.map((job, i) => (
            <li
              key={job.id}
              className="grid gap-6 md:grid-cols-[12rem_1fr] md:gap-12"
            >
              <div className="flex items-start gap-4 md:flex-col">
                <span
                  aria-hidden="true"
                  data-rings
                  className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border border-rib/40 bg-stem"
                >
                  {Array.from({ length: work.length - i }).map((_, r) => (
                    <span
                      key={r}
                      className="absolute rounded-full border border-rib/40"
                      style={{ inset: `${(r + 1) * 6}px` }}
                    />
                  ))}
                </span>
                <p className="text-heart/70">
                  <time>{job.start}</time> to <time>{job.end}</time>
                </p>
              </div>

              <div>
                <h3 className="text-2xl font-semibold sm:text-3xl">{job.org}</h3>
                <p className="mt-1 text-rib">{job.role}</p>

                {job.highlight && (
                  <p className="mt-6">
                    <span className="font-display text-5xl font-semibold text-rib">
                      {job.highlight.value}
                    </span>
                    <span className="ml-3 text-heart/70">{job.highlight.label}</span>
                  </p>
                )}

                <ul className="mt-6 max-w-measure list-disc space-y-3 pl-5 text-heart/85 marker:text-rib/60">
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
