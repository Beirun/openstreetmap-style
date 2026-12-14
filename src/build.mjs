// Builds styles/roadmap-light.json and styles/roadmap-dark.json from the upstream snapshot.
//
//   node src/build.mjs            build both styles
//   node src/build.mjs --update   refetch the upstream snapshot first
//
// Every layer that has a color is assigned to a feature by its id. A layer with a color and no
// rule is listed at the end, so a new upstream layer cannot slip through unthemed. After the
// colors, a few structural changes (see `restructure`) match Google's layout: fewer bus stops,
// upright labels, tinted shopping areas and opaque parks.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dark, light } from "./palettes.mjs";
import { POI_LIMITS, POI_NO_ICON, POI_OTHER, byPoiGroup } from "./poi.mjs";
import { buildSprites } from "./sprite.mjs";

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

// Where the generated sprites are served from. The committed styles point at the repository's raw
// URLs; set SPRITE_BASE to test a different host.
const SPRITE_BASE =
  process.env.SPRITE_BASE ?? "https://raw.githubusercontent.com/Beirun/openstreetmap-style/main/sprites";

// ---- roads -------------------------------------------------------------------------------------

/** Maps the kind in a road layer id to the palette roles it draws. */
function roadColor(kind, casing, p) {
  const part = casing ? "casing" : "fill";
  const r = p.road;
  switch (kind) {
    case "minor":
    case "service-track":
      return r.minor[part];
    case "link":
      return r.tertiary[part];
    case "secondary-tertiary":
      return ["match", ["get", "class"], "secondary", r.secondary[part], r.tertiary[part]];
    case "primary":
      return r.primary[part];
    case "trunk":
    case "motorway":
    case "motorway-link":
      return r.motorway[part];
    case "trunk-primary":
      return ["match", ["get", "class"], "trunk", r.motorway[part], r.primary[part]];
    default:
      return null;
  }
}

/** Returns the paint properties for one layer, or null when no rule covers it. */
function paintFor(layer, p) {
  const { id, type } = layer;

  // Roads: tunnel-*, highway-* and bridge-*, each with an optional -casing.
  const road = id.match(/^(?:tunnel|highway|bridge)-(.+?)(-casing)?$/);
  if (road) {
    const [, kind, casing] = road;
    if (kind === "path") return { "line-color": casing ? p.land : p.path };
    if (kind === "railway" || kind === "railway-hatching") return { "line-color": p.rail };
    const color = roadColor(kind, !!casing, p);
    if (color) return { "line-color": color };
  }

  const fade = (from, to) => ["interpolate", ["linear"], ["zoom"], 15, from, 17.5, to];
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
    [/^building$/, { "fill-color": fade(p.land, p.building) }],
    [
      /^building-top$/,
      {
        "fill-color": fade(p.land, p.buildingTop),
        "fill-outline-color": fade(p.land, p.buildingOutline),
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
    [/^poi_transit_bus$/, label(p.label.poi.bus, p.label.halo)],
    [/^poi_transit$/, label(byPoiGroup(p.label.poi), p.label.halo)],
    [/^poi_/, label(byPoiGroup(p.label.poi), p.label.halo)],
    [/^highway-name-path$/, label(p.label.path, p.label.halo)],
    [/^highway-name-/, label(p.label.road, p.label.halo)],
    [/^airport$/, label(p.label.poi.transit, p.label.halo)],
    [/^label_state$/, label(p.label.state, p.label.halo)],
    [/^label_country_/, label(p.label.country, p.label.halo)],
    [/^label_other$/, label(p.label.district, p.label.halo)],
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

/**
 * Re-draws the width curve of a road layer: samples the upstream curve at whole zooms and scales
 * the samples by `factor(zoom)`. Stops outside zoom 10..18 are kept as they are.
 */
function reshapeWidths(expr, factor) {
  const base = expr[1][1];
  const stops = [];
  for (let i = 3; i < expr.length; i += 2) stops.push([expr[i], expr[i + 1]]);
  const at = (z) => {
    if (z <= stops[0][0]) return stops[0][1];
    if (z >= stops.at(-1)[0]) return stops.at(-1)[1];
    const i = stops.findIndex(([sz], k) => sz <= z && z < stops[k + 1][0]);
    const [z0, w0] = stops[i], [z1, w1] = stops[i + 1];
    return w0 + ((base ** (z - z0) - 1) / (base ** (z1 - z0) - 1)) * (w1 - w0);
  };
  const keep = stops.filter(([z]) => z < 10 || z > 18);
  const zooms = [10, 12, 13, 14, 15, 16, 17, 18];
  const merged = [...keep.filter(([z]) => z < 10), ...zooms.map((z) => [z, +(at(z) * factor(z)).toFixed(3)]), ...keep.filter(([z]) => z > 18)];
  return [expr[0], expr[1], expr[2], ...merged.flat()];
}

/** A factor that is 1 up to zoom 11, `f0` from zoom 14 to 15, and back to 1 by zoom 18. */
const easeTo1 = (f0) => (z) => {
  if (z <= 11) return 1;
  if (z < 14) return 1 + ((f0 - 1) * (z - 11)) / 3;
  if (z <= 15) return f0;
  return z >= 18 ? 1 : f0 + ((1 - f0) * (z - 15)) / 3;
};

// ---- structure -----------------------------------------------------------------------------------

/** Changes that colors alone cannot do. Works on the style in place. */
function restructure(style, p) {
  const byId = new Map(style.layers.map((l) => [l.id, l]));
  const need = (id) => {
    const layer = byId.get(id);
    if (!layer) throw new Error(`upstream layer "${id}" is missing; the Bright style changed`);
    return layer;
  };

  // Italics are not part of Google's look. Noto Sans has only Regular, Bold and Italic.
  for (const layer of style.layers) {
    const fonts = layer.layout?.["text-font"];
    if (fonts) layer.layout["text-font"] = fonts.map((f) => (f === "Noto Sans Italic" ? "Noto Sans Regular" : f));
  }

  // Shopping and retail zones carry Google's cream tint. Bright only draws "commercial".
  need("landuse-commercial").filter = [
    "all",
    ["match", ["geometry-type"], ["MultiPolygon", "Polygon"], true, false],
    ["match", ["get", "class"], ["commercial", "retail"], true, false],
  ];
  need("landuse-commercial").paint["fill-opacity"] = ["interpolate", ["linear"], ["zoom"], 11, 0, 13, 1];

  // Parks are solid in Google. Bright draws them as a faint wash over the land.
  for (const id of ["park", "landcover-grass-park"]) {
    need(id).paint["fill-opacity"] = ["interpolate", ["linear"], ["zoom"], 5, 0.5, 11, 1];
  }
  for (const id of ["landcover-grass", "landcover-wood"]) {
    need(id).paint["fill-opacity"] = ["interpolate", ["linear"], ["zoom"], 8, 0.4, 12, 1];
  }

  // POIs. Bright draws bus stops twice (its transit layer and the rank layers) and labels offices,
  // gates and bollards. Google shows notable places first and keeps the rest for closer zooms.
  const point = ["match", ["geometry-type"], ["MultiPoint", "Point"], true, false];
  const inClasses = (list) => ["match", ["get", "class"], list, true, false];
  const rank = (lo, hi) => [[">=", ["get", "rank"], lo], ...(hi ? [["<", ["get", "rank"], hi]] : [])];

  const transit = need("poi_transit");
  transit.filter = inClasses(["airport", "rail"]);
  const bus = structuredClone(transit);
  bus.id = "poi_transit_bus";
  bus.minzoom = 16.5;
  bus.filter = ["==", ["get", "class"], "bus"];
  style.layers.splice(style.layers.indexOf(transit) + 1, 0, bus);

  // One clause per category: its classes, with the rank band for this layer.
  const band = (lo, hi) => (l) => {
    const [from, to] = hi === "early" ? [0, l.early] : [l.early, l.late];
    return to > from ? ["all", inClasses(l.classes), [">=", ["get", "rank"], from], ["<", ["get", "rank"], to]] : null;
  };
  const early = POI_LIMITS.map(band(0, "early")).filter(Boolean);
  const late = POI_LIMITS.map(band(0, "late")).filter(Boolean);
  const covered = POI_LIMITS.map((l) => ["all", inClasses(l.classes), ["<", ["get", "rank"], l.late]]);

  need("poi_r1").filter = ["all", point, ["any", ...early]];
  need("poi_r1").minzoom = 13.5;
  need("poi_r7").filter = ["all", point, ["any", ...late, ["all", inClasses(POI_OTHER), ...rank(7, 20)]]];
  need("poi_r7").minzoom = 15;
  // Closest zoom: everything the layers above did not already draw, except bus stops.
  need("poi_r20").filter = [
    "all", point, ...rank(20), ["!=", ["get", "class"], "bus"], ["!", inClasses(POI_NO_ICON)], ["!", ["any", ...covered]],
  ];

  // Google writes park names as plain green text, with no icon.
  const plain = inClasses(["park", "garden"]);
  for (const id of ["poi_r1", "poi_r7", "poi_r20"]) {
    const layout = need(id).layout;
    layout["icon-image"] = ["case", plain, "", layout["icon-image"]];
    layout["text-anchor"] = ["case", plain, "center", "top"];
    layout["text-offset"] = ["case", plain, ["literal", [0, 0]], ["literal", [0, 0.7]]];
    layout["text-size"] = 12;
  }

  // Local streets are hairlines in Google and main roads are wide. Thin one, widen the other; both
  // return to the upstream widths by zoom 18.
  const widthRules = [
    [/^(highway|tunnel|bridge)-(minor|service-track|link)(-casing)?$/, 0.62],
    [/^(highway|tunnel|bridge)-(secondary-tertiary|primary|trunk|trunk-primary)(-casing)?$/, 1.5],
    [/^(highway|tunnel|bridge)-(motorway|motorway-link)(-casing)?$/, 1.3],
  ];
  for (const layer of style.layers) {
    const rule = widthRules.find(([re]) => re.test(layer.id));
    const w = layer.paint?.["line-width"];
    if (rule && Array.isArray(w)) layer.paint["line-width"] = reshapeWidths(w, easeTo1(rule[1]));
  }

  // Google names most streets from zoom 15 (14 on the map scale used here).
  need("highway-name-minor").minzoom = 14;

  // The river's name should win over the POIs that crowd it, so it moves above them.
  const waterNames = style.layers.filter((l) => /^(waterway_line_label|water_name_point_label|water_name_line_label)$/.test(l.id));
  style.layers = style.layers.filter((l) => !waterNames.includes(l));
  style.layers.splice(style.layers.findIndex((l) => l.id === "poi_transit_bus") + 1, 0, ...waterNames);

  // Ferry routes are dotted lines across the river in Bright. Google leaves them out at this scale.
  need("ferry").minzoom = 16;

  // Stations are small roundels in Google.
  for (const id of ["poi_r1", "poi_r7", "poi_r20"]) {
    need(id).layout["icon-size"] = ["case", inClasses(["railway"]), 0.62, 1];
  }

  // Footpaths, one-way arrows and road-number shields only appear when zoomed in.
  for (const layer of style.layers) {
    if (/-path(-casing)?$/.test(layer.id)) layer.minzoom = 16.5;
  }
  for (const id of ["road_oneway", "road_oneway_opposite"]) need(id).minzoom = 17;
  for (const id of ["highway-shield-non-us", "highway-shield-us-interstate", "road_shield_us"]) need(id).minzoom = 16;

  // District names: Google sets them in bold capitals with wide tracking.
  const district = need("label_other");
  district.layout["text-font"] = ["Noto Sans Bold"];
  district.layout["text-letter-spacing"] = 0.12;
  district.layout["text-size"] = ["interpolate", ["linear"], ["zoom"], 8, 9, 12, 10.5, 15, 12];

  // Street names are small in Google.
  for (const id of ["highway-name-major", "highway-name-minor"]) {
    need(id).layout["text-size"] = ["interpolate", ["linear"], ["zoom"], 13, 10.5, 16, 12.5];
  }

  // Water names and road names stay upright; widen the water name's tracking a little.
  need("water_name_point_label").layout["text-letter-spacing"] = 0.15;
}

// ---- build ---------------------------------------------------------------------------------------

function build(name, palette) {
  const style = structuredClone(upstream);
  style.name = `Roadmap ${name}`;
  style.id = `roadmap-${name.toLowerCase()}`;
  style.metadata = {
    ...(style.metadata ?? {}),
    "roadmap:theme": name.toLowerCase(),
    "roadmap:upstream": UPSTREAM_URL,
  };

  restructure(style, palette);
  style.sprite = `${SPRITE_BASE}/roadmap-${name.toLowerCase()}`;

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
await buildSprites(root, [
  { name: "light", palette: light },
  { name: "dark", palette: dark },
]);
console.log("wrote sprites/roadmap-{light,dark}{,@2x}.{png,json}");
for (const [name, palette] of [["Light", light], ["Dark", dark]]) {
  const { style, uncovered } = build(name, palette);
  const file = join(root, "styles", `roadmap-${name.toLowerCase()}.json`);
  await writeFile(file, JSON.stringify(style) + "\n");
  console.log(`wrote styles/roadmap-${name.toLowerCase()}.json (${style.layers.length} layers)`);
  if (uncovered.length) console.log(`  colored layers with no rule: ${uncovered.join(", ")}`);
}
