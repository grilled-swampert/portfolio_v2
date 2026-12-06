import { useEffect, useRef } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import Home from "./pages/Home";
import ProjectsPage from "./pages/ProjectsPage";
import NotFound from "./pages/NotFound";
import {
  gsap,
  MOTION_OK,
  ScrollTrigger,
  scrollToTarget,
  startSmoothScroll,
} from "./lib/motion";

// Scrolls to the hash target (or the top) on navigation, and lets each new
// page settle in from the soil instead of snapping into place.
function RouteEffects() {
  const { pathname, hash } = useLocation();
  const firstRender = useRef(true);
  const lastPath = useRef(pathname);

  useEffect(() => {
    const pageChanged = lastPath.current !== pathname;
    lastPath.current = pathname;

    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    scrollToTarget(target || 0, { immediate: pageChanged || firstRender.current });

    if (pageChanged && !firstRender.current && window.matchMedia(MOTION_OK).matches) {
      gsap.fromTo(
        "#main",
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", clearProps: "transform,opacity" }
      );
    }
    if (pageChanged) requestAnimationFrame(() => ScrollTrigger.refresh());
    firstRender.current = false;
  }, [pathname, hash]);

  return null;
}

export default function App() {
  useEffect(() => startSmoothScroll(), []);

  return (
    <BrowserRouter>
      <RouteEffects />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-heart focus:px-4 focus:py-2 focus:text-stem"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route
            path="/contact"
            element={<Navigate to={{ pathname: "/", hash: "#contact" }} replace />}
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <SiteFooter />
    </BrowserRouter>
  );
}
