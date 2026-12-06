import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Every animation in the site lives inside this media condition, so
// reduced-motion visitors get the finished, static page.
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export const ease = {
  enter: "power4.out",
  soft: "power3.out",
};

let lenis = null;

export function startSmoothScroll() {
  if (lenis || !window.matchMedia(MOTION_OK).matches) return () => {};

  lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // Re-measure once web fonts settle; they change heading heights.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
    lenis = null;
  };
}

export function scrollToTarget(target, { immediate = false } = {}) {
  if (lenis) {
    // Lenis honours each section's CSS scroll-margin-top, which already clears
    // the sticky header, so no extra offset here.
    lenis.scrollTo(target, { immediate });
  } else if (target === 0) {
    window.scrollTo(0, 0);
  } else {
    target.scrollIntoView();
  }
}

export { gsap, ScrollTrigger };
