// Global tuning knobs. Content lives in js/data, never here.

const reduced =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const CONFIG = {
  // Isometric grid: 2:1 diamonds, 64x32 pixels per tile.
  TILE_W: 64,
  TILE_H: 32,
  // The city is a MAP_SIZE x MAP_SIZE grid of tiles. The ground is drawn as two halves,
  // each under 4096 px wide, the safe texture limit on phones.
  MAP_SIZE: 76,
  // The street plan. Each district owns one or more 12x12 blocks (a sidewalk ring around
  // a 10x10 buildable plot); BLOCKS says where each block sits, by the block ids that
  // js/data uses. The blocks are staggered, so streets meet in T-junctions and jog
  // instead of forming a grid. ROADS are straight one-tile streets [x0, y0, x1, y1];
  // every street must end on another (no dead ends: cars never U-turn). RAIL is the
  // north-south street the elevated railway runs above.
  LAYOUT: {
    BLOCKS: {
      "0,0": [17, 19], // engineering
      "1,0": [30, 16], // intelligence
      "2,0": [43, 21], // financial
      "0,1": [17, 32], // knowledge
      "1,1": [30, 29], // headquarters
      "2,1": [43, 34], // research
      "0,2": [17, 45], // the lake
      "1,2": [30, 42], // the park
      "2,2": [43, 47], // research
    },
    ROADS: [
      // north-south
      [16, 18, 16, 57],
      [29, 15, 29, 57],
      [42, 15, 42, 59],
      [55, 20, 55, 59],
      // west quarter
      [16, 18, 29, 18],
      [16, 31, 29, 31],
      [16, 44, 29, 44],
      [16, 57, 29, 57],
      // middle quarter
      [29, 15, 42, 15],
      [29, 28, 42, 28],
      [29, 41, 42, 41],
      [29, 54, 42, 54],
      // east quarter
      [42, 20, 55, 20],
      [42, 33, 55, 33],
      [42, 46, 55, 46],
      [42, 59, 55, 59],
    ],
    RAIL: { x: 42, station: [36, 39] },
  },

  // Discrete zoom levels keep the pixel art crisp; transitions tween between them.
  ZOOM_LEVELS: [0.5, 0.75, 1, 1.5, 2, 3],
  ZOOM_MIN: 0.5,
  ZOOM_MAX: 3,
  DEFAULT_ZOOM: 1,
  FOCUS_ZOOM: 1.5,

  // Motion. Reduced-motion users get instant camera moves and a still city.
  reducedMotion: reduced,
  ambientMotion: !reduced,
  CAMERA_TWEEN_MS: reduced ? 0 : 650,
  ZOOM_TWEEN_MS: reduced ? 0 : 160,
  VEHICLE_COUNT: 18,
  SHIP_COUNT: 4,

  COLORS: {
    background: "#0B1424",
    building: "#14243A",
    elevated: "#20354B",
    accent: "#FF873E",
    warm: "#FFB86B",
    text: "#E8EDF4",
    textDim: "#A8C4D9",
  },

  // Optional hand-drawn art. Map a building id to an image (or four images, one per
  // camera orientation). Anchor is the pixel of the image sitting on the footprint's
  // top (north) ground corner. Leave empty to use the procedural pixel art.
  //   "systems-centre": { src: "assets/buildings/systems-centre.png", anchor: [128, 180] }
  //   "systems-centre": { src: ["a.png","b.png","c.png","d.png"], anchor: [128, 180] }
  ASSET_OVERRIDES: {},

};
