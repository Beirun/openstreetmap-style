# openstreetmap-style

A MapLibre style that looks like a classic road map: pale land, green parks, light blue water,
white streets and soft yellow highways. It comes in light and dark. It is built from
[OpenFreeMap](https://openfreemap.org)'s Bright style by changing colors only, so it needs no API key.

Light and dark files:

- `styles/roadmap-light.json`
- `styles/roadmap-dark.json`

## Use it

Any MapLibre GL JS map can load the files by URL:

```js
const map = new maplibregl.Map({
  container: "map",
  style: "https://raw.githubusercontent.com/Beirun/openstreetmap-style/main/styles/roadmap-light.json",
});
```

The tiles, fonts and icons come from OpenFreeMap's servers, so the style works as long as those are reachable.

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

What the shots show:

- The default is monochrome. Parks and water are barely tinted, and there are no icons, so it recedes behind
  markers. This style adds color, transit and place icons, and shields, so it carries more information and
  competes with markers more.
- Against Google Maps the layout of the map is close: pale land, green parks, blue water, white streets.
  Google's water is a stronger cyan and its parks a stronger green than here.
- Google tints busy commercial areas a warm peach and draws major roads in blue-grey. This style has no area
  tint, and it keeps the older convention of yellow major roads.
- Google labels fewer places and uses larger, rounder icons. This style labels more bus and rail stops, which
  makes dense areas such as central London look busier.

The default and openstreetmap-style shots, and the light Google shots, are 1280 by 577 at the same center. MapLibre zoom 14 matches Google's `z=15`, because MapLibre's
tiles are twice as large. To retake the MapLibre shots, serve the repo and open
`preview/shot.html?style=default|roadmap&theme=light|dark&place=london|new-york`. The Google shots are screenshots
of Google's map embed at `z=15`.

## Preview

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/preview/. The page has Light and Dark buttons and a few places to fly to.
MapLibre reports any invalid layer in the status line, so the page also works as a quick check after a build.

## Change the colors

Colors live in `src/palettes.mjs`, one object per theme. Edit a value, then rebuild:

```sh
npm run build
```

`src/build.mjs` assigns each upstream layer to a color by its id. When a layer has a color but no rule, the
build lists it, which is how a new layer in the upstream style gets noticed. `npm run update-upstream`
refetches the Bright style into `upstream/bright.json`. Run it, rebuild, and check the preview.

Building footprints fade in between zoom 15 and 17.5, so mid-zoom city views stay light.

## Limits

- This is an approximation. It uses OpenStreetMap data, so places, labels and POI icons differ from Google's.
- Highway shields keep the upstream's white boxes, which look bright on the dark theme.
- 3D buildings, traffic and satellite are not part of the style.

## License

The scripts and preview are MIT. The style files are derived from OpenFreeMap's Bright style, whose design is
CC BY 4.0. See `NOTICE` for the credits you need to keep.

The four `docs/compare/*-google-*.jpg` images are screenshots of Google Maps, copyright Google, with Google's
attribution left in the frame. They are here for comparison only and are not covered by this repository's license.
