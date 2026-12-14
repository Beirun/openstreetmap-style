# openstreetmap-style

A MapLibre style modeled on Google Maps, in light and dark. The colors were measured from screenshots of Google
Maps at the same views (see the comparison below). The style is built from
[OpenFreeMap](https://openfreemap.org)'s Bright style, so it needs no API key. Besides recoloring, the build
thins side streets, widens main roads, hides bus stops and footpaths until you zoom in, sets labels in upright
type, and redraws the map pins as filled colored circles with white glyphs.

Files:

- `styles/roadmap-light.json` and `styles/roadmap-dark.json`: the styles.
- `sprites/roadmap-{light,dark}{,@2x}.{png,json}`: the pin and station icons the styles load.

## Use it

Any MapLibre GL JS map can load the files by URL:

```js
const map = new maplibregl.Map({
  container: "map",
  style: "https://raw.githubusercontent.com/Beirun/openstreetmap-style/main/styles/roadmap-light.json",
});
```

The tiles and fonts come from OpenFreeMap's servers. The icons come from this repository's `sprites/` folder,
through the same `raw.githubusercontent.com` host, so the style works as long as both are reachable.

## Comparison

The same view in three basemaps. "Default" is CARTO's free Positron and Dark Matter, which need no API key.

### Light

| Default (CARTO Positron) | openstreetmap-style | Google Maps |
| --- | --- | --- |
| ![London, default](docs/compare/london-default-light.jpg) | ![London, openstreetmap-style](docs/compare/london-roadmap-light.jpg) | ![London, Google Maps](docs/compare/london-google-light.jpg) |
| ![New York, default](docs/compare/new-york-default-light.jpg) | ![New York, openstreetmap-style](docs/compare/new-york-roadmap-light.jpg) | ![New York, Google Maps](docs/compare/new-york-google-light.jpg) |

### Dark

| Default (CARTO Dark Matter) | openstreetmap-style | Google Maps (Android app) |
| --- | --- | --- |
| ![London, default dark](docs/compare/london-default-dark.jpg) | ![London, openstreetmap-style dark](docs/compare/london-roadmap-dark.jpg) | ![London, Google Maps dark](docs/compare/london-google-dark.jpg) |
| ![New York, default dark](docs/compare/new-york-default-dark.jpg) | ![New York, openstreetmap-style dark](docs/compare/new-york-roadmap-dark.jpg) | ![New York, Google Maps dark](docs/compare/new-york-google-dark.jpg) |

Google Maps on the web has no dark theme, so the dark Google shots come from the Google Maps app on an Android
phone set to dark mode. They are not pixel-matched to the other two columns: the phone screen is smaller, so the
shots show a slightly different area at a larger text size, and they still include the app's search bar, filter
chips and buttons. The status bar was cropped off and the account photo in the search bar was painted over.

### What matches

These values were read from the Google shots above and set in `src/palettes.mjs`.

| | Light | Dark |
| --- | --- | --- |
| Land | `#f5f3f4` | `#1e2a3e` |
| Water | `#8fdaed` | `#02122a` |
| Parks | `#c5f1d8` | `#264a54` |
| Main roads | `#d8dfe6` | `#4a5a72` |
| Highways | `#8da5c3` | `#5a6d8d` |
| Side streets | white with a `#dbdbe1` edge | `#2a364e` |
| Hospital areas | `#fbeae6` | `#3c3e57` |

The pin colors follow Google's categories: purple for attractions, pink for hotels, orange for food, blue for
shops and transit, green for parks, red for medical, grey-blue for places of worship. Stations are small
red-and-blue roundels, and park names are plain green text. Side streets are hairlines and main roads are wide,
as in Google.

### What still differs

- Google tints whole commercial districts a cream color. That comes from its own data. Here the tint only
  appears on the retail and commercial areas that OpenStreetMap has mapped, so it looks much weaker.
- Google shows Big Ben, the London Eye and similar landmarks as pins. Which places get a pin here depends on
  OpenStreetMap's data and a per-category ranking in `src/poi.mjs`, so the set differs.
- Google shortens street names ("W 37th St") and sets labels in Roboto. Labels here use OpenStreetMap's full
  names in Noto Sans. I looked for a hosted Roboto glyph set and found none that works: the OpenMapTiles font
  server returns the same 2.7 KB reply for every Roboto glyph range, including Chinese and Arabic.
- The pin glyphs are the Maki icons from OpenFreeMap's sprite, not Google's drawings.
- The dark Google shots are scaled and cropped differently, as noted above.

The default and openstreetmap-style shots, and the light Google shots, are 1280 by 577 at the same center.
MapLibre zoom 14 matches Google's `z=15`, because MapLibre's tiles are twice as large. To retake the MapLibre
shots, serve the repo and open `preview/shot.html?style=default|roadmap&theme=light|dark&place=london|new-york`
(or `&lng=..&lat=..&z=..` for any view). The Google shots are screenshots of Google's map embed at `z=15`.

## Preview

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/preview/. The page has Light and Dark buttons and a few places to fly to.
MapLibre reports any invalid layer in the status line, so the page also works as a quick check after a build.
On `localhost` the preview loads the sprites from your working copy, so you can check a local build before you
push it. Other hosts use the sprite URL written in the style.

## Change the style

The build needs Node 18 or newer and [ImageMagick](https://imagemagick.org) (`magick` on your PATH), which it
uses to redraw the sprite icons.

```sh
npm run build
```

- Colors live in `src/palettes.mjs`, one object per theme, including the pin colors.
- `src/build.mjs` assigns each upstream layer to a color by its id and makes the structural changes: road
  widths, which labels show at which zoom, label fonts, and POI filters. When a layer has a color but no rule,
  the build lists it, which is how a new layer in the upstream style gets noticed.
- `src/poi.mjs` holds the POI categories and the rank limits that decide which places get a pin at each zoom.
  The `rank` value in the tiles only orders features within one tile, so each category has its own limit.
- `src/sprite.mjs` turns the upstream icons into the filled-circle pins and the station roundel.
- `npm run update-upstream` refetches the Bright style into `upstream/bright.json`. The sprite sheets in
  `upstream/sprite/` are a snapshot of OpenFreeMap's. Run the update, rebuild, and check the preview.

The built styles point at `https://raw.githubusercontent.com/Beirun/openstreetmap-style/main/sprites`. To host the
sprites elsewhere, build with `SPRITE_BASE=https://your.host/sprites npm run build`.

Building footprints fade in between zoom 15 and 17.5, so mid-zoom city views stay light.

## Limits

- This is an approximation. It uses OpenStreetMap data, so places, labels and POIs differ from Google's, as
  listed above.
- Highway shields keep the upstream's white boxes, which look bright on the dark theme. They only appear from
  zoom 16.
- Icons that the upstream sprite does not have (offices, bollards and a few more) are left off the map.
- 3D buildings, traffic and satellite are not part of the style.

## License

The scripts and preview are MIT. The style and sprite files are derived from OpenFreeMap's Bright style, whose
design is CC BY 4.0. See `NOTICE` for the credits you need to keep.

The four `docs/compare/*-google-*.jpg` images are screenshots of Google Maps, copyright Google, with Google's
attribution left in the frame. They are here for comparison only and are not covered by this repository's license.
