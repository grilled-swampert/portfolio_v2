import { education } from "../content";
import SplitText from "./SplitText";

export default function Education() {
  return (
    <section aria-labelledby="edu-title" className="wrap py-16 sm:py-24">
      <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
        <SplitText id="edu-title" className="text-4xl font-semibold sm:text-5xl" text="Education" />
        <div>
          <h3 className="text-2xl font-semibold">{education.org}</h3>
          <p className="mt-1">{education.degree}, {education.years}</p>
          <p className="mt-1 text-leaf">CGPA {education.cgpa}</p>
          <ul className="mt-6 max-w-measure list-disc space-y-2 pl-5 marker:text-leaf/60">
            {education.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
