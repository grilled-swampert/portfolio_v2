// Night palette for the city. Light comes from the upper left: the screen-left (south)
// face is lit, the screen-right (east) face is in shadow, roofs catch the most light.
import { CONFIG } from "../../config.js";
import { desaturate, shade } from "./pixel.js";

export const C = {
  bg: CONFIG.COLORS.background,
  accent: CONFIG.COLORS.accent,
  warm: CONFIG.COLORS.warm,
  text: CONFIG.COLORS.text,
  textDim: CONFIG.COLORS.textDim,

  lit: "#FFB86B",
  litHot: "#FFD9A0",
  litDim: "#D88B4C",
  winDark: "#0B1626",
  glassDark: "#132A44",
  glassLine: "#1E3B5C",

  grass: ["#173630", "#193A33", "#16332D", "#1B3D35"],
  grassSpeck: ["#21483E", "#123029", "#25503F"],
  sidewalk: "#24364B",
  sidewalkLine: "#1C2C3F",
  curb: "#3A5068",
  plaza: "#29405A",
  plazaLine: "#22364D",
  road: "#131D2A",
  roadSpeck: "#182433",
  roadMark: "#5E7590",
  crosswalk: "#4A5F78",
  water: "#0C2741",
  waterLight: "#123557",
  waterGlint: "#3E7BAA",
  bank: "#0A1B2C",
  sea: "#0A2138",
  seaLight: "#0F2B48",
  sand: "#3B3A3A",
  sandSpeck: ["#46443F", "#33312F", "#4C4A44"],
  quay: "#2C3644",
  quayEdge: "#D9A441",
  plank: "#4A3A2C",
  plankDark: "#33281F",
  path: "#34383F",
  pathSpeck: "#3E434B",
  lot: "#262229",
  lotSpeck: "#332C30",
  foundation: "#202E40",

  trunk: "#3B2A22",
  leaf: ["#1C4A3A", "#24594A", "#163A2E", "#2F6B55"],
  pine: ["#173E35", "#1F4F43", "#122F28"],
  pole: "#4F6580",
  metal: "#5D7189",
  scaffold: "#9A7448",
  hazard: "#FF873E",
};

const TONES = {
  body: { top: "#20354B", left: "#1A2D45", right: "#111F33", edge: "#2E4A68" },
  stone: { top: "#2F445C", left: "#2A3D54", right: "#1B293B", edge: "#425B78" },
  glass: { top: "#20354B", left: "#173250", right: "#0F2239", edge: "#2E5578" },
  brick: { top: "#3A3238", left: "#3E2D31", right: "#2A1F24", edge: "#58434A" },
  concrete: { top: "#36424F", left: "#2E3946", right: "#222B36", edge: "#46525F" },
  metal: { top: "#36485C", left: "#30425A", right: "#223143", edge: "#4B5F77" },
  dark: { top: "#1A2638", left: "#152135", right: "#0D1626", edge: "#25344B" },
  roof: { top: "#34465E", left: "#2F4058", right: "#223047", edge: "#445A76" },
  terracotta: { top: "#58403C", left: "#4E3633", right: "#3A2827", edge: "#6C504A" },
  dome: { top: "#4C7386", left: "#4C7386", right: "#2C4A5E", edge: "#6F98A8" },
  copper: { top: "#3F6E66", left: "#3F6E66", right: "#28494A", edge: "#5E9488" },
};

export function tone(name, state) {
  const t = TONES[name] || TONES.body;
  if (state !== "archived") return t;
  const f = (c) => shade(desaturate(c, 0.65), -0.22);
  return { top: f(t.top), left: f(t.left), right: f(t.right), edge: f(t.edge) };
}
