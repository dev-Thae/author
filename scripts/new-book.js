// Start a new book: copy template/ to private/<slug>/ without the sample chapter, its references, the
// sample test and generated files, and add an empty sources/ folder. Nothing is deleted; an existing book is never overwritten.
// Usage: node scripts/new-book.js <slug>        (slug: lower-case letters, digits and dashes)
const fs = require("fs");
const path = require("path");

const slug = process.argv[2];
if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error("Usage: node scripts/new-book.js <slug>   (e.g. linear-algebra-notes)");
  process.exit(1);
}
const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "template");
const DEST = path.join(ROOT, "private", slug);
if (fs.existsSync(DEST)) {
  console.error(`${path.relative(ROOT, DEST)} already exists: choose another slug or work in the existing book.`);
  process.exit(1);
}

// paths relative to template/, with forward slashes
const SKIP = new Set([
  // sample content (keep reading it in template/ as the reference)
  "content/ch1.js", "content/refs.js", "figures/ch1.js", "verify/ch1_check.py", "verify/ch1",
  "tests/content/t1.js", "tests/code/t1", "tests/verify/t1_check.py",
  // generated
  "out", "figures/svg", "figures/png", "figures/manifest.json", "verify/out",
  "tests/figures/svg", "tests/figures/png", "tests/figures/manifest.json", "tests/verify/out",
]);
const skip = (rel) => SKIP.has(rel) || rel.split("/").includes("__pycache__");

fs.cpSync(SRC, DEST, {
  recursive: true,
  filter: (src) => !skip(path.relative(SRC, src).split(path.sep).join("/")),
});
fs.mkdirSync(path.join(DEST, "sources"), { recursive: true });
fs.mkdirSync(path.join(DEST, "tests", "code"), { recursive: true });

const rel = path.relative(ROOT, DEST);
console.log(`Created ${rel}/ (gitignored). Next:
  1. Put the user's sources (or notes on them) in ${rel}/sources/.
  2. Write ${rel}/outline.md and agree it with the user.
  3. Fill in ${rel}/content/front.js, then write chapter 1: content/ch1.js, figures/ch1.js, verify/ch1_check.py.
  4. cd ${rel} && node figures/make_figures.js && python3 verify/ch1_check.py && node build.js`);
