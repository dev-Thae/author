// Generates every drawn figure as SVG (editable source) and PNG (2x, for Word), then adds raster figures
// made by other tools (plots from a script, screenshots): put their PNGs in png/ and list them in
// external.json as { "name": { "w": px, "h": px } } at their size in the book (1 px = 1/96 in, max 566).
// Each figures/chN.js exports { name: () => svgString }; the name is the `file` of a { t: "fig" } block.
// Usage: node figures/make_figures.js        (needs rsvg-convert)
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { FIG_MAX_PX } = require("../lib/style");

const modules = fs.readdirSync(__dirname).filter((f) => /^ch\d+\.js$/.test(f)).sort().map((f) => require(`./${f}`));
const svgDir = path.join(__dirname, "svg");
const pngDir = path.join(__dirname, "png");
fs.mkdirSync(svgDir, { recursive: true });
fs.mkdirSync(pngDir, { recursive: true });
const manifest = {};

for (const mod of modules) {
  for (const [name, fn] of Object.entries(mod)) {
    if (typeof fn !== "function") continue; // e.g. shared `helpers` objects
    const svg = fn();
    const m = svg.match(/<svg[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/);
    const w = +m[1], h = +m[2];
    if (w > FIG_MAX_PX) throw new Error(`${name}: width ${w}px exceeds 15 cm`);
    const svgPath = path.join(svgDir, `${name}.svg`);
    fs.writeFileSync(svgPath, svg);
    // write via Node: rsvg-convert -o does not overwrite files on some shared folders
    fs.writeFileSync(path.join(pngDir, `${name}.png`), execFileSync("rsvg-convert", ["-z", "2", svgPath]));
    manifest[name] = { w, h };
    console.log(`${name}: ${w}x${h}px`);
  }
}

const externalFile = path.join(__dirname, "external.json");
if (fs.existsSync(externalFile)) {
  for (const [name, dim] of Object.entries(JSON.parse(fs.readFileSync(externalFile, "utf8")))) {
    if (!fs.existsSync(path.join(pngDir, `${name}.png`))) throw new Error(`${name}.png missing: make it first (see external.json)`);
    manifest[name] = dim;
    console.log(`${name}: ${dim.w}x${dim.h}px (from a real run)`);
  }
}
fs.writeFileSync(path.join(__dirname, "manifest.json"), JSON.stringify(manifest, null, 2));
