import { useEffect, useRef, useState } from "react";
import { getWaterings, growthFor, WATERED_EVENT } from "../lib/counters";
import { MOTION_OK } from "../lib/motion";
import poster from "../assets/hero-poster.webp";
import posterNarrow from "../assets/hero-poster-narrow.webp";

// Dev only: /?still renders one frame full screen, for regenerating the poster.
const STILL = import.meta.env.DEV && new URLSearchParams(location.search).has("still");

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// The garden behind the hero. The poster is the static first frame and the
// fallback (reduced motion, no WebGL, lost context); the live field fades in
// over it once its first frame is drawn.
export default function HeroGarden() {
  const canvasRef = useRef(null);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!STILL && (!window.matchMedia(MOTION_OK).matches || !webglAvailable())) return;
    if (navigator.connection?.saveData) return;

    let garden = null;
    let cancelled = false;
    let visible = true;
    const cleanups = [];

    const sync = () => {
      if (!garden) return;
      if (visible && !document.hidden) garden.start();
      else garden.stop();
    };

    import("../lib/garden").then(({ createGarden }) => {
      if (cancelled) return;
      try {
        garden = createGarden(canvas, {
          still: STILL,
          onFirstFrame: () => setLive(true),
          onLost: () => setFailed(true),
        });
      } catch {
        setFailed(true);
        return;
      }

      if (import.meta.env.DEV) window.__garden = garden;

      getWaterings()
        .then((total) => garden?.setGrowth(growthFor(total)))
        .catch(() => {});

      const onWatered = (e) => {
        garden?.setGrowth(growthFor(e.detail.total));
        garden?.water();
      };
      window.addEventListener(WATERED_EVENT, onWatered);
      cleanups.push(() => window.removeEventListener(WATERED_EVENT, onWatered));

      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      });
      io.observe(canvas);
      cleanups.push(() => io.disconnect());

      document.addEventListener("visibilitychange", sync);
      cleanups.push(() => document.removeEventListener("visibilitychange", sync));
      sync();
    });

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      garden?.destroy();
      garden = null;
      setLive(false);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={
        STILL
          ? "fixed inset-0 z-[100] bg-loam"
          : "pointer-events-none absolute inset-0"
      }
    >
      {!STILL && (
        // The poster is a frame rendered from this same scene (dev: /?still).
        <picture>
          <source media="(max-width: 767px)" srcSet={posterNarrow} />
          <img
            src={poster}
            alt=""
            decoding="async"
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-bottom"
          />
        </picture>
      )}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
          STILL || (live && !failed) ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
