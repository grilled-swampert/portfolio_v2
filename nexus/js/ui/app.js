// Wires the interface together: intro, HUD, panel, modals, palette, labels, tooltip,
// keyboard, the text-portfolio fallback and a couple of easter eggs.
import { CONFIG } from "../config.js";
import { bus } from "../events.js";
import { STATE_LABEL } from "../game/systems/evolution.js";
import { $, esc, html, raw, setHTML } from "./dom.js";
import { LOGO } from "./icons.js";
import { Hud } from "./hud.js";
import { Panel } from "./panels.js";
import { Navigation } from "./navigation.js";
import { CommandPalette } from "./commandPalette.js";
import { renderClassic, showClassic } from "./classicView.js";
import { PermitOffice } from "./permit.js";
import { Modal } from "./navigation.js";
import { horn } from "./sound.js";
import { BOTTLE_NOTES } from "../data/bottles.js";

export function initUI({ model, profile }) {
  let city = null;
  let explored = false;
  const getCity = () => city;

  // ── actions shared by buttons, shortcuts and the palette ───────
  const actions = {
    select: (id, projectId) => {
      if (!id || !city) return;
      nav.closeTopModal();
      if (projectId) {
        city.select(id);
        panel.open(id, projectId);
      } else city.select(id);
    },
    district: (id) => {
      nav.closeTopModal();
      panel.close();
      city?.focusDistrict(id);
    },
    map: () => (nav.mapModal.isOpen() ? nav.mapModal.close() : nav.mapModal.open()),
    projects: () => nav.projModal.open(),
    directory: () => nav.dirModal.open(),
    help: () => nav.helpModal.open(),
    palette: () => (palette.isOpen() ? palette.close() : palette.open()),
    profile: () => actions.select("hq"),
    resume: () => actions.select("records-office"),
    rotate: (d) => city?.rotate(d),
    reset: () => {
      panel.close();
      city?.resetCamera();
    },
    zoomIn: () => city?.zoomIn(),
    zoomOut: () => city?.zoomOut(),
    fullscreen: () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => toast("Fullscreen isn't available here."));
    },
    classic: () => {
      location.hash = "classic";
    },
    closeClassic: () => {
      history.pushState("", document.title, location.pathname + location.search);
      route();
    },
    toggleMotion: () => {
      city?.setAmbient(!CONFIG.ambientMotion);
      toast(CONFIG.ambientMotion ? "Ambient motion on." : "Ambient motion off: traffic parked, lights steady.");
    },
    toggleLabels: () => $("#labels").classList.toggle("is-off"),
    explore: () => explore(),
    aurora: () => {
      city?.aurora(true);
      actions.sky(22);
    },
    sky: (h) => {
      city?.setHour(h);
      toast(h === null ? "The sky follows your clock again." : "Previewing the sky. Search “follow my clock” to go back.");
    },
  };

  const hud = new Hud({
    model,
    onPickMinimap: (p) => {
      if (p.district) actions.district(p.district);
      else city?.focusGrid(p.grid.x, p.grid.y);
    },
  });
  const panel = new Panel({ model, profile, getCity });
  const nav = new Navigation({ model, profile, actions, getCity });
  const permits = new PermitOffice({ model, profile, track: (m) => nav.track(m), toast });
  actions.permit = (lot) => {
    panel.close();
    permits.open(lot);
  };
  bus.on("city:lot", ({ lot }) => actions.permit(lot));
  const palette = new CommandPalette({ model, actions });
  renderClassic({ model, profile });

  // one delegated click handler for every [data-action]
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action;
    const map = {
      select: () => actions.select(el.dataset.id, el.dataset.project),
      district: () => actions.district(el.dataset.id),
      "close-panel": () => panel.close(),
      "zoom-in": actions.zoomIn,
      "zoom-out": actions.zoomOut,
      "rotate-left": () => actions.rotate(-1),
      "rotate-right": () => actions.rotate(1),
      "close-classic": actions.closeClassic,
    };
    const fn = map[a] || actions[a];
    if (fn) {
      if (el.tagName === "A") e.preventDefault();
      fn();
    }
  });

  nav.bindKeys({
    isBlocked: () => !explored || palette.isOpen() || !$("#classic").hidden,
    onEscape: () => {
      if (palette.isOpen()) return palette.close();
      if (nav.closeTopModal()) return;
      if (panel.isOpen()) return panel.close();
      if (!$("#classic").hidden && city) return actions.closeClassic();
    },
  });

  window.addEventListener("resize", () => panel.syncInset());

  // ── intro ─────────────────────────────────────────────────────
  const intro = $("#intro");
  setHTML(
    intro,
    html`<div class="intro__vignette"></div>
      <div class="intro__card">
        <div class="intro__logo">${raw(LOGO)}<h1 class="intro__title">crisplettuce</h1></div>
        <div class="intro__actions">
          <button class="btn btn--primary" data-action="explore" id="explore-btn">Explore City</button>
          <a class="btn" href="#classic" data-action="classic">View portfolio as text</a>
        </div>
        <p class="intro__hint">Every building is a piece of work.
          <br />Drag to pan · scroll to zoom · <kbd>Q</kbd> <kbd>E</kbd> rotate · <kbd>Ctrl</kbd> <kbd>K</kbd> search</p>
      </div>`
  );

  function explore() {
    if (explored) return;
    explored = true;
    intro.classList.add("is-gone");
    setTimeout(() => (intro.hidden = true), 500);
    hud.show();
    city?.setDrift(false);
    $("#labels").classList.remove("is-intro");
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    toast(coarse ? "Drag to pan, pinch to zoom, tap a building." : "Drag to pan, scroll to zoom, click a building. Press ? for shortcuts.", 4200);
    setTimeout(() => $(".hud-btn")?.focus({ preventScroll: true }), 50);
  }

  window.addEventListener("keydown", (e) => {
    if (!explored && e.key === "Enter" && document.activeElement === document.body) explore();
  });

  // ── district labels in the world ──────────────────────────────
  const labels = $("#labels");
  labels.classList.add("is-intro");
  setHTML(
    labels,
    html`${model.districts.map((d) => html`<div class="city-label" data-d="${d.id}" style="--district:${d.color}">${d.name}</div>`)}`
  );
  const labelEls = [...labels.children];
  bus.on("camera:change", (v) => {
    if (!city) return;
    const show = v.zoom <= 1.05;
    for (const el of labelEls) {
      const c = model.districtCenter[el.dataset.d];
      const s = city.gridToScreen(c.x, c.y, 70);
      el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px) translate(-50%, -50%)`;
      el.classList.toggle("is-hidden", !show);
    }
  });

  // ── tooltip ───────────────────────────────────────────────────
  const tip = $("#tooltip");
  bus.on("city:hover", (h) => {
    if (!h) {
      tip.hidden = true;
      return;
    }
    if (h.building) {
      const b = h.building;
      const d = model.districtById[b.district];
      tip.style.setProperty("--district", d.color);
      setHTML(
        tip,
        html`<div class="tooltip__name">${b.name}</div><div class="tooltip__meta">${d.name}${b.projects.length ? ` · ${b.projects.length} project${b.projects.length > 1 ? "s" : ""}` : ""}</div>
          <span class="status status--${b.state}">${STATE_LABEL[b.state]}</span>`
      );
    } else if (h.lot) {
      const d = model.districtById[h.lot.district];
      tip.style.setProperty("--district", d.color);
      setHTML(tip, html`<div class="tooltip__name">Vacant plot ${h.lot.n}</div><div class="tooltip__meta">${d.name} · Deciding what to build upon. Click to propose a project here</div>`);
    } else if (h.prop) {
      tip.style.setProperty("--district", "#76A65E");
      const text = {
        cat: ["A cat", "It was here before the city."],
        fountain: ["Fountain", "Click for a splash."],
        wheel: ["The Big Wheel", "Rides are free tonight."],
        carousel: ["Carousel", "Round and round."],
        whale: ["A whale", "Say hello."],
        ufo: ["Unidentified", "Quick, click it."],
        bottle: ["A bottle", "Washed up on the shore. There's a note inside."],
        rainbow: ["A monsoon rainbow", "Make a wish."],
        lighthouse: ["The lighthouse", "The keeper signals all night. Dots and dashes…"],
        statue: ["A statue", "Its eyes seem to follow you round the park."],
        glitch: ["Missing texture", "This tile didn't load properly."],
        leviathan: ["The glowing sea", "Something very large is down there."],
        isle: ["Lantern Isle", "An empty island at the end of the sea link."],
      }[h.prop];
      setHTML(tip, html`<div class="tooltip__name">${text[0]}</div><div class="tooltip__meta">${text[1]}</div>`);
    }
    tip.hidden = false;
    const w = tip.offsetWidth;
    const hgt = tip.offsetHeight;
    const x = Math.min(window.innerWidth - w - 8, h.sx + 16);
    const y = h.sy + 18 + hgt > window.innerHeight - 8 ? h.sy - hgt - 12 : h.sy + 18;
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  });
  bus.on("city:select", () => (tip.hidden = true));

  // ── toast ─────────────────────────────────────────────────────
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg, ms = 2800) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), ms);
  }

  // ── easter eggs ───────────────────────────────────────────────
  // Found secrets are remembered on this device, and counted out loud the first time.
  const SECRETS = ["cat", "fountain", "wheel", "carousel", "whale", "ufo", "konami", "rainbow", "bottle", "morse", "statue", "glitch", "leviathan", "dream"];
  const found = new Set();
  try {
    for (const k of JSON.parse(localStorage.getItem("nexus:secrets") || "[]")) if (SECRETS.includes(k)) found.add(k);
  } catch {
    /* storage unavailable: count for this visit only */
  }
  const secretsLine = () => {
    const n = found.size;
    const text = n === 0 ? "There are a few secrets hidden around the city." : n === SECRETS.length ? `All ${n} secrets found. The city salutes you.` : `Secrets found: ${n} of ${SECRETS.length}.`;
    document.querySelectorAll("[data-secrets]").forEach((el) => (el.textContent = text));
  };
  secretsLine();
  function discover(kind, msg, ms = 3400) {
    if (!found.has(kind)) {
      found.add(kind);
      try {
        localStorage.setItem("nexus:secrets", JSON.stringify([...found]));
      } catch {
        /* ignore */
      }
      secretsLine();
      const n = found.size;
      msg += n === SECRETS.length ? `  ★ All ${n} secrets found!` : `  ★ Secret ${n} of ${SECRETS.length}`;
      ms += 1200;
      if (n === SECRETS.length && city) city.fireworks(null, null, 10);
    }
    toast(msg, ms);
  }

  let catClicks = 0;
  let wheelClicks = 0;
  bus.on("city:easter", ({ kind }) => {
    if (kind === "wheel") {
      wheelClicks++;
      const lines = ["Fireworks over the pier!", "Again? The city has fireworks to spare.", "The Big Wheel is now running at deploy speed."];
      discover("wheel", lines[(wheelClicks - 1) % lines.length]);
    } else if (kind === "carousel") discover("carousel", "The carousel speeds up. Somewhere, a horse is very dizzy.");
    else if (kind === "whale") discover("whale", "The whale says hello. It's been watching the ships.");
    else if (kind === "ufo") discover("ufo", "You spotted the UFO. It panicked and left. It was only looking for good code.");
    else if (kind === "cat") {
      catClicks++;
      const lines = [
        "Mrrp. The cat has been here longer than the city.",
        "The cat is reviewing your pull request.",
        "The cat recommends shipping on a Friday. Don't.",
        "The cat has approved this portfolio.",
      ];
      discover("cat", lines[(catClicks - 1) % lines.length]);
    } else if (kind === "rainbow") discover("rainbow", "A monsoon rainbow. You made a wish; the city didn't peek.");
    else if (kind === "bottle") openBottle();
    else if (kind === "lighthouse") toast(found.has("morse") ? "The keeper waves back. AHOY!" : "The keeper is spelling something in Morse code. Type what it says.", 4200);
    else if (kind === "statue") discover("statue", "You stare at the statue. The statue stares back. It doesn't blink.");
    else if (kind === "glitch") discover("glitch", "You found a hole in the render. Underneath: the tile grid, the road graph the cars follow, and every building as code.", 4200);
    else if (kind === "leviathan") discover("leviathan", "An eye opens in the sea, looks right at you, and sinks. Best not tell the harbour master.", 4200);
    else if (kind === "isle") toast("Lantern Isle: an empty island at the end of the sea link, kept for whatever gets built next.", 4200);
    else if (kind === "fountain") discover("fountain", CONFIG.ambientMotion ? "Splash." : "The fountain is resting (ambient motion is off).");
  });
  // message in a bottle: a note, a ship's horn, and a way to send one back
  const bottleModal = nav.track(new Modal("bottle", "Message in a bottle"));
  let notes = 0;
  function openBottle() {
    horn();
    const note = BOTTLE_NOTES[notes++ % BOTTLE_NOTES.length];
    const mail = `mailto:${profile.email}?subject=${encodeURIComponent("A message in a bottle")}`;
    setHTML(
      bottleModal.body,
      html`<p class="bottle__paper">${note}</p>
        <p class="bottle__sign">Washed up on the shore of crisplettuce</p>
        <div class="bottle__actions">
          <a class="btn btn--primary" href="${mail}">Send one back</a>
          <button class="btn" data-close>Toss it back</button>
        </div>`
    );
    bottleModal.open();
    discover("bottle", "A ship's horn sounds across the harbour.");
  }

  // the lighthouse spells a word in Morse; typing it (or searching it) answers
  const answer = () => {
    discover("morse", "AHOY to you too! The lighthouse keeper is delighted.", 4000);
    city?.answerLighthouse();
    horn();
  };
  actions.ahoy = answer;
  let typed = "";
  window.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === "ahoy") {
      typed = "";
      answer();
    }
  });

  // the small hours: the city dreams
  bus.on("city:dream", () => discover("dream", "It's the small hours. The city is dreaming of what it could be.", 4400));

  // the first shower of the visit gets a word, and a hint when it clears
  let rains = 0;
  bus.on("city:weather", ({ raining }) => {
    if (raining && rains++ === 0) toast("Monsoon showers over crisplettuce. Umbrellas out.", 3600);
    if (!raining && rains === 1 && !found.has("rainbow")) toast("The rain's stopping. Look out to sea.", 3600);
  });

  const konami = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let kpos = 0;
  window.addEventListener("keydown", (e) => {
    kpos = e.key.toLowerCase() === konami[kpos] ? kpos + 1 : e.key.toLowerCase() === konami[0] ? 1 : 0;
    if (kpos === konami.length) {
      kpos = 0;
      discover("konami", "Cheat accepted: every lot in the city is now zoned for ambition.", 4000);
      if (city) {
        const hq = model.districtCenter.hq;
        city.fireworks(hq.x, hq.y, 8);
      }
    }
  });

  // ── routing: #classic shows the text portfolio ────────────────
  function route() {
    const classic = location.hash === "#classic";
    showClassic(classic);
    if (!classic && city) requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }
  window.addEventListener("hashchange", route);
  route();

  bus.on("city:select", () => {
    if (!explored) explore();
  });

  return {
    attachCity(c) {
      city = c;
      $("#loading").classList.add("is-done");
      setTimeout(() => $("#loading").remove(), 500);
      city.setDrift(true);
      panel.syncInset();
      if (location.hash.startsWith("#b=")) {
        explore();
        actions.select(decodeURIComponent(location.hash.slice(3)));
      } else if (location.hash !== "#classic") $("#explore-btn")?.focus({ preventScroll: true });
      window.dispatchEvent(new Event("resize"));
    },
    cityFailed(err) {
      $("#loading").remove();
      renderClassic({ model, profile, cityAvailable: false });
      showClassic(true);
      const note = document.createElement("p");
      note.className = "classic__note";
      note.innerHTML = `The interactive city couldn't start in this browser (${esc(err && err.message ? err.message : "graphics unavailable")}), so here is the text version.`;
      $("#classic .classic__page").prepend(note);
    },
  };
}
