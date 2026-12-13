# crisplettuce

An isometric pixel-art city that is also a portfolio. Six districts (Engineering,
Intelligence, Finance, Research, Knowledge, Headquarters) plus the Commons; every
building is a piece of work, and the city's look is driven by the project data.

Vanilla JavaScript (ES modules) + Phaser 3. No framework, no build step, no backend.

## Run it

```
cd nexus
npm start            # or: node server.js
```

Open http://localhost:5180. Any static server works too (`npx serve`, `python -m http.server`):
the page only needs to be served over http so ES modules load.

`#classic` opens the text portfolio directly: http://localhost:5180/#classic
`#b=<building-id>` opens straight onto a building: http://localhost:5180/#b=hq

## Controls

| Input | Action |
| --- | --- |
| Drag / one finger | Pan |
| Wheel, `+` `−`, pinch | Zoom (snaps to pixel-friendly levels) |
| `Q` / `E` | Rotate the camera 90° (buildings are redrawn from the new side) |
| `R` | Reset the camera |
| `W A S D` / arrows | Pan |
| `M` | City map |
| `P` | Projects directory |
| `/` | Building directory (searchable) |
| `Ctrl+K` / `Cmd+K` | Command palette |
| `?` | Shortcuts |
| `Esc` | Close the top-most panel |

`prefers-reduced-motion` is respected: camera moves are instant, traffic is parked and
lights stop blinking. "Toggle ambient motion" in the palette does the same on demand.

## Edit the content

All content lives in `js/data/`; nothing in the rendering code needs to change.

| File | What it holds |
| --- | --- |
| `profile.js` | Name, pitch, about, experience, education, achievements, certifications, books, links |
| `districts.js` | The districts, their colour, topics, which blocks they occupy and their free lots. Where each block sits, and the streets between them, is `LAYOUT` in `js/config.js` |
| `buildings.js` | Each named building: position in its block, footprint, model (`kind`), entrance side |
| `projects.js` | Projects, each attached to a building (or to a district, see below) |

Anything wrapped in `ph("…")` is a **placeholder**. The UI shows it with a dashed
"placeholder" tag so it's never mistaken for a real claim. Search for `ph(` to find them all.

## How the city evolves

The state of a building comes from its projects (`js/game/systems/evolution.js`):

| Project status | Building looks like |
| --- | --- |
| `completed` | **Operational**: lit windows, signage, door light |
| `in-progress` | **Under construction**: concrete shell, scaffolding, crane with a beacon, hazard fence |
| `planned` | **Planned**: surveyed plot, dashed blueprint wireframe, site board |
| `archived` | **Archived**: desaturated, dark and boarded windows, vines, cracks |

A building with several projects is operational if any is completed, otherwise under
construction if any is in progress, archived if all are archived, else planned.
Set `state` on a building to override.

**New projects grow the city.** Give a project `building: null` and a `district`, and the
city builds a new structure for it on that district's next free lot (`lots` in
`districts.js`), styled for the district. The Research Quarter has four spare lots in its
expansion block, so new research projects visibly extend it. `sih-map-matching` and
`memory-card-game` in `projects.js` are examples. Empty plots read "Deciding what to build upon".

## Art

Every asset is drawn in code at load time, so the whole city shares one palette, one
light direction (upper left) and one scale:

- `js/game/art/pixel.js` — integer-only polygon, line and ellipse fills, colour helpers
- `js/game/art/buildingKinds.js` — building models as parts (boxes, gables, domes, spires…)
- `js/game/art/buildingArt.js` — paints a model for one of four camera angles and four states
- `js/game/art/terrainArt.js` — ground tiles, roads with lane markings and crosswalks, water banks
- `js/game/art/propArt.js` — trees, lamps, cars, fountain, boat, the cat, light glows

To add a building type, add a function to `buildingKinds.js` and use its name as `kind`.

**Replacing art with hand-drawn sprites:** put PNGs in `assets/buildings/` and map them in
`CONFIG.ASSET_OVERRIDES` (`js/config.js`). Give one image, or four (one per camera
angle), and the anchor pixel that sits on the footprint's north ground corner.

## Building permits

Every vacant plot is a contact form. Hover one for its survey outline, click it (or use
"Propose a project" in the `Ctrl+K` palette) and the visitor fills in a permit application:
plot, proposed project, details, applicant. Filing opens their own email app with the
application addressed to `profile.email`; nothing is sent by the page. The form is in
`js/ui/permit.js`. Plots come from `lots` in `districts.js`, so new lots are new forms.

## Getting around

An elevated suburban line runs on a viaduct above the main north-south street, from the mainland in
the north, through the station mid-island, and out over the sea to the south
(`js/game/systems/train.js`). Every third vehicle in traffic is an autorickshaw, and the
south coast has a lit seafront promenade leading to the pier.

## Time of day

The sky follows the visitor's own clock: night, a mauve dawn around 05:15–07:30, daylight,
and an orange dusk around 16:45–19:30 (close to Mumbai's sunrise and sunset all year). The
art is painted for night; daylight is a colour grade over the camera (WebGL), with the sky
colour, the stars fading out and the street lamps switching off. Tune the hours and colours
in `KEYS` in `js/game/systems/sky.js`. Ctrl+K has "Preview dawn / daytime / dusk / night"
and "Time of day: follow my clock"; in the console, `__nexus.setHour(18.3)`.

The night sky has a few more things in it:

- **the moon**, drawn at today's real phase, hangs beyond the island's far corner. The
  **Observatory** panel shows tonight's moon and a constellation for the season, and after dark
  a telescope sweeps the sky from its dome; open the panel at night and it swings to the moon
  (`js/game/systems/astro.js`, `observatory.js`).
- **the aurora**: on nights from October to March, curtains of green and violet light rise over
  the island's far edges, with a faint reflection on the sea. Ctrl+K "Preview the aurora", or
  `__nexus.aurora()`.

East of the harbour, a cable-stayed **sea link** runs out to **Lantern Isle**, a small empty island
kept for what comes next (`isle` and `link` in `js/game/world/cityModel.js`).

## Secrets (spoilers)

Fourteen things to find, counted in the `?` help panel and remembered per device in
`localStorage` (`nexus:secrets`):

- the cat in the park, and the fountain
- the Big Wheel on the pier (fireworks) and the carousel
- a whale that surfaces in the open sea, and a UFO that crosses the sky every couple of minutes
- the Konami code
- **a monsoon rainbow**: every few minutes a shower rolls in (rain, puddles, umbrellas on the
  seafront, rain flaps on the autos); when it clears, a rainbow stands for half a minute. Click it.
- **a message in a bottle** that washes up on the sand now and then. Clicking it sounds a ship's
  horn (synthesised, the only sound in the city) and opens a note. Notes live in `js/data/bottles.js`.
- **the lighthouse** blinks a word in Morse all night (`MORSE_WORD` in `js/game/entities/props.js`).
  Type the word anywhere, or into the Ctrl+K search on a phone, to answer it.
- **the statue** on the park plaza turns its head to follow the pointer. Click it to stare it out.
- **a glitch tile**: one tile of meadow in the Commons shows static. Click it and the city shows
  its wireframe for a few seconds: the tile grid, the road graph the cars follow and every
  building as a box labelled with its id. In the console, `__nexus.wireframe()`.
- **the leviathan**: on some nights the sea glows in a ring around the coast and a shadow longer
  than the city passes under the island. Click the glowing sea and an eye opens. In the console,
  `__nexus.leviathan()` (it only shows at night).
- **the dream**: between 02:00 and 05:00 on the visitor's clock the buildings drift off their
  footprints, the empty plots fill with ghosts of what could be built there, and the streets glow
  like a circuit board. Preview it with `__nexus.setHour(3)`.

The moving ones live in `js/game/systems/wonders.js`, `weather.js` and `strange.js`; the
messages are in `js/ui/app.js`. Finding all fourteen sets off a finale. With ambient motion off there is no weather,
whale, UFO or leviathan, the lighthouse shines steadily, the bottle simply lies on the beach,
and the aurora and the dream hold still.
In the console, `__nexus.rain()` starts a shower.

## Structure

```
nexus/
  index.html            SEO + social metadata, noscript fallback
  server.js             zero-dependency dev server
  css/                  main (tokens), city (canvas, labels, intro), hud, panels
  js/
    main.js             boot
    config.js           map size, street plan (LAYOUT), zoom levels, palette, asset overrides
    events.js           event bus between game and UI
    data/               content (see above)
    game/
      game.js           Phaser bootstrap
      scenes/           CityScene: world, rotation, picking, public API
      camera/           CameraController: pan, zoom, pinch, inertia, fly-to, bounds
      entities/         buildings and props
      systems/          iso maths, depth sorting, evolution, traffic, textures
      world/            cityModel: tile grid, blocks, roads, the Commons, prop placement
      art/              procedural pixel art
    ui/                 hud, panels, navigation (modals + keys), minimap, command palette,
                        classic (text) view, icons
  assets/               slots for hand-drawn replacements; favicon
  vendor/phaser.min.js  Phaser 3.90 (MIT)
```

## Before deploying

- Once the site has a URL, add canonical, `og:url` and `og:image` tags to `index.html`
  (they were removed rather than left pointing at a made-up address).
- Replace the `SOON` notes in `projects.js` and the "updating later" lines in `profile.js`
  with the real details, and the one remaining `ph()` (currently learning).
