import { about } from "../content";

export default function About() {
  return (
    <section aria-labelledby="about-title" className="wrap py-16 sm:py-24">
      <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
        <h2 id="about-title" className="text-4xl font-semibold sm:text-5xl">
          About
        </h2>
        <div className="max-w-measure space-y-5 text-lg leading-relaxed">
          {about.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
