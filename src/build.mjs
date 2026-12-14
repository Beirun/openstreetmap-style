// Builds styles/roadmap-light.json and styles/roadmap-dark.json from the upstream snapshot.
//
//   node src/build.mjs            build both styles
//   node src/build.mjs --update   refetch the upstream snapshot first
//
// Every layer that has a color is assigned to a feature by its id. A layer with a color and no
// rule is listed at the end, so a new upstream layer cannot slip through unthemed.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dark, light } from "./palettes.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const UPSTREAM_URL = "https://tiles.openfreemap.org/styles/bright";
const upstreamPath = join(root, "upstream", "bright.json");

if (process.argv.includes("--update")) {
  const res = await fetch(UPSTREAM_URL);
  if (!res.ok) throw new Error(`Could not fetch ${UPSTREAM_URL}: ${res.status}`);
  await writeFile(upstreamPath, JSON.stringify(await res.json(), null, 2) + "\n");
  console.log("updated upstream/bright.json");
}

const upstream = JSON.parse(await readFile(upstreamPath, "utf8"));

// ---- layer id -> palette role ------------------------------------------------------------

const ROAD_ROLE = {
  minor: "minor",
  "service-track": "minor",
  link: "arterial",
  "secondary-tertiary": "arterial",
  "motorway-link": "motorway",
  motorway: "motorway",
  primary: "primary",
  trunk: "primary",
  "trunk-primary": "primary",
};

/** Returns the paint properties for one layer, or null when no rule covers it. */
function paintFor(layer, p) {
  const { id, type } = layer;

  // Roads: tunnel-*, highway-* and bridge-*, each with an optional -casing.
  const road = id.match(/^(?:tunnel|highway|bridge)-(.+?)(-casing)?$/);
  if (road) {
    const [, kind, casing] = road;
    if (kind === "path") return { "line-color": casing ? p.land : p.path };
    if (kind === "railway" || kind === "railway-hatching") return { "line-color": p.rail };
    const role = ROAD_ROLE[kind];
    if (role) return { "line-color": casing ? p.road[role].casing : p.road[role].fill };
  }

  const rules = [
    [/^background$/, { "background-color": p.land }],
    [/^landcover-(glacier|ice-shelf)$/, { "fill-color": p.ice }],
    [/^landuse-(residential|suburb)$/, { "fill-color": p.residential }],
    [/^landuse-commercial$/, { "fill-color": p.commercial }],
    [/^landuse-industrial$/, { "fill-color": p.industrial }],
    [/^landuse-cemetery$/, { "fill-color": p.cemetery }],
    [/^landuse-hospital$/, { "fill-color": p.hospital }],
    [/^landuse-school$/, { "fill-color": p.school }],
    [/^landuse-railway$/, { "fill-color": p.railwayLand }],
    [/^(park|landcover-grass-park)$/, { "fill-color": p.park }],
    [/^landcover-wood$/, { "fill-color": p.wood, "fill-outline-color": "rgba(0,0,0,0)" }],
    [/^landcover-grass$/, { "fill-color": p.grass }],
    [/^landcover-sand$/, { "fill-color": p.sand }],
    [/^water(-intermittent)?$/, { "fill-color": p.water }],
    [/^waterway(?!_line_label)/, { "line-color": p.water }],
    [
      /^building$/,
      { "fill-color": ["interpolate", ["linear"], ["zoom"], 15, p.land, 17.5, p.building] },
    ],
    [
      /^building-top$/,
      {
        "fill-color": ["interpolate", ["linear"], ["zoom"], 15, p.land, 17.5, p.buildingTop],
        "fill-outline-color": ["interpolate", ["linear"], ["zoom"], 15, p.land, 17.5, p.buildingOutline],
      },
    ],
    [/^aeroway-area$/, { "fill-color": p.aeroway }],
    [/^aeroway-(taxiway|runway)$/, { "line-color": p.runway }],
    [/^aeroway-(taxiway|runway)-casing$/, { "line-color": p.runwayCasing }],
    [/^road_area_pier$/, { "fill-color": p.pier }],
    [/^road_pier$/, { "line-color": p.pier }],
    [/^highway-area$/, { "fill-color": p.highwayArea, "fill-outline-color": p.highwayAreaOutline }],
    [/^railway/, { "line-color": p.rail }],
    [/^ferry$/, { "line-color": p.ferry }],
    [/^cablecar/, { "line-color": p.rail }],
    [/^boundary_2$/, { "line-color": p.boundaryCountry }],
    [/^boundary_(3|disputed)$/, { "line-color": p.boundaryState }],

    // Labels.
    [/^waterway_line_label$/, label(p.label.water, p.label.haloWater)],
    [/^water_name_/, label(p.label.water, p.label.haloWater)],
    [/^poi_transit$/, label(p.label.transit, p.label.halo)],
    [/^poi_/, label(p.label.poi, p.label.halo)],
    [/^highway-name-path$/, label(p.label.path, p.label.halo)],
    [/^highway-name-/, label(p.label.road, p.label.halo)],
    [/^airport$/, label(p.label.poi, p.label.halo)],
    [/^label_state$/, label(p.label.state, p.label.halo)],
    [/^label_country_/, label(p.label.country, p.label.halo)],
    [/^label_/, label(p.label.place, p.label.halo)],
  ];

  const hit = rules.find(([re]) => re.test(id));
  if (!hit) return null;
  // Only touch property kinds the layer type supports, so a rule cannot add an invalid property.
  const allowed = { fill: "fill-", line: "line-", background: "background-", symbol: "text-" }[type];
  if (!allowed) return null;
  return Object.fromEntries(Object.entries(hit[1]).filter(([k]) => k.startsWith(allowed)));
}

function label(color, halo) {
  return { "text-color": color, "text-halo-color": halo };
}

// ---- build ---------------------------------------------------------------------------------

function build(name, palette) {
  const style = structuredClone(upstream);
  style.name = `Roadmap ${name}`;
  style.id = `roadmap-${name.toLowerCase()}`;
  style.metadata = {
    ...(style.metadata ?? {}),
    "roadmap:theme": name.toLowerCase(),
    "roadmap:upstream": UPSTREAM_URL,
  };

  const uncovered = [];
  for (const layer of style.layers) {
    const colored = Object.keys(layer.paint ?? {}).some((k) => k.includes("color"));
    const paint = paintFor(layer, palette);
    if (paint && Object.keys(paint).length) {
      layer.paint = { ...(layer.paint ?? {}), ...paint };
    } else if (colored) {
      uncovered.push(layer.id);
    }
  }
  return { style, uncovered };
}

await mkdir(join(root, "styles"), { recursive: true });
for (const [name, palette] of [["Light", light], ["Dark", dark]]) {
  const { style, uncovered } = build(name, palette);
  const file = join(root, "styles", `roadmap-${name.toLowerCase()}.json`);
  await writeFile(file, JSON.stringify(style) + "\n");
  console.log(`wrote styles/roadmap-${name.toLowerCase()}.json (${style.layers.length} layers)`);
  if (uncovered.length) console.log(`  colored layers with no rule: ${uncovered.join(", ")}`);
}
