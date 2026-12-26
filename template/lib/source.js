// Print code in the book exactly as it was run: read a file from verify/ and drop the lines marked @hide
// (setup or checking code that runs but is not printed). Usage in content/chN.js:
//   const { src } = require("../lib/source");
//   { t: "code", id: "req", cap: "…", lines: src("ch1/req.py") }
// out(key) returns the lines of a program output that the check script stored with save(key, text).
const fs = require("fs");
const path = require("path");

function src(rel, root = path.join(__dirname, "..", "verify")) {
  const lines = fs.readFileSync(path.join(root, rel), "utf8")
    .split("\n").filter((l) => !l.includes("@hide")).map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines;
}

function out(key) {
  const file = path.join(__dirname, "..", "verify", "out", "results.json");
  const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  if (!(key in data)) throw new Error(`No saved output "${key}" in verify/out/results.json: run the check script that saves it first`);
  return String(data[key]).replace(/\n$/, "").split("\n");
}

module.exports = { src, out };
