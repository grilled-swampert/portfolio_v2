// Tonight's sky, worked out from the date: the moon's phase, and a constellation that is
// well placed in the evening sky this season (seen from the tropics, like Mumbai).

const SYNODIC = 29.530588853; // days from new moon to new moon
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // a known new moon

export function moonPhase(date = new Date()) {
  const days = (date.getTime() - NEW_MOON) / 86400000;
  const age = ((days % SYNODIC) + SYNODIC) % SYNODIC;
  const phase = age / SYNODIC; // 0 new, 0.5 full
  const illum = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  const name = names[Math.round(phase * 8) % 8];
  return { age, phase, illum, name };
}

// star positions in a unit square, brightness 1–3, and the lines between them
const CONSTELLATIONS = {
  Orion: {
    note: "The hunter, with the three stars of his belt in a row.",
    stars: [[0.26, 0.2, 3], [0.7, 0.24, 2], [0.48, 0.08, 1], [0.42, 0.5, 2], [0.5, 0.53, 2], [0.58, 0.56, 2], [0.32, 0.86, 2], [0.76, 0.82, 3]],
    lines: [[0, 1], [0, 2], [1, 2], [0, 3], [3, 4], [4, 5], [1, 5], [3, 6], [5, 7]],
  },
  Leo: {
    note: "The lion: a backwards question mark for the mane, a triangle for the hindquarters.",
    stars: [[0.2, 0.72, 3], [0.24, 0.52, 1], [0.32, 0.38, 2], [0.24, 0.24, 1], [0.12, 0.18, 1], [0.64, 0.44, 2], [0.88, 0.56, 2], [0.62, 0.66, 1]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 0]],
  },
  Scorpius: {
    note: "The scorpion, with red Antares at its heart and a long curling tail.",
    stars: [[0.18, 0.12, 2], [0.24, 0.24, 2], [0.3, 0.36, 1], [0.4, 0.46, 3], [0.46, 0.6, 1], [0.52, 0.72, 2], [0.62, 0.82, 1], [0.74, 0.86, 2], [0.84, 0.78, 1], [0.86, 0.66, 2]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]],
  },
  Cygnus: {
    note: "The swan, or the Northern Cross, flying down the Milky Way.",
    stars: [[0.5, 0.1, 3], [0.5, 0.4, 2], [0.5, 0.62, 1], [0.5, 0.9, 2], [0.18, 0.34, 2], [0.82, 0.46, 2]],
    lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
  },
  Pegasus: {
    note: "The winged horse, best known for the Great Square of four stars.",
    stars: [[0.26, 0.3, 2], [0.7, 0.26, 2], [0.74, 0.7, 2], [0.3, 0.74, 2], [0.06, 0.18, 1], [0.9, 0.86, 1]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [2, 5]],
  },
};
const BY_MONTH = ["Orion", "Orion", "Leo", "Leo", "Leo", "Scorpius", "Scorpius", "Cygnus", "Cygnus", "Pegasus", "Pegasus", "Orion"];

export function constellation(date = new Date()) {
  const name = BY_MONTH[date.getMonth()];
  return { name, ...CONSTELLATIONS[name] };
}

/** Paint the moon, lit as it is tonight, as pixel art on a canvas. */
export function paintMoon(canvas, { phase }) {
  const S = canvas.width;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, S, S);
  const P = 3; // pixel size
  const n = Math.floor(S / P);
  const k = Math.cos(phase * 2 * Math.PI);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * 2 - 1;
      const y = ((j + 0.5) / n) * 2 - 1;
      if (x * x + y * y > 1) continue;
      const w = Math.sqrt(1 - y * y);
      const lit = phase < 0.5 ? x > k * w : x < -k * w;
      const crater = Math.sin(i * 1.7 + j * 0.9) + Math.cos(i * 0.6 - j * 1.4) > 1.2;
      ctx.fillStyle = lit ? (crater ? "#C9CCD1" : "#E8EDF4") : crater ? "#1A2333" : "#222C3D";
      ctx.fillRect(i * P, j * P, P, P);
    }
}

/** Paint a constellation as dots and faint lines. */
export function paintConstellation(canvas, c) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0B1424";
  ctx.fillRect(0, 0, W, H);
  // a scatter of faint background stars
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = "#24364B";
    ctx.fillRect(Math.floor(((i * 97) % 101) / 101 * W), Math.floor(((i * 53) % 89) / 89 * H), 2, 2);
  }
  const pt = ([x, y]) => [Math.round(12 + x * (W - 24)), Math.round(12 + y * (H - 24))];
  ctx.strokeStyle = "rgba(168,196,217,0.45)";
  ctx.lineWidth = 1;
  for (const [a, b] of c.lines) {
    const [x0, y0] = pt(c.stars[a]);
    const [x1, y1] = pt(c.stars[b]);
    ctx.beginPath();
    ctx.moveTo(x0 + 0.5, y0 + 0.5);
    ctx.lineTo(x1 + 0.5, y1 + 0.5);
    ctx.stroke();
  }
  for (const s of c.stars) {
    const [x, y] = pt(s);
    const r = s[2];
    ctx.fillStyle = r === 3 ? "#FFD9A0" : "#E8EDF4";
    ctx.fillRect(x - r + 1, y - r + 1, r * 2 - 1, r * 2 - 1);
  }
}
