// Build the study book as an A4 .docx.
// Usage: NODE_PATH=/path/to/node_modules node build.js [output.docx]
// Default output: out/<front.file>.docx. Run figures/make_figures.js and the verify/ checks first.
const fs = require("fs");
const path = require("path");
const d = require("docx");
const { COLOR } = require("./lib/style");
const { Book } = require("./lib/render");
const { header, footer, pageProps, emptyHF, styles, numbering } = require("./lib/doc_setup");

const front = require("./content/front");
const OUT = process.argv[2] || path.join(__dirname, "out", `${front.file || "Study_Book"}.docx`);
const chapters = fs.readdirSync(path.join(__dirname, "content"))
  .filter((f) => /^ch\d+\.js$/.test(f))
  .sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2)))
  .map((f) => require(`./content/${f}`));
const optional = (name, fallback) => (fs.existsSync(path.join(__dirname, "content", `${name}.js`)) ? require(`./content/${name}`) : fallback);
const TRANS = optional("translations", { language: null, terms: {} }); // second glossary column, e.g. { language: "Türkçe", terms: {...} }
const REFS = optional("refs", []);

const manifestFile = path.join(__dirname, "figures", "manifest.json");
if (!fs.existsSync(manifestFile)) throw new Error("figures/manifest.json is missing: run `node figures/make_figures.js` first");
const book = new Book({
  figDir: path.join(__dirname, "figures", "png"),
  manifest: JSON.parse(fs.readFileSync(manifestFile, "utf8")),
});

// ---------------------------------------------------------------- pass 1: numbering
chapters.forEach((ch) => book.number(ch));

// ---------------------------------------------------------------- pass 2: render
const prefaceKids = book.render(front.preface);
const chapterKids = chapters.map((ch) => book.render(ch));
book.checkAllReferenced();

// ---------------------------------------------------------------- appendices (lettered in order; empty ones are left out)
function appendixBlocks() {
  const blocks = [];
  let letter = 0;
  const heading = (title) => {
    if (letter) blocks.push({ t: "pagebreak" });
    blocks.push({ t: "h1", x: `Appendix ${String.fromCharCode(65 + letter++)} — ${title}` });
  };

  const answers = book.answers.filter((a) => a.qc.length || a.ex.length);
  if (answers.length) {
    heading("Answers");
    blocks.push("Short answers to every quick check and exercise. Try each problem fully before you look. When your answer differs, find the step where you went wrong, not just the final result.");
  }
  for (const a of answers) {
    blocks.push({ t: "h2", x: `Chapter ${a.chapter} — ${a.title}`, plain: true });
    if (a.qc.length) {
      blocks.push({ t: "h3", x: "Quick checks", plain: true });
      for (const q of a.qc) blocks.push({ t: "ans", label: `QC ${q.num}`, x: q.ans });
    }
    if (a.ex.length) {
      blocks.push({ t: "h3", x: "Exercises", plain: true });
      for (const e of a.ex) blocks.push({ t: "ans", label: `Ex ${e.num}`, x: e.ans });
    }
  }

  const seen = new Set();
  const glossary = book.glossary
    .filter((g) => (seen.has(g.term.toLowerCase()) ? false : seen.add(g.term.toLowerCase())))
    .sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  if (glossary.length) {
    heading("Glossary");
    const lang = TRANS.language;
    blocks.push(`Every key term of the book${lang ? ` with its ${lang} equivalent` : ""} and a one-line meaning. The last column gives the chapter where the term is introduced; look there for the full definition and an example.`);
    const rows = glossary.map((g) => {
      if (lang && !TRANS.terms[g.term]) book.warn(`Glossary: no ${lang} entry for "${g.term}" (content/translations.js)`);
      return [{ x: g.term, bold: true }, ...(lang ? [{ x: TRANS.terms[g.term] || "", italic: true }] : []), g.meaning, String(g.ch)];
    });
    blocks.push(lang
      ? { t: "table", nonum: true, cap: null, head: ["Term", lang, "Meaning", "Ch."], widths: [2.2, 2.1, 4.0, 0.6], align: "lllc", rows }
      : { t: "table", nonum: true, cap: null, head: ["Term", "Meaning", "Ch."], widths: [2.6, 5.8, 0.6], align: "llc", rows });
  }

  const symbols = chapters.flatMap((ch) => (ch.symbols || []).map(([s, m, u]) => [{ x: s, bold: true }, m, u, String(ch.n)]));
  if (symbols.length) {
    heading("Symbols");
    blocks.push("Symbols in the order of the chapters. A dash in the unit column means the symbol has no unit.");
    blocks.push({ t: "table", nonum: true, cap: null, head: ["Symbol", "Meaning", "Unit", "Chapter"], widths: [1.3, 4.6, 2.2, 0.9], align: "lllc", rows: symbols });
  }

  if (REFS.length) {
    heading("References");
    blocks.push("The sources behind the book. Chapters cite them by their number.");
    for (const r of REFS) blocks.push({ t: "ans", label: r.key, x: r.x });
  }
  return blocks;
}
const appendixKids = book.render({ n: "A", plain: true, blocks: appendixBlocks() });

// ---------------------------------------------------------------- title page
function titlePage() {
  const t = front.title;
  return [
    new d.Paragraph({ spacing: { before: 3200, after: 120 }, children: [new d.TextRun({ text: t.label.toUpperCase(), bold: true, color: COLOR.accent, size: 24, characterSpacing: 40 })] }),
    new d.Paragraph({ spacing: { after: 160 }, children: [new d.TextRun({ text: t.title, bold: true, color: COLOR.primary, size: 60 })] }),
    new d.Paragraph({
      spacing: { after: 360 }, border: { bottom: { style: d.BorderStyle.SINGLE, size: 12, color: COLOR.primary, space: 12 } },
      children: [new d.TextRun({ text: t.subtitle, color: COLOR.accent, size: 36 })],
    }),
    new d.Paragraph({ spacing: { after: 1800 }, children: [new d.TextRun({ text: t.topics, color: COLOR.grey, size: 24 })] }),
    new d.Paragraph({ spacing: { after: 80 }, children: [new d.TextRun({ text: t.edition, color: COLOR.text, size: 22, bold: true })] }),
    new d.Paragraph({ spacing: { after: 2400 }, children: [new d.TextRun({ text: t.date, color: COLOR.grey, size: 22 })] }),
    new d.Paragraph({ spacing: { after: 0, line: 264, lineRule: d.LineRuleType.AUTO }, children: [new d.TextRun({ text: t.note, color: COLOR.grey, size: 18, italics: true })] }),
  ];
}

const sections = [
  { properties: pageProps(), ...emptyHF, children: titlePage() },
  {
    properties: { type: d.SectionType.NEXT_PAGE, ...pageProps({ start: 1, formatType: d.NumberFormat.LOWER_ROMAN }) },
    headers: { default: header(front.preface.title || "How to use this book") }, footers: { default: footer() },
    children: prefaceKids,
  },
  ...chapters.map((ch, i) => ({
    properties: { type: d.SectionType.NEXT_PAGE, ...pageProps(i === 0 ? { start: 1, formatType: d.NumberFormat.DECIMAL } : { formatType: d.NumberFormat.DECIMAL }) },
    headers: { default: header(`Chapter ${ch.n} · ${ch.short}`) }, footers: { default: footer() },
    children: chapterKids[i],
  })),
  ...(appendixKids.length ? [{
    properties: { type: d.SectionType.NEXT_PAGE, ...pageProps({ formatType: d.NumberFormat.DECIMAL }) },
    headers: { default: header("Appendices") }, footers: { default: footer() },
    children: appendixKids,
  }] : []),
];

const doc = new d.Document({
  creator: "Study book builder",
  title: `${front.title.title}: ${front.title.subtitle}`,
  description: front.title.description || front.title.subtitle,
  features: { updateFields: true },
  styles,
  numbering,
  sections,
});

console.log("Labels:", Object.keys(book.labels).length);
(book.stats || []).forEach((s) => console.log(s));
if (book.warnings.length) { console.log(`\n${book.warnings.length} QA warning(s):`); book.warnings.forEach((w) => console.log("  - " + w)); }
else console.log("No QA warnings.");

d.Packer.toBuffer(doc).then((buf) => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, buf);
  console.log(`\nWrote ${OUT} (${(buf.length / 1024).toFixed(0)} KB)`);
});
