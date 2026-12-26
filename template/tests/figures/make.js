// Render every test figure: f_*.js modules export {name: () => svg}. SVG sources in svg/, 2x PNGs in png/.
// A test figure can reuse the book's helpers: require("../../figures/ch2").helpers (export them there).
// Usage: node tests/figures/make.js [name ...]
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { FIG_MAX_PX } = require("../../lib/style");

const only = process.argv.slice(2);
const svgDir = path.join(__dirname, "svg"), pngDir = path.join(__dirname, "png");
const mfPath = path.join(__dirname, "manifest.json");
fs.mkdirSync(svgDir, { recursive: true });
fs.mkdirSync(pngDir, { recursive: true });
const manifest = fs.existsSync(mfPath) ? JSON.parse(fs.readFileSync(mfPath, "utf8")) : {};
for (const f of fs.readdirSync(__dirname).filter((f) => /^f_\w+\.js$/.test(f)).sort()) {
  for (const [name, fn] of Object.entries(require(`./${f}`))) {
    if (typeof fn !== "function" || (only.length && !only.includes(name))) continue;
    const svg = fn();
    const m = svg.match(/<svg[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/);
    const w = +m[1], h = +m[2];
    if (w > FIG_MAX_PX) throw new Error(`${name}: width ${w}px exceeds 15 cm`);
    const svgPath = path.join(svgDir, `${name}.svg`);
    fs.writeFileSync(svgPath, svg);
    fs.writeFileSync(path.join(pngDir, `${name}.png`), execFileSync("rsvg-convert", ["-z", "2", svgPath]));
    manifest[name] = { w, h };
    console.log(`${name}: ${w}x${h}px`);
  }
}
fs.writeFileSync(mfPath, JSON.stringify(manifest, null, 2));
