import { useGSAP } from "@gsap/react";
import { gsap, ScrollTrigger, MOTION_OK, ease } from "./motion";

/**
 * Scroll choreography for a page, driven by data attributes inside `scope`:
 *  [data-split]        heading words rise like shoots (once)
 *  [data-stem]         a stem line grows down alongside the scroll (scrub)
 *  [data-rings]        growth rings spread out from the centre (once)
 *  [data-row]          a project row: its rule draws, then the row unfurls (once)
 */
export function usePageMotion(scope) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray("[data-split]:not([data-split-manual])").forEach((el) => {
          gsap.from(el.querySelectorAll(".split-word"), {
            yPercent: 110,
            duration: 0.9,
            ease: ease.enter,
            stagger: 0.06,
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          });
        });

        gsap.utils.toArray("[data-stem]").forEach((stem) => {
          gsap.fromTo(
            stem,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              scrollTrigger: {
                trigger: stem.parentElement,
                start: "top 70%",
                end: "bottom 70%",
                scrub: 0.8,
              },
            }
          );
        });

        gsap.utils.toArray("[data-rings]").forEach((rings) => {
          gsap.from(rings.children, {
            scale: 0,
            duration: 0.9,
            ease: ease.soft,
            stagger: 0.12,
            scrollTrigger: { trigger: rings, start: "top 80%", once: true },
          });
        });

        gsap.utils.toArray("[data-row]").forEach((row) => {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: row, start: "top 85%", once: true },
          });
          tl.from(row.querySelector("[data-rule]"), {
            scaleX: 0,
            duration: 0.8,
            ease: ease.soft,
          }).from(
            row.querySelector("[data-unfurl]"),
            {
              clipPath: "inset(0% 0% 100% 0%)",
              y: 12,
              duration: 0.9,
              ease: ease.enter,
            },
            0.25
          );
        });
      });

      // Triggers were created after layout; measure against the final page.
      requestAnimationFrame(() => ScrollTrigger.refresh());
      return () => mm.revert();
    },
    { scope }
  );
}
