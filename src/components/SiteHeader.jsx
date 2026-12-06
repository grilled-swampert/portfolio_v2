import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { person } from "../content";

const nav = [
  { label: "Work", to: "/#work" },
  { label: "Projects", to: "/#projects" },
  { label: "Contact", to: "/#contact" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu whenever we navigate
  useEffect(() => setOpen(false), [location]);

  return (
    <header className="sticky top-0 z-40 bg-loam/90 text-heart backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between">
        <Link
          to="/"
          className="font-display text-xl font-semibold tracking-tight"
          style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
        >
          {person.handle}
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-heart/80 transition-colors hover:text-rib"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={person.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn bg-rib py-2 text-stem hover:bg-heart"
          >
            Resume
          </a>
        </nav>

        <button
          type="button"
          className="-mr-2 rounded-full px-3 py-2 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Main"
          className="wrap flex flex-col gap-1 pb-5 md:hidden"
        >
          {nav.map((item) => (
            <Link key={item.to} to={item.to} className="py-2 text-lg">
              {item.label}
            </Link>
          ))}
          <a
            href={person.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 text-lg text-rib"
          >
            Resume
          </a>
        </nav>
      )}
    </header>
  );
}
