# The Patch: portfolio revamp plan

A portfolio that is also a small garden everyone shares. Every visitor tends the same patch of lettuce (crisplettuce), and the patch remembers them.

Status: draft for discussion. Nothing is built yet.

---

## 1. Art direction

**Visual thesis.** "A garden everyone tends." The site starts out quiet and dark, like soil at night. It brightens and grows as people visit, scroll and water it.

**Palette** (tokens, not final hex values)
- `soil`: near-black with a green tint (main background)
- `leaf`: crisp lettuce green (primary)
- `chlorophyll`: bright lime (accent, used rarely: CTAs and live signals)
- `paper`: warm cream (body text on dark)
- `clay`: muted terracotta (warnings, the harvest marker)

**Type**
- Display: a soft, slightly wonky variable serif (for example Fraunces with its SOFT axis) for headings and "hey, I'm Swap"
- Body: a clean sans
- Data: a mono font for live counters, timestamps and the harvest log, so live data looks like instruments in a greenhouse

**Hero focal asset.** One Three.js canvas: a field of leaf blades swaying in a shader-driven wind. The cursor is a breeze. The shared lettuce in the middle is visibly bigger or smaller depending on today's global waterings.

**Motion narrative.** Seed, then sprout, then grow, then harvest. Every section reveal is a small "growing in" (text rises like shoots, cards unfold like leaves). Nothing just fades.

**Engines**
- GSAP + ScrollTrigger for all choreography
- Lenis as the only smooth-scroll engine. Swap `@studio-freight/lenis` for the current `lenis` package.
- Three.js only in the hero, paused when offscreen or the tab is hidden, with a static poster as the fallback

**Accessibility floor**
- All content is real HTML and readable without JavaScript or WebGL
- `prefers-reduced-motion` turns off Lenis and scrubbed timelines and shows final states
- The normal cursor stays. The garden cursor is an extra, never a replacement.

---

## 2. The global mechanics (what connects visitors)

| Mechanic | What the visitor sees | What it replaces |
|---|---|---|
| **Water the patch** | A hold-to-water button. Your drops land on the shared lettuce, and other people's drops rain in live. | CLICK ME |
| **Daily harvest** | At midnight (IST) the patch is harvested and logged: "Harvest #142: 3,204 waterings, 18 countries." A small harvest log is browsable. | view counter |
| **Live tenders** | "4 tending now." Other visitors' cursors show as tiny seedlings drifting across the page, about 10 updates a second. | crewmate follower |
| **Your plant** | Your first visit plants a seed that's yours (anonymous id kept in your browser). It's there when you come back, slightly bigger. | — |
| **Leave a sprout** (phase 2) | Leave a 40-character note plus an optional city. It grows as a sprout in the guest patch. Rate-limited and filtered. | — |
| **Season** (optional) | The accent colour shifts with the harvest count or real seasons, the same for everyone. | theme picker |

**Privacy.** No IPs are stored. Country comes from the edge request header and is kept only as a count. Visitors get random vegetable names ("anonymous radish"), never real identities.

---

## 3. Page structure

0. **Germination intro** (≤1.2 s, skippable): a seed splits, a shoot rises, the hero settles in. Nav and the main message are usable from the first frame.
1. **Hero:** "hey, I'm Swap" + a one-line real pitch (applied AI and backend engineer: GraphRAG, data pipelines, DevOps) + CTAs (Resume, See the work) + the garden canvas + a live strip: `4 tending · 1,208 waterings today · next harvest in 06:12:40`.
2. **Tend the patch:** the water mechanic, your plant, and the harvest log.
3. **About:** 3–4 sentences, real and specific.
4. **Work, as growth rings:** a pinned section where each role (CollegeStreet, CitiusCloud, FOSSEE) is a ring that grows outward as you scroll, with the impact numbers up front (7h → <1h, −80% regression effort).
5. **Projects, as plots:** a sticky stacked-card sequence. Each plot has a real screenshot, the problem, the stack and links. Featured: Credence, Crypto Data Pipeline, Slate Board, RAG QA Bot. "All plots" goes to /projects.
6. **Roots:** education and hackathons (KJSCE 9.61, Honors in Data Science, Mumbai Hacks / SIH finalist).
7. **Guest patch** (phase 2): the sprouts others left.
8. **Contact, "send a seed packet":** a short form + links. The footer shows the live patch status.

---

## 4. Architecture

- **Frontend:** React + Vite (kept). One `content.js` file holds all copy, roles and projects, which removes today's duplication. React Router uses `<Link>`, with GSAP page transitions.
- **Realtime backend:** a Cloudflare Worker + one Durable Object ("the Patch") using hibernatable WebSockets. It holds today's waterings, presence, harvest history and sprouts, and runs a daily alarm that does the harvest. Free tier is enough for portfolio traffic.
  - Alternative: Supabase Realtime + Postgres, if you'd rather have a dashboard and SQL.
- **Graceful fallback:** if the socket fails, the site shows the last known numbers from a plain HTTP endpoint, and watering still works locally and syncs later.
- **Hosting:** the site stays on Vercel and the Worker runs separately, or move everything to Cloudflare. Your call.

---

## 5. Assets

The design skill rules out illustrations drawn by hand in SVG, CSS or canvas, so the garden art comes from proper image assets:
- lettuce growth stages (5–6 transparent PNGs)
- the seedling cursor sprite (a small animated loop) and a watering-drop sprite
- a hero poster image (the static fallback for the Three.js field)
- real project screenshots (yours, from the running apps)

Source: a sprite or image generation tool (see recommended plugins), or art you supply. Where each asset came from is recorded in `src/assets/CREDITS.md`.

---

## 6. What gets removed

The Among Us crewmate, the Leaflet map, the random-word logo plus the exposed API Ninjas key, the bomb text (unless it comes back as a garden event), bootstrap, html2canvas, remixicon, pretext, the unused CSS copied from another template, and `emailjs-com` (replaced by `@emailjs/browser`).

---

## 7. Build phases

1. **Foundation:** set up git, clean up, `content.js`, fix the data (logos, dates, copy), design tokens and type, semantic static page with all real content, routing with `<Link>`.
2. **Motion:** Lenis + ScrollTrigger wiring, the hero intro timeline, section reveals, the growth-rings pin, the project plot stack, page transitions, reduced-motion paths.
3. **Hero garden:** *Superseded, see section 10.* A realistic Three.js leaf field was built and dropped for the papercraft farm walk.
3a. **Farm walk (papercraft):** the test card is done. Next: the farm map, the scroll walk, the stops and their cards, and the static fallback. Details in section 10.
4. **The Patch backend:** Worker + Durable Object, watering, live stats, daily harvest + log, your plant.
5. **Presence:** live seedling cursors, "N tending now".
6. **Guest sprouts + season** (optional).
7. **Polish and ship:** a11y pass, performance budget (JS < 250 KB gz before three; three lazy-loaded), mobile, meta/OG image, deploy.

Phases 1–3 are a complete, impressive site on their own. Phases 4–6 add the shared layer on top.

---

## 8. Skills in use

- `build-awwwards-quality-sites`: the overall quality bar and asset rules
- `frontend-design`: art direction and typography
- `cinematic-scroll-storytelling` + `gsap`: Lenis, ScrollTrigger, pinned and stacked sections
- `threejs`: the hero garden
- `design:ux-copy`: microcopy (button labels, empty and error states)

Recommended additions:
- **SpriteCook:** the lettuce growth stages and seedling and drop sprites
- **Cloudflare:** the Durable Objects and Wrangler skills for the realtime patch
- **Supabase** only if we pick it instead of Cloudflare

---

## 9. Decisions

Decided (2026-12-06):
- **Live cursors:** yes, on Cloudflare Workers Free + one SQLite-backed Durable Object.
  - Send cursor updates at most ~8 a second, and only while the cursor moves.
  - Use the WebSocket Hibernation API so an idle patch costs nothing.
  - Cap simultaneous connections on the server.
  - If the free daily limit is ever hit, live cursors quietly switch off and the rest of the site keeps working.
- **Art:** generate with SpriteCook (installed).
- **Pitch and bio:** Claude drafts them, and Swap edits.

Still open:
- The bomb text: keep it as a garden event (for example "a storm passes" that scatters the words), or cut it? Decide later.

---

## 10. Direction change (Dec 2026): the farm walk

Swap didn't like the realistic hero garden and chose a handcrafted papercraft look (the `papercraft` skill,
xikhar/papercraft, MIT; its kit is vendored in `src/papercraft/lib` and `src/papercraft/harness.js`). The whole
portfolio becomes a walk through a small pop-up paper farm.

**How it works.** A full-screen pop-up diorama stays fixed behind the page. Scrolling walks a small paper farmer
down a curving lane, and the camera follows. Each stop's pieces fold up as the farmer reaches it, and its content
unfolds as a paper card. The card is ordinary HTML, so it's readable, selectable and indexable. Free roaming (arrow
keys, WASD or tap to walk) can come later as an extra "Wander the farm" mode.

**The stops, in walking order**

| Stop | What stands there | Content |
|---|---|---|
| The gate | a signboard on the farm gate, a mailbox, a row marker | name, pitch, "Start walking" |
| The shared lettuce | the big lettuce in its own bed, a watering can, fresh seedlings | the watering count, the Water button, what the patch is |
| Work rows | three crop beds, one per job, each with a row marker | role, dates, headline number, bullets |
| The potting shed | a shed with shelves of seed packets, one per project | featured projects; a link to all of them |
| The barn | a small barn with a ribbon on the fence | education |
| The scarecrow | a scarecrow holding a paper | about and the resume link |
| The mailbox | a mailbox at the lane's end, its flag goes up after you send | contact form and email |

**Rules**
- **Accessibility:** the content stays in the DOM in reading order (one HTML card per stop) and keyboard-reachable;
  the canvas is decorative (`aria-hidden`).
- **Reduced motion, no WebGL or data saver:** the same cards over still frames of each stop, rendered from the
  scene, with no walk.
- **Phones:** a tall frame (the skill's formats guidance); cards dock at the bottom of the screen.
- **Loading:** three.js and the kit load lazily after the first paint; the first screen is the gate card on a
  poster frame.
- **Budget:** about 250 KB gzipped for three.js plus the kit, and printing the pieces costs about 1-3 s on load,
  spread over idle time and printed near-first.
- **Live layer:** phases 4-6 still apply. Other visitors walk the farm as small figures (presence), and waterings
  grow the shared lettuce.

**Revised build order**
1. Farm map: the lane, the beds, the ground print, and where each stop sits.
2. The scroll walk: scroll progress drives the farmer along the lane and the camera follows; the stops fold up as
   the farmer reaches them.
3. The pieces, designed per stop (about 15-20 kinds), each proven on the test card first.
4. The HTML cards anchored to the stops; the reduced-motion and phone versions.
5. Replace the current React home page with the walk (the projects page stays a plain list).
6. Then phases 4-7 as before.

**Status (6 Dec 2026)**
- Steps 1 and 2 have a working prototype in `src/papercraft/patch-scene.js`, viewed at `/papercraft-test.html` (dev only).
  - Scroll the page to walk. `?u=0..1` holds one point on the walk; `?frame=3` is for headless captures.
  - The layout: an S-shaped lane, 5 beds and 7 stops, each with a first-pass piece:
    - gateposts, fences and a signboard;
    - the big lettuce, with seedlings and a watering can;
    - three lettuce beds;
    - a potting shed (box fold);
    - a red barn (box fold);
    - a scarecrow;
    - a mailbox with its flag up.
  - The farmer is a small paper model; his legs swing as he walks.
  - Pieces fold up as the farmer comes within reach and fold flat again when you scroll back.
  - The camera leans toward each stop's landmark, more on phones.
- Still thin: the sharp band is mostly bare soil (measure.py barePct ~86 against a target of <=58). Each stop needs a
  group of 4-8 different pieces, and the lane end needs a finish.
- Performance was measured on this machine's GPU (AMD Radeon integrated). The method: headless Chrome with
  `--use-angle=d3d11 --enable-gpu`, opening `/papercraft-test.html?bench`, which scrolls the whole walk in 12 s and logs
  `BENCH {...}`. The in-app browser pane throttles every page to ~1.5 fps, so it can't measure this.
  - Before: 44 fps at 1600x900, and 12 fps on a density-2 (retina) screen. The cost grows with pixel count (the lens
    post and the soft shadows).
  - Fix: the harness now takes `maxPixels` (set to 1.5 M), which lowers the pixel ratio past that budget. Result:
    ~47-56 fps at density 2, ~56 fps at 1600x900, ~40-50 fps at a phone's size and density (simulated on a desktop GPU,
    not a real phone). Half the frames hit 60 fps; 1 in 20 takes 33-50 ms.
  - The 4096 shadow map costs little once the budget is in place, so it stays.
  - Build time: 4.4 s, then 2 s, blocking the page. Repeated pieces (bed lettuces, tufts, fences, bales) now print
    once and are reused. What's left: the ground print ~0.5 s, one-off pieces ~1 s, the harness setup.
  - To do: load the walk after the page's first paint behind a still frame, and test on a real phone.

