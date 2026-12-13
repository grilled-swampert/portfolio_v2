import { useRef } from "react";
import { Link } from "react-router-dom";
import { useGSAP } from "@gsap/react";
import DocumentIcon from "~icons/solar/document-text-linear";
import { person, pitch } from "../content";
import { gsap, MOTION_OK, ease } from "../lib/motion";
import SplitText from "./SplitText";
import HeroGarden from "./HeroGarden";

const INTRO_SEEN = "patch:intro-seen";

export default function Hero() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // Germination: a shoot rises out of the soil and pushes the words up.
        // Plays once per visit; later visits to the home page skip it.
        if (!sessionStorage.getItem(INTRO_SEEN)) {
          gsap
            .timeline({
              defaults: { ease: ease.enter },
              // Mark it seen only once it has finished, so an interrupted
              // intro (StrictMode remount, fast navigation) plays again.
              onComplete: () => sessionStorage.setItem(INTRO_SEEN, "1"),
            })
            .fromTo(
              "[data-hero-stem]",
              { scaleY: 0, opacity: 1 },
              { scaleY: 1, duration: 0.45, ease: "power3.inOut" }
            )
            .from(
              "h1 .split-word",
              { yPercent: 110, duration: 0.9, stagger: 0.07 },
              0.25
            )
            // Opacity only, never visibility: the buttons stay clickable throughout.
            .from("[data-hero-follow]", { opacity: 0, y: 14, duration: 0.5, stagger: 0.06 }, 0.55)
            .to("[data-hero-stem]", { opacity: 0, duration: 0.5, ease: "power1.out" }, 1);
        }

        // Scrolling away: the hero content sinks back into the soil.
        gsap.to("[data-hero-content]", {
          y: -60,
          opacity: 0.35,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section
      ref={root}
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-loam text-heart"
    >
      <HeroGarden />
      <div
        aria-hidden="true"
        // Spans only the soil below the buttons (bottom padding + soil line)
        className="wrap pointer-events-none absolute inset-x-0 bottom-0 h-[13rem] sm:h-[17rem]"
      >
        <span
          data-hero-stem
          className="block h-full w-[2px] origin-bottom bg-rib opacity-0"
        />
      </div>

      <div data-hero-content className="wrap relative pb-28 pt-20 sm:pb-36 sm:pt-28">
        <SplitText
          as="h1"
          id="hero-title"
          data-split-manual
          text={`hey, I’m ${person.short}.`}
          className="max-w-[11ch] text-[clamp(3.5rem,11vw,9.5rem)] font-semibold leading-[0.92] tracking-[-0.03em]"
        />
        <p
          data-hero-follow
          className="mt-8 max-w-measure text-xl leading-relaxed text-heart/85 sm:text-2xl"
        >
          {pitch}
        </p>
        <p data-hero-follow className="mt-4 text-heart/60">
          Online I go by {person.handle}. I live in {person.location}.
        </p>
        <div data-hero-follow className="mt-10 flex flex-wrap gap-3">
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

      {/* Soil line: the garden fades from soil into the light page below. */}
      <div
        aria-hidden="true"
        className="relative h-24 bg-gradient-to-b from-loam/0 to-heart sm:h-32"
      />
    </section>
  );
}
