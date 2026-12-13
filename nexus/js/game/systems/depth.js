// Draw order for isometric objects with real footprints.
//
// A single "x + y" key breaks for big buildings next to small props, so static objects are
// topologically sorted once per camera orientation: A is drawn before B when A's footprint
// lies entirely on B's far side (smaller x or smaller y). Moving objects then ask the index
// which nearby statics they are in front of.

import { project } from "./iso.js";

const EPS = 1e-6;
const key = (x, y) => (y + 64) * 4096 + (x + 64);
const REACH = 12; // tiles: tall sprites overlap things a long way off on screen

// Viaduct parts carry `over` (pillar | deck | roof, bottom to top) and `cross`, the grid
// axis across the line. The line is long and thin, so:
//  - a part and anything else are ordered across the line: wholly to one side is simply
//    behind or in front (the usual centre tie-break gets long thin things wrong);
//  - parts of one tile stack by layer, and every roof goes above every pillar and deck,
//    which leaves a clean gap in the order for the train to ride in.
const LAYER = { pillar: 0, deck: 1, roof: 2 };
const overlaps = (a, b) => a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.y0 < b.y1 - EPS && b.y0 < a.y1 - EPS;

function acrossLine(v, o) {
  const c = v.cross;
  if (o[c + "1"] <= v[c + "0"] + EPS) return false; // o is behind v
  if (o[c + "0"] >= v[c + "1"] - EPS) return true; // o is in front of v
  return null;
}

function behind(a, b) {
  const la = LAYER[a.over];
  const lb = LAYER[b.over];
  if (la !== undefined && lb !== undefined) {
    if (la !== lb && (overlaps(a, b) || la === 2 || lb === 2)) return la < lb;
  } else if (la !== undefined) {
    const r = acrossLine(a, b);
    if (r !== null) return r;
  } else if (lb !== undefined) {
    const r = acrossLine(b, a);
    if (r !== null) return !r;
  }
  const aBehind = a.x1 <= b.x0 + EPS || a.y1 <= b.y0 + EPS;
  const bBehind = b.x1 <= a.x0 + EPS || b.y1 <= a.y0 + EPS;
  if (aBehind && !bBehind) return true;
  if (bBehind && !aBehind) return false;
  return a.x0 + a.x1 + a.y0 + a.y1 < b.x0 + b.x1 + b.y0 + b.y1;
}

/**
 * items: [{ x0, y0, x1, y1, sx0, sy0, sx1, sy1 }] (grid rect + screen bbox).
 * Sets item.rank and returns a DepthIndex.
 */
export function sortStatics(items) {
  const n = items.length;
  const after = Array.from({ length: n }, () => []); // edges: i must be drawn before j
  for (let i = 0; i < n; i++) {
    const a = items[i];
    for (let j = i + 1; j < n; j++) {
      const b = items[j];
      if (a.sx1 < b.sx0 || b.sx1 < a.sx0 || a.sy1 < b.sy0 || b.sy1 < a.sy0) continue;
      if (behind(a, b)) after[i].push(j);
      else after[j].push(i);
    }
  }
  // reverse post-order DFS
  const state = new Uint8Array(n);
  const order = [];
  const visit = (start) => {
    const stack = [[start, 0]];
    state[start] = 1;
    while (stack.length) {
      const top = stack[stack.length - 1];
      const [v, k] = top;
      if (k < after[v].length) {
        top[1]++;
        const w = after[v][k];
        if (state[w] === 0) {
          state[w] = 1;
          stack.push([w, 0]);
        }
      } else {
        state[v] = 2;
        order.push(v);
        stack.pop();
      }
    }
  };
  // visit in a stable, roughly back-to-front order so ties look natural
  const seed = [...items.keys()].sort((i, j) => items[i].x0 + items[i].y0 - (items[j].x0 + items[j].y0));
  for (const i of seed) if (state[i] === 0) visit(i);
  order.reverse();
  order.forEach((idx, rank) => (items[idx].rank = rank));
  return new DepthIndex(items);
}

export class DepthIndex {
  constructor(items) {
    this.items = items;
    this.grid = new Map();
    for (const it of items) {
      for (let y = Math.floor(it.y0); y <= Math.floor(it.y1 - EPS); y++) {
        for (let x = Math.floor(it.x0); x <= Math.floor(it.x1 - EPS); x++) {
          const k = key(x, y);
          if (!this.grid.has(k)) this.grid.set(k, []);
          this.grid.get(k).push(it);
        }
      }
    }
  }

  /**
   * Depth for a moving object at rotated grid point (x, y) with footprint radius r.
   * Only statics that overlap it on screen matter: it must sit above those behind it
   * and below those in front. If the two disagree, being hidden by what's in front wins.
   * `box` is its screen bbox; by default estimated from r. `elevated` objects (the train)
   * ride on viaduct decks and pillars instead of passing under them.
   */
  depthAt(x, y, r = 0.2, box, elevated = false) {
    const me = { x0: x - r, y0: y - r, x1: x + r, y1: y + r };
    if (!box) {
      const s = project(x, y);
      const hw = r * 64 + 8;
      box = { sx0: s.x - hw, sx1: s.x + hw, sy0: s.y - r * 48 - 24, sy1: s.y + r * 24 + 6 };
    }
    let back = -1;
    let front = Infinity;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    const seen = new Set();
    for (let yy = cy - REACH; yy <= cy + REACH; yy++) {
      for (let xx = cx - REACH; xx <= cx + REACH; xx++) {
        const list = this.grid.get(key(xx, yy));
        if (!list) continue;
        for (const it of list) {
          if (seen.has(it)) continue;
          seen.add(it);
          if (it.sx1 < box.sx0 || box.sx1 < it.sx0 || it.sy1 < box.sy0 || box.sy1 < it.sy0) continue;
          const layer = LAYER[it.over];
          if (elevated && layer === 0) back = Math.max(back, it.rank); // pillars end under the deck
          else if (layer !== undefined && overlaps(it, me) && (layer > 0 || elevated)) {
            // sharing a viaduct tile: everything passes under a roof; the train rides on
            // decks and pillars; traffic passes under decks (pillars sort normally)
            if (layer === 2 || !elevated) front = Math.min(front, it.rank);
            else back = Math.max(back, it.rank);
          } else if (behind(it, me)) back = Math.max(back, it.rank);
          else front = Math.min(front, it.rank);
        }
      }
    }
    if (front === Infinity) return back + 0.5;
    if (back < front) return (back + front) / 2;
    return front - 0.5;
  }
}
