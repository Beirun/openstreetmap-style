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

With [mapcn-dioxus](https://github.com/Beirun/mapcn-dioxus), pass both URLs and the map switches with the page theme:

```rust
Map {
    light_style: "https://raw.githubusercontent.com/Beirun/openstreetmap-style/main/styles/roadmap-light.json",
    dark_style: "https://raw.githubusercontent.com/Beirun/openstreetmap-style/main/styles/roadmap-dark.json",
}
```

The tiles, fonts and icons come from OpenFreeMap's servers, so the style works as long as those are reachable.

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
