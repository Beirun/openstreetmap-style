// POI classes, grouped by the color Google gives them. Names are OpenMapTiles POI classes, which
// are also the icon names in the upstream sprite.

export const POI_GROUPS = {
  attraction: [
    "attraction", "museum", "monument", "art_gallery", "castle", "theatre", "cinema", "library",
    "stadium", "zoo", "aquarium", "amusement_park", "music", "lighthouse", "town_hall", "embassy",
    "college", "school", "swimming", "golf",
  ],
  worship: ["place_of_worship", "religious_christian", "religious_jewish", "religious_muslim"],
  lodging: ["lodging"],
  food: ["restaurant", "cafe", "bar", "beer", "fast_food", "bakery", "ice_cream", "sushi", "alcohol_shop"],
  shop: [
    "shop", "clothing_store", "grocery", "gift", "florist", "furniture", "hairdresser", "commercial",
    "bank", "laundry", "butcher", "bicycle", "bicycle_rental", "fuel", "car",
  ],
  nature: [
    "park", "garden", "playground", "dog_park", "pitch", "campsite", "picnic_site", "cemetery",
    "soccer", "tennis", "baseball", "basketball", "cricket", "american_football", "skiing",
  ],
  medical: ["hospital", "doctors", "dentist", "pharmacy", "veterinary"],
  transit: ["rail", "railway", "railway_metro", "railway_light", "airport", "heliport", "airfield"],
  bus: ["bus", "ferry", "harbor", "aerialway"],
};

/** A `match` expression on the POI class, taking one value per group. */
export function byPoiGroup(values) {
  const expr = ["match", ["get", "class"]];
  for (const [group, classes] of Object.entries(POI_GROUPS)) expr.push(classes, values[group] ?? values.transit);
  expr.push(values.other);
  return expr;
}

// Which POIs show when. The `rank` field in the tiles only orders features within one tile, and it
// is not comparable across classes: Big Ben is rank 10 and Westminster Abbey is 26, while a bus
// stop can be rank 1. So each category gets its own limits. `early` is the highest rank drawn from
// zoom 13.5; `late` is the highest rank drawn from zoom 15. Higher means more places.
export const POI_LIMITS = [
  {
    classes: [
      "attraction", "castle", "monument", "museum", "art_gallery", "theatre", "zoo", "aquarium",
      "amusement_park", "stadium",
    ],
    early: 31, late: 81,
  },
  { classes: ["place_of_worship", "religious_christian", "religious_jewish", "religious_muslim"], early: 31, late: 81 },
  { classes: ["lodging"], early: 26, late: 61 },
  { classes: ["restaurant", "cafe", "bar", "fast_food"], early: 18, late: 61 },
  { classes: ["shop", "clothing_store"], early: 14, late: 61 },
  { classes: ["park", "garden"], early: 31, late: 81 },
  { classes: ["railway", "airport"], early: 1000, late: 1000 },
  { classes: ["hospital", "doctors", "pharmacy"], early: 0, late: 31 },
];

/** Classes drawn at zoom 15 with the upstream rank bands, for everything not covered above. */
export const POI_OTHER = [
  ...new Set([
    ...POI_GROUPS.attraction, ...POI_GROUPS.food, ...POI_GROUPS.shop, ...POI_GROUPS.nature,
    "railway_metro", "railway_light", "ferry",
  ]),
].filter((c) => !POI_LIMITS.some((l) => l.classes.includes(c)));

// Icons whose glyph is white on a blue square in the upstream sprite, not a colored glyph on a ring.
export const SQUARE_ICONS = new Set([
  "bus", "railway", "railway_light", "railway_metro", "airport", "ferry", "heliport", "harbor",
  "aerialway", "airfield", "fuel", "car",
]);

/** Station icons, drawn as roundels instead of badges. */
export const ROUNDEL_ICONS = new Set(["railway", "railway_metro", "railway_light"]);

/** Icons drawn with no badge at all: Google writes park names as plain green text. */
export const NO_ICON = new Set(["park", "garden"]);

/** The palette.badge key for an icon name, or null when the icon is left as it is. */
export function badgeGroup(name) {
  for (const [group, classes] of Object.entries(POI_GROUPS)) {
    if (classes.includes(name)) return group === "bus" ? "transit" : group;
  }
  return null;
}

/** POI classes the upstream sprite has no icon for. Left in, they show as bare text at street level. */
export const POI_NO_ICON = [
  "office", "atm", "sports_centre", "bicycle_parking", "hackerspace", "gate", "motorcycle_parking",
  "bollard", "recycling", "lift_gate", "running", "cycle_barrier", "athletics", "boxing", "brownfield",
  "cycling", "escape_game", "ice_rink", "toll_booth", "swimming_pool", "ferry_terminal",
];
