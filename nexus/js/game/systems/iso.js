// Isometric projection and the four discrete camera orientations.
//
// World grid: x grows to the screen's lower right, y to the lower left (at rotation 0).
// Rotating the camera never rotates a sprite: it rotates grid coordinates, and every
// building is redrawn from the new side, so pixels stay on the pixel grid.
import { CONFIG } from "../../config.js";

export const HW = CONFIG.TILE_W / 2; // 32
export const HH = CONFIG.TILE_H / 2; // 16

export function project(gx, gy, gz = 0) {
  return { x: (gx - gy) * HW, y: (gx + gy) * HH - gz };
}

export function unproject(sx, sy) {
  const a = sx / HW;
  const b = sy / HH;
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

// Rotate a continuous point inside a W x D region by r quarter turns.
// One turn maps (x, y) -> (D - y, x) and the region becomes D x W.
export function rotatePoint(x, y, r, W, D = W) {
  r = ((r % 4) + 4) % 4;
  for (let i = 0; i < r; i++) {
    const nx = D - y;
    y = x;
    x = nx;
    const t = W;
    W = D;
    D = t;
  }
  return { x, y };
}

export function unrotatePoint(x, y, r, W, D = W) {
  r = ((r % 4) + 4) % 4;
  // Inverse of r turns of a W x D region = (4 - r) turns of the rotated region.
  const [RW, RD] = r % 2 ? [D, W] : [W, D];
  return rotatePoint(x, y, (4 - r) % 4, RW, RD);
}

export function rotateRect(x, y, w, d, r, W, D = W) {
  const a = rotatePoint(x, y, r, W, D);
  const b = rotatePoint(x + w, y + d, r, W, D);
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(b.x - a.x),
    d: Math.abs(b.y - a.y),
  };
}

// Sides: N = -y, E = +x, S = +y, W = -x. One turn maps N->E, E->S, S->W, W->N.
const TURN = { N: "E", E: "S", S: "W", W: "N" };
export function rotateSide(s, r) {
  r = ((r % 4) + 4) % 4;
  for (let i = 0; i < r; i++) s = TURN[s];
  return s;
}

// After rotation, the visible faces of a box are S (screen left) and E (screen right).
export const SIDE_DIR = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
// Screen-bit for each rotated side: N->NE(1) E->SE(2) S->SW(4) W->NW(8)
export const SIDE_BIT = { N: 1, E: 2, S: 4, W: 8 };

export function rotateMask(worldMask, r) {
  let m = 0;
  for (const s of ["N", "E", "S", "W"]) {
    if (worldMask & SIDE_BIT[s]) m |= SIDE_BIT[rotateSide(s, r)];
  }
  return m;
}
