// City evolution: project data decides what each building looks like, and projects
// without a building get a new one on a free lot in their district.

export const STATUS_TO_STATE = {
  completed: "operational",
  "in-progress": "construction",
  planned: "planned",
  archived: "archived",
};

export const STATE_LABEL = {
  operational: "Operational",
  construction: "Under construction",
  planned: "Planned",
  archived: "Archived",
};

export function deriveState(projects) {
  if (!projects.length) return "operational";
  const states = projects.map((p) => STATUS_TO_STATE[p.status] || "planned");
  if (states.includes("operational")) return "operational";
  if (states.includes("construction")) return "construction";
  if (states.every((s) => s === "archived")) return "archived";
  return "planned";
}

function blockOrigin(block, cfg) {
  const o = cfg.LAYOUT.BLOCKS[block.join(",")];
  if (!o) throw new Error(`No block ${block.join(",")} in CONFIG.LAYOUT.BLOCKS`);
  return o;
}

/**
 * Resolve buildings (with world positions and states) from the three data files.
 * Returns { buildings, freeLots, warnings }.
 */
export function evolveCity({ districts, buildings, projects }, cfg) {
  const warnings = [];
  const districtById = Object.fromEntries(districts.map((d) => [d.id, d]));
  const byBuilding = new Map();
  for (const p of projects) {
    if (!p.building) continue;
    if (!byBuilding.has(p.building)) byBuilding.set(p.building, []);
    byBuilding.get(p.building).push(p);
  }

  const out = [];
  for (const b of buildings) {
    const d = districtById[b.district];
    if (!d) {
      warnings.push(`Building ${b.id} names unknown district ${b.district}`);
      continue;
    }
    const [bx, by] = blockOrigin(b.block || d.blocks[0], cfg);
    const own = byBuilding.get(b.id) || [];
    out.push({
      ...b,
      x: bx + b.at[0],
      y: by + b.at[1],
      w: b.size[0],
      d: b.size[1],
      color: d.color,
      projects: own,
      state: b.state || deriveState(own),
    });
  }

  for (const id of byBuilding.keys()) {
    if (!buildings.some((b) => b.id === id)) warnings.push(`Project references unknown building ${id}`);
  }

  // Auto-built structures for projects that only name a district.
  const lotQueue = Object.fromEntries(
    districts.map((d) => [
      d.id,
      d.lots.map((l, i) => {
        const [bx, by] = blockOrigin(l.block || d.blocks[0], cfg);
        return { x: bx + l.at[0], y: by + l.at[1], w: l.size[0], d: l.size[1], district: d.id, n: i + 1 };
      }),
    ])
  );
  for (const p of projects) {
    if (p.building || !p.district) continue;
    const d = districtById[p.district];
    const lot = d && lotQueue[d.id].shift();
    if (!lot) {
      warnings.push(`No free lot in ${p.district} for ${p.id}`);
      continue;
    }
    out.push({
      id: `auto-${p.id}`,
      name: p.lotName || p.title,
      district: d.id,
      x: lot.x,
      y: lot.y,
      w: lot.w,
      d: lot.d,
      kind: d.style,
      entrance: "S",
      auto: true,
      color: d.color,
      description: d.isCommons
        ? "Built by the city when a project was added to the Commons."
        : `Built by the city when a new project was added to the ${d.name}.`,
      tech: p.stack || [],
      projects: [p],
      state: STATUS_TO_STATE[p.status] || "planned",
    });
  }

  const freeLots = Object.values(lotQueue).flat();
  for (const b of out) for (const p of b.projects) p._building = b.id;
  return { buildings: out, freeLots, warnings };
}
