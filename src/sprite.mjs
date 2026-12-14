// Redraws the upstream POI icons as Google-style badges: a filled colored circle with a white glyph.
// Every other icon (road shields, arrows) is copied as it is, so the sprite JSON does not change.
//
// Needs ImageMagick (`magick`) on the PATH.

import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NO_ICON, ROUNDEL_ICONS, SQUARE_ICONS, badgeGroup } from "./poi.mjs";

const magick = (...args) => execFileSync("magick", args, { stdio: ["ignore", "pipe", "pipe"] });

/** Builds sprites/roadmap-<theme>{,@2x}.{png,json} for every theme in `themes`. */
export async function buildSprites(root, themes) {
  try {
    magick("-version");
  } catch {
    throw new Error("sprite build needs ImageMagick: install it so `magick` is on the PATH");
  }
  const work = await mkdtemp(join(tmpdir(), "roadmap-sprite-"));
  await mkdir(join(root, "sprites"), { recursive: true });
  try {
    for (const ratio of ["", "@2x"]) {
      const json = JSON.parse(await readFile(join(root, "upstream", "sprite", `ofm${ratio}.json`), "utf8"));
      const sheet = join(root, "upstream", "sprite", `ofm${ratio}.png`);

      // A white glyph on a transparent cell for each icon we redraw. Shared by all themes.
      const glyphs = new Map();
      for (const [name, c] of Object.entries(json)) {
        if (name.endsWith("_11") || !badgeGroup(name) || ROUNDEL_ICONS.has(name)) continue;
        const cell = join(work, `${name}${ratio}-cell.png`);
        const out = join(work, `${name}${ratio}-glyph.png`);
        magick(sheet, "-crop", `${c.width}x${c.height}+${c.x}+${c.y}`, "+repage", cell);
        if (SQUARE_ICONS.has(name)) {
          // White on blue: keep the light pixels inside the square, then shrink to leave a margin.
          const light = join(work, `${name}${ratio}-light.png`);
          const alpha = join(work, `${name}${ratio}-alpha.png`);
          const both = join(work, `${name}${ratio}-both.png`);
          magick(cell, "-alpha", "off", "-separate", "-evaluate-sequence", "min", "-level", "55%,85%", light);
          magick(cell, "-alpha", "extract", alpha);
          magick(light, alpha, "-compose", "multiply", "-composite", both);
          magick(
            both, "-resize", "72%", "-background", "black", "-gravity", "center",
            "-extent", `${c.width}x${c.height}`, join(work, `${name}${ratio}-mask.png`),
          );
        } else {
          // A dark glyph inside a pale grey ring: the ring is lighter than the glyph, so a level
          // that maps ring-grey to 0 keeps only the glyph.
          magick(
            cell, "-background", "white", "-alpha", "remove", "-alpha", "off", "-separate",
            "-evaluate-sequence", "min", "-negate", "-level", "22%,62%",
            join(work, `${name}${ratio}-mask.png`),
          );
        }
        magick(
          "-size", `${c.width}x${c.height}`, "xc:white", join(work, `${name}${ratio}-mask.png`),
          "-alpha", "off", "-compose", "copy_opacity", "-composite", out,
        );
        glyphs.set(name, out);
      }

      for (const { name: theme, palette } of themes) {
        const target = join(root, "sprites", `roadmap-${theme}${ratio}.png`);
        await copyFile(sheet, target);
        for (const [name, glyph] of glyphs) {
          const c = json[name];
          if (NO_ICON.has(name)) {
            // Clear the cell so only the label draws.
            magick(
              target, "(", "-size", `${c.width}x${c.height}`, "xc:none", ")", "-geometry", `+${c.x}+${c.y}`,
              "-compose", "Copy", "-composite", target,
            );
            continue;
          }
          const color = palette.badge[badgeGroup(name)];
          const cx = (c.width - 1) / 2, cy = (c.height - 1) / 2, r = c.width / 2 - 0.75;
          magick(
            target, "(", "-size", `${c.width}x${c.height}`, "xc:none", "-fill", color,
            "-draw", `circle ${cx},${cy} ${cx},${cy - r}`, glyph, "-composite", ")",
            "-geometry", `+${c.x}+${c.y}`, "-compose", "Copy", "-composite", target,
          );
        }
        // Stations: a white disc with a red ring and a blue bar, like the Underground roundel.
        for (const name of ROUNDEL_ICONS) {
          const c = json[name];
          if (!c) continue;
          const cx = (c.width - 1) / 2, cy = (c.height - 1) / 2, r = c.width / 2 - 1.2;
          const ring = r * 0.34, half = Math.min(r * 1.1, c.width / 2 - 0.4), bar = r * 0.3;
          magick(
            target, "(", "-size", `${c.width}x${c.height}`, "xc:none",
            "-fill", "white", "-stroke", "#e1251b", "-strokewidth", String(ring),
            "-draw", `circle ${cx},${cy} ${cx},${cy - (r - ring / 2)}`,
            "-stroke", "none", "-fill", "#1c3f94",
            "-draw", `rectangle ${cx - half},${cy - bar} ${cx + half},${cy + bar}`, ")",
            "-geometry", `+${c.x}+${c.y}`, "-compose", "Copy", "-composite", target,
          );
        }
        await copyFile(join(root, "upstream", "sprite", `ofm${ratio}.json`), join(root, "sprites", `roadmap-${theme}${ratio}.json`));
      }
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
