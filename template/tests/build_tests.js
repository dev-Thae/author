// Build the self-tests and mock exams as A4 .docx files (one per spec in tests/content/).
// Usage: node tests/build_tests.js [outdir] [name ...]     (names like t1 m2 p1; default: all; outdir default: out/tests)
// Run the checks in tests/verify first: program outputs and query results come from verify/out/results.json.
const fs = require("fs");
const path = require("path");
const d = require("docx");
const { header, footer, pageProps, styles, numbering } = require("../lib/doc_setup");
const { TestDoc, loadBook } = require("./lib/render_test");

const OUTDIR = process.argv[2] || path.join(__dirname, "..", "out", "tests");
const only = process.argv.slice(3);
fs.mkdirSync(OUTDIR, { recursive: true });

const readJson = (...p) => { const f = path.join(__dirname, ...p); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {}; };
const results = readJson("verify", "out", "results.json");   // written by the check scripts
const manifest = readJson("figures", "manifest.json");       // written by figures/make.js
const names = fs.readdirSync(path.join(__dirname, "content")).filter((f) => /^[tmp]\d+\.js$/.test(f))
  .map((f) => f.slice(0, -3)).filter((n) => !only.length || only.includes(n))
  .sort((a, b) => (a[0] === b[0] ? +a.slice(1) - +b.slice(1) : "tmp".indexOf(a[0]) - "tmp".indexOf(b[0])));

const { book, chapters, selfTests, otherMocks } = loadBook();
let warnings = 0;

(async () => {
  for (const name of names) {
    const spec = require(`./content/${name}.js`);
    const t = new TestDoc(spec, { book, chapters, selfTests, otherMocks, results, manifest });
    const qKids = t.questionKids();
    const aKids = t.answerKids();
    t.qa();
    const doc = new d.Document({
      creator: "Study book builder",
      title: `${spec.label} — ${spec.title}`,
      description: spec.description || (spec.kind === "mock" ? "Full-syllabus mock exam with answer key" : "Chapter self-test with answer key"),
      styles, numbering,
      sections: [
        { properties: pageProps({ start: 1, formatType: d.NumberFormat.DECIMAL }), headers: { default: header(`${spec.label} · ${spec.short}`) }, footers: { default: footer() }, children: qKids },
        { properties: { type: d.SectionType.NEXT_PAGE, ...pageProps() }, headers: { default: header(`${spec.label} · Answer key`) }, footers: { default: footer() }, children: aKids },
      ],
    });
    const buf = await d.Packer.toBuffer(doc);
    const out = path.join(OUTDIR, `${spec.file}.docx`);
    fs.writeFileSync(out, buf);
    const nq = spec.parts.reduce((a, p) => a + p.qs.length, 0);
    console.log(`${name}: ${nq} questions, ${t.total()} points -> ${path.basename(out)} (${(buf.length / 1024).toFixed(0)} KB)`);
    t.warnings.forEach((w) => console.log("  ! " + w));
    warnings += t.warnings.length;
  }
  console.log(warnings ? `\n${warnings} QA warning(s).` : "\nNo QA warnings.");
})();
