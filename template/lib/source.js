// Print code in the book exactly as it was run: read a file from verify/ and drop the lines marked @hide
// (setup or checking code that runs but is not printed). Usage in content/chN.js:
//   const { src } = require("../lib/source");
//   { t: "code", id: "req", cap: "…", lines: src("ch1/req.py") }
const fs = require("fs");
const path = require("path");

function src(rel, root = path.join(__dirname, "..", "verify")) {
  const lines = fs.readFileSync(path.join(root, rel), "utf8")
    .split("\n").filter((l) => !l.includes("@hide")).map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines;
}

module.exports = { src };
