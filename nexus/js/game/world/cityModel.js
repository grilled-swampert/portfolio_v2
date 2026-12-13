// Builds the static city: the tile grid, the buildings, and where every prop goes.
// Everything is deterministic, so the city is the same on every visit.
import { CONFIG } from "../../config.js";
import { evolveCity } from "../systems/evolution.js";
import { rng } from "../art/pixel.js";

const BIT = { N: 1, E: 2, S: 4, W: 8 };
const DIRS = [
  ["N", 0, -1],
  ["E", 1, 0],
  ["S", 0, 1],
  ["W", -1, 0],
];

export function buildCityModel(data) {
  const N = CONFIG.MAP_SIZE;
  const { BLOCKS, ROADS, RAIL } = CONFIG.LAYOUT;
  const cells = new Array(N * N);
  const at = (x, y) => (x >= 0 && y >= 0 && x < N && y < N ? cells[y * N + x] : null);
  const rand = rng("nexus-city");

  // ── the street plan ────────────────────────────────────────────
  const urban = new Uint8Array(N * N); // 1 = road, 2 = block
  for (const [x0, y0, x1, y1] of ROADS) {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) urban[y * N + x] = 1;
  }
  for (const [ox, oy] of Object.values(BLOCKS)) for (let y = oy; y < oy + 12; y++) for (let x = ox; x < ox + 12; x++) urban[y * N + x] ||= 2;
  // the built-up area's bounds
  let lo = N, hi = 0, top = N, bottom = 0;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      if (urban[y * N + x] === 1) {
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  // how far each tile is from the nearest street or block
  const REACH_MAX = 8;
  const near = new Float32Array(N * N).fill(99);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (urban[y * N + x]) {
        near[y * N + x] = 0;
        continue;
      }
      let best = 99;
      for (let yy = Math.max(0, y - REACH_MAX); yy <= Math.min(N - 1, y + REACH_MAX); yy++)
        for (let xx = Math.max(0, x - REACH_MAX); xx <= Math.min(N - 1, x + REACH_MAX); xx++)
          if (urban[yy * N + xx]) best = Math.min(best, Math.hypot(xx - x, yy - y));
      near[y * N + x] = best;
    }

  // ── base terrain: an island ─────────────────────────────────────
  // Around the streets the land runs out in headlands and coves, with a long thin point to
  // the west for the lighthouse. Each lobe is a bump in how far the land reaches past the
  // built-up area, by compass angle. The east coast by the harbour stays a straight quay,
  // and the south coast by the pier stays close in, so the pier reaches the water.
  const L1 = hi + 2;
  const midX = (lo + hi) / 2;
  const midY = (top + bottom) / 2;
  const port = { x0: hi + 1, x1: L1, y0: bottom - 16, y1: bottom - 1 };
  const inPort = (x, y) => x > hi && y >= port.y0 - 1 && y <= port.y1 + 1;
  const LOBES = [
    // [angle (0 = east, π/2 = south), half-width (rad), extra tiles]
    [-1.95, 0.5, 5], // the northern headland
    [-0.7, 0.25, 3], // a north-east knuckle
    [Math.PI - 0.22, 0.1, 6.5], // the lighthouse point, long and thin
    [2.55, 0.2, 4], // a south-west bulge
    [-2.75, 0.18, -1.8], // a cove in the north-west
    [-1.25, 0.1, -1.6], // a small bay in the north
    [1.3, 0.1, 4], // a southern spit under the railway
  ];
  const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const reach = (x, y) => {
    const a = Math.atan2(y - midY, x - midX);
    let r = 2.5;
    for (const [c, w, e] of LOBES) r += e * Math.exp(-((turn(a - c) / w) ** 2));
    return Math.min(REACH_MAX, Math.max(1.2, r)); // the outer shipping lane needs the rest
  };
  const isLand = (x, y) => {
    if (inPort(x, y)) return x <= L1;
    const wobble = Math.sin(x * 0.9) + Math.cos(y * 1.3) + Math.sin((x + y) * 0.5);
    // keep clear of the map edge, where the shipping lanes run
    const edge = Math.min(x, y, N - 1 - x, N - 1 - y);
    if (edge < 4.5 + 0.4 * wobble) return false;
    return near[y * N + x] < Math.max(1, reach(x, y) + 0.4 * wobble);
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let type = isLand(x, y) ? "grass" : "water";
      if (inPort(x, y) && type === "grass") type = "quay";
      if (urban[y * N + x] === 1) type = "road";
      cells[y * N + x] = { type, variant: Math.floor(rand() * 16), mask: 0, district: null, block: null, occupied: false };
    }
  }

  // ── Lantern Isle and the sea link ───────────────────────────────
  // A small island out in the eastern sea, reserved for what comes next, joined to the
  // city by a cable-stayed bridge that runs straight out from the coast.
  const isle = { x: hi + 12, y: Math.round(midY) - 3, r: 2.8 };
  for (let y = isle.y - 4; y <= isle.y + 4; y++)
    for (let x = isle.x - 4; x <= isle.x + 4; x++) {
      const wob = 0.35 * Math.sin(x * 1.7 + y * 0.6);
      if (Math.hypot(x - isle.x, (y - isle.y) * 1.15) < isle.r + wob) Object.assign(at(x, y), { type: "grass", isle: true });
    }
  let landX = isle.x;
  while (at(landX - 1, isle.y).type !== "water" || at(landX - 2, isle.y).type !== "water") landX--;
  let coastX = landX - 1;
  while (at(coastX, isle.y).type === "water") coastX--;
  const link = { y: isle.y, x0: coastX, x1: landX }; // first and last land tile under the deck
  for (let x = link.x0; x <= link.x1; x++) at(x, link.y).bridge = true;

  // ── blocks: sidewalk ring, district ownership ───────────────────
  const blockDistrict = {};
  for (const d of data.districts) for (const b of d.blocks) blockDistrict[b.join(",")] = d.id;
  const blocks = [];
  for (const [id, [ox, oy]] of Object.entries(BLOCKS)) {
    const [bx, by] = id.split(",").map(Number);
    const district = blockDistrict[id] || null;
    blocks.push({ bx, by, x: ox, y: oy, w: 12, d: 12, district });
    for (let y = 0; y < 12; y++) {
      for (let x = 0; x < 12; x++) {
        const c = at(ox + x, oy + y);
        Object.assign(c, { district, block: id, lx: x, ly: y });
        if (x === 0 || y === 0 || x === 11 || y === 11) c.type = "sidewalk";
      }
    }
  }

  // ── buildings ───────────────────────────────────────────────────
  const city = evolveCity(data, CONFIG);
  for (const w of city.warnings) console.warn(`[city] ${w}`);
  const occupy = (x, y, w, d, type, apron) => {
    for (let yy = y - apron; yy < y + d + apron; yy++) {
      for (let xx = x - apron; xx < x + w + apron; xx++) {
        const c = at(xx, yy);
        if (!c || c.type === "sidewalk" || c.type === "road") continue;
        const inside = xx >= x && yy >= y && xx < x + w && yy < y + d;
        if (inside) {
          c.type = type;
          c.occupied = true;
        } else if (c.type === "grass") c.type = "plaza";
      }
    }
  };
  for (const b of city.buildings) occupy(b.x, b.y, b.w, b.d, b.state === "construction" ? "lot" : "foundation", b.state === "planned" ? 0 : 1);
  for (const l of city.freeLots) occupy(l.x, l.y, l.w, l.d, "lot", 0);

  // ── the Commons: a lake, a fountain plaza and paths ─────────────
  const props = [];
  const lake = blocks.find((b) => b.bx === 0 && b.by === 2);
  const park = blocks.find((b) => b.bx === 1 && b.by === 2);
  const lakeCells = [];
  for (let y = 1; y < 11; y++) {
    for (let x = 1; x < 11; x++) {
      const dx = (x - 5.5) / 4.3;
      const dy = (y - 5.8) / 3.6;
      const c = at(lake.x + x, lake.y + y);
      if (dx * dx + dy * dy < 1) {
        c.type = "water";
        lakeCells.push([lake.x + x, lake.y + y]);
      } else if (dx * dx + dy * dy < 1.5) c.type = "path";
    }
  }
  for (let i = 1; i < 11; i++) {
    for (const [x, y] of [
      [5, i],
      [6, i],
      [i, 5],
      [i, 6],
    ]) {
      const c = at(park.x + x, park.y + y);
      if (!c.occupied) c.type = "path";
    }
  }
  for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) if (!at(park.x + x, park.y + y).occupied) at(park.x + x, park.y + y).type = "plaza";
  props.push({ type: "fountain", x: park.x + 6, y: park.y + 6, interactive: "fountain" });
  // a statue on the plaza that keeps an eye on the visitor
  props.push({ type: "statue", x: park.x + 4.5, y: park.y + 4.5, interactive: "statue" });
  props.push({ type: "boat", x: lake.x + 5.2, y: lake.y + 6.2, moving: true });

  // Downtown monument plaza in front of HQ
  const hqBlock = blocks.find((b) => b.district === "hq");
  for (let y = 7; y < 11; y++) for (let x = 5; x < 7; x++) {
    const c = at(hqBlock.x + x, hqBlock.y + y);
    if (!c.occupied && c.type === "grass") c.type = "plaza";
  }

  // ── coast: piers, beaches and deep water ────────────────────────
  const WET = new Set(["water", "sea", "dock", "boardwalk"]);
  // amusement pier off the south coast: a plank deck on stilts
  const fairX = [lo + 5, lo + 10];
  let shoreY = bottom;
  for (let x = fairX[0]; x <= fairX[1]; x++) for (let y = bottom; y < N; y++) if (at(x, y).type !== "water") shoreY = Math.max(shoreY, y);
  const fair = { x0: fairX[0], x1: fairX[1], y0: shoreY + 1, y1: shoreY + 3 };
  for (let y = fair.y0; y <= fair.y1; y++) for (let x = fair.x0; x <= fair.x1; x++) Object.assign(at(x, y), { type: "boardwalk", occupied: true });
  const wet = (c) => !!c && WET.has(c.type);
  const piers = [port.y0 + 3, port.y0 + 8, port.y0 + 13];
  for (const py of piers) for (let x = L1 + 1; x <= L1 + 3; x++) Object.assign(at(x, py), { type: "dock", axis: "x" });
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = at(x, y);
      if (c.type !== "grass" || c.block) continue;
      for (const [, dx, dy] of DIRS) if (wet(at(x + dx, y + dy))) c.type = "sand";
    }
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = at(x, y);
      if (c.type !== "water" || c.block) continue;
      let open = true;
      for (let yy = y - 2; yy <= y + 2 && open; yy++) for (let xx = x - 2; xx <= x + 2; xx++) {
        const n = at(xx, yy);
        if (n && n.type !== "water" && n.type !== "sea") {
          open = false;
          break;
        }
      }
      if (open) c.type = "sea";
    }
  }

  // ── the harbour ────────────────────────────────────────────────
  const ships = [];
  const crane = [port.y0 + 5.5, port.y0 + 10.5];
  for (const cy of crane) {
    props.push({ type: "gantry", x: L1 - 0.3, y: cy, facing: "E" });
    ships.push({ kind: "cargo", x: L1 + 1.62, y: cy, heading: "S", docked: true });
  }
  const crand = rng("containers");
  for (let y = port.y0 + 1; y < port.y1; y++) {
    if (crane.some((cy) => Math.abs(y + 0.5 - cy) < 1.1)) continue;
    for (const x of [L1 - 0.7, L1 + 0.15]) {
      if (crand() < 0.75) props.push({ type: "containers", x, y: y + 0.5, axis: "y", variant: Math.floor(crand() * 6), stack: 1 + Math.floor(crand() * 3) });
    }
  }
  for (let y = port.y0; y <= port.y1; y += 4) props.push({ type: "lamp", x: L1 + 0.82, y: y + 0.5 });
  // the funfair on the pier
  props.push({ type: "wheel", x: fair.x0 + 1.5, y: fair.y0 + 1.6, axis: "x", interactive: "wheel", frames: 6, fps: 5 });
  props.push({ type: "carousel", x: fair.x0 + 4.4, y: fair.y0 + 1.5, interactive: "carousel", frames: 4, fps: 6 });
  props.push({ type: "kiosk", x: fair.x1 + 0.5, y: fair.y0 + 0.35 });
  for (const x of [fair.x0 + 0.15, fair.x1 + 0.85]) props.push({ type: "lamp", x, y: fair.y1 + 0.85 });
  props.push({ type: "bench", x: fair.x0 + 3, y: fair.y1 + 0.75, axis: "x" });
  // ── the elevated railway: on stilts above the third avenue, out over the sea both ends
  const rail = { x: RAIL.x, station: { y0: RAIL.station[0], y1: RAIL.station[1] } };
  for (let y = 0; y < N; y++) {
    at(rail.x, y).rail = true;
    const station = y >= rail.station.y0 && y <= rail.station.y1;
    // no pillars in junctions (cross traffic) or across the shipping lanes (a long span)
    const junction = at(rail.x - 1, y)?.type === "road" || at(rail.x + 1, y)?.type === "road";
    const span = y < 5 || y > N - 6;
    const pillar = !junction && !span && (!station || y % 2 === 0);
    if (pillar) props.push({ type: "pillar", x: rail.x + 0.5, y: y + 0.5, axis: "y", over: "pillar", wet: WET.has(at(rail.x, y).type) });
    props.push({ type: "deck", x: rail.x + 0.5, y: y + 0.5, axis: "y", over: "deck", station, span });
    if (station) props.push({ type: "roof", x: rail.x + 0.5, y: y + 0.5, axis: "y", over: "roof", sign: y === rail.station.y0 + 1 });
  }

  // ── the seafront: a paved promenade along the south coast, lit by a string of lamps
  const seafront = (x, y) => {
    const c = at(x, y);
    return !!c && !c.block && (c.type === "grass" || c.type === "sand") && !c.occupied && wet(at(x, y + 1));
  };
  const walk = [];
  for (let x = lo; x < rail.x; x++) for (let y = Math.round(midY); y < N - 1; y++) if (seafront(x, y)) walk.push([x, y]);
  // only runs of two or more tiles: a lone paved tile on a corner of the coast looks lost
  for (const [x, y] of walk.filter(([x, y]) => seafront(x - 1, y) || seafront(x + 1, y))) {
    const c = at(x, y);
    c.type = "promenade";
    c.occupied = true;
    if (x % 2 === 0) props.push({ type: "lamp", x: x + 0.5, y: y + 0.78 });
    else if (x % 6 === 1) props.push({ type: "bench", x: x + 0.5, y: y + 0.45, axis: "x" });
  }

  // lighthouse at the end of the west point
  const tipAngle = LOBES[2][0];
  let tip = null;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = at(x, y);
      if (c.type === "water" || c.type === "sea" || c.block) continue;
      if (Math.abs(turn(Math.atan2(y + 0.5 - midY, x + 0.5 - midX) - tipAngle)) > 0.1) continue;
      if (!tip || x < tip.x) tip = { x, y };
    }
  const lh = { x: tip.x + 0.5, y: tip.y + 0.5 };
  Object.assign(at(Math.floor(lh.x), Math.floor(lh.y)), { type: "plaza", occupied: true });
  props.push({ type: "lighthouse", x: lh.x, y: lh.y, interactive: "lighthouse" });

  // one tile of the island that isn't rendering properly
  const meadow = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = at(x, y);
      if (c.type === "grass" && !c.occupied && !c.rail && !c.bridge && !c.isle && c.district === "commons") meadow.push([x, y]);
    }
  const glitch = meadow.length ? meadow[Math.floor(meadow.length * 0.618)] : null;
  if (glitch) at(...glitch).glitch = true;

  // the sea link: a deck on every tile, two pylons with fans of stay cables
  const span = link.x1 - link.x0;
  const reachC = Math.min(2.5, Math.round((span / 6 + 0.5) * 2) / 2);
  for (let x = link.x0; x <= link.x1; x++) props.push({ type: "linkdeck", x: x + 0.5, y: link.y + 0.5, axis: "x", over: "deck" });
  for (const k of [1 / 3, 2 / 3]) {
    const x = Math.round(link.x0 + span * k);
    props.push({ type: "pylon", x: x + 0.5, y: link.y + 0.5, axis: "x", over: "roof", reach: reachC, wet: true });
  }
  // the isle: a lantern tower on a little plaza; trees fill in the rest
  Object.assign(at(isle.x, isle.y), { type: "plaza", occupied: true });
  props.push({ type: "lantern", x: isle.x + 0.5, y: isle.y + 0.5, interactive: "isle" });

  // ── neighbour masks (world sides) ───────────────────────────────
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = at(x, y);
      let m = 0;
      for (const [s, dx, dy] of DIRS) {
        const n = at(x + dx, y + dy);
        if (c.type === "road" && n && n.type === "road") m |= BIT[s];
        if (c.type === "sidewalk" && n && n.type === "road") m |= BIT[s];
        if ((c.type === "water" || c.type === "sea") && n && !wet(n)) m |= BIT[s];
        if (c.type === "quay" && wet(n)) m |= BIT[s];
        if (c.type === "boardwalk" && n && (n.type === "water" || n.type === "sea")) m |= BIT[s];
        if (c.type === "promenade" && wet(n)) m |= BIT[s];
      }
      c.mask = m;
    }
  }

  // ── props: trees, lamps, benches, stakes ────────────────────────
  const prand = rng("props");
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = at(x, y);
      if (c.type === "grass" && !c.occupied && !c.rail && !c.bridge && !c.glitch) {
        const outskirts = !c.block;
        const chance = outskirts ? 0.42 : c.district === "commons" ? 0.38 : 0.3;
        if (prand() < chance) {
          const kind = prand() < (outskirts ? 0.55 : 0.25) ? "pine" : prand() < 0.15 ? "bush" : "tree";
          props.push({ type: kind, x: x + 0.3 + prand() * 0.4, y: y + 0.3 + prand() * 0.4, variant: Math.floor(prand() * 3) });
        }
      }
      if (c.type === "sidewalk") {
        const { lx, ly } = c;
        const corner = (lx === 0 || lx === 11) && (ly === 0 || ly === 11);
        const along = [4, 7].includes(lx === 0 || lx === 11 ? ly : lx);
        if (corner || along) {
          // put the lamp on the road side of the sidewalk tile
          let ox = 0.5;
          let oy = 0.5;
          if (lx === 0) ox = 0.2;
          if (lx === 11) ox = 0.8;
          if (ly === 0) oy = 0.2;
          if (ly === 11) oy = 0.8;
          props.push({ type: "lamp", x: x + ox, y: y + oy });
        }
      }
      if (c.type === "path" && c.district === "commons" && prand() < 0.06) {
        props.push({ type: "bench", x: x + 0.5, y: y + 0.5, axis: prand() < 0.5 ? "x" : "y" });
      }
    }
  }
  for (const l of city.freeLots) {
    props.push({ type: "stake", x: l.x + 0.1, y: l.y + 0.1 });
    props.push({ type: "stake", x: l.x + l.w - 0.1, y: l.y + l.d - 0.1 });
  }
  // Easter egg: a cat, in the park
  props.push({ type: "cat", x: park.x + 9.4, y: park.y + 2.6, interactive: "cat" });

  // ── lookup helpers ──────────────────────────────────────────────
  const districtById = Object.fromEntries(data.districts.map((d) => [d.id, d]));
  const districtCenter = {};
  for (const d of data.districts) {
    const bs = blocks.filter((b) => b.district === d.id);
    const cx = bs.reduce((s, b) => s + b.x + 6, 0) / bs.length;
    const cy = bs.reduce((s, b) => s + b.y + 6, 0) / bs.length;
    districtCenter[d.id] = { x: cx, y: cy, blocks: bs };
  }

  return {
    size: N,
    cells,
    at,
    blocks,
    buildings: city.buildings,
    freeLots: city.freeLots,
    props,
    ships,
    port,
    fair,
    rail,
    isle,
    link,
    glitch: glitch && { x: glitch[0], y: glitch[1] },
    lakeCells,
    districts: data.districts,
    districtById,
    districtCenter,
    projects: data.projects,
    districtAt(x, y) {
      const c = at(Math.floor(x), Math.floor(y));
      if (!c) return null;
      return c.district ? districtById[c.district] : null;
    },
  };
}
