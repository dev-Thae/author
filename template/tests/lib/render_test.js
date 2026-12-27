// Renderer for the self-tests and mock exams. Reuses the book's renderer (inline markup, callouts,
// code blocks, cross-references into the book) and the book's Word styles. See docs/tests.md.
//
// A test spec (tests/content/*.js):
//   { kind: "test" | "mock" | "phd", n, file, label, title, short, minutes, intro, allowed, chapters: [1],
//     parts: [{ title, note, qs: [question] }] }
// question: { id, pts, lo: "2/dijk, 2/kru", topic, x, body: [blocks], opts: [..], parts: [[text, pts]],
//             ans: { key, work: [blocks], marks, review } }
// blocks: string | {t:"code", lines | src} | {t:"table", head, rows, widths, align, frac} | {t:"fig", id, file, cap}
//         | {t:"ul", items} | {t:"out", key} (program output) | {t:"result", key} (SQL result)
// Local references: @q:id -> "Q7", @f:id -> "Figure 2". Book references: @sec:2/dijkstra, @ex:2/dijk, @lo:2/dijk ...
const fs = require("fs");
const path = require("path");
const d = require("docx");
const { COLOR, FONT, SIZE } = require("../../lib/style");
const { Book, TW, NONE, THIN } = require("../../lib/render");
const { src } = require("../../lib/source");

const ROOT = path.join(__dirname, "..");

function loadBook() {
  const book = new Book({ figDir: path.join(ROOT, "figures", "png"), manifest: {} });
  const dir = path.join(ROOT, "..", "content");
  const chapters = fs.readdirSync(dir).filter((f) => /^ch\d+\.js$/.test(f))
    .sort((a, b) => parseInt(a.slice(2)) - parseInt(b.slice(2)))
    .map((f) => require(path.join(dir, f)));
  chapters.forEach((ch) => book.number(ch));
  book.cur = "T"; // every book reference in a test must name its chapter
  const specs = fs.readdirSync(path.join(ROOT, "content"));
  const selfTests = specs.some((f) => /^t\d+\.js$/.test(f));
  const otherMocks = specs.filter((f) => /^m\d+\.js$/.test(f)).length > 1;
  return { book, chapters, selfTests, otherMocks };
}

const IND = 680; // hanging indent of question text

class TestDoc {
  constructor(spec, { book, chapters, selfTests, otherMocks, results, manifest }) {
    Object.assign(this, { s: spec, book, chapters, selfTests, otherMocks, results, manifest });
    this.chap = (n) => {
      const ch = chapters.find((c) => String(c.n) === String(n));
      if (!ch) throw new Error(`${spec.file}: no chapter ${n} in the book`);
      return ch;
    };
    this.warnings = [];
    this.number();
  }

  warn(m) { this.warnings.push(`${this.s.file}: ${m}`); }

  // ---------------------------------------------------------- numbering and local references
  number() {
    this.qIds = {}; this.figIds = {}; let q = 0, f = 0;
    const figsIn = (blocks) => (blocks || []).filter((b) => b && b.t === "fig");
    const all = this.s.parts.flatMap((p) => p.qs);
    for (const it of all) { it._num = ++q; if (it.id) this.qIds[it.id] = `Q${q}`; }
    for (const b of figsIn(this.s.before && this.s.before.blocks)) { b._num = ++f; this.figIds[b.id] = `Figure ${f}`; }
    for (const it of all) for (const b of [it.body, ...(it.parts || []).map((p) => p[2])].flatMap(figsIn)) { b._num = ++f; this.figIds[b.id] = `Figure ${f}`; }
    for (const it of all) for (const b of figsIn(it.ans.work)) { b._num = ++f; this.figIds[b.id] = `Figure ${f}`; }
    this.usedFigs = new Set();
  }

  local(t) {
    return String(t)
      .replace(/@q:([A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*)/g, (_, id) => { if (!this.qIds[id]) throw new Error(`${this.s.file}: unknown @q:${id}`); return this.qIds[id]; })
      .replace(/@f:([A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*)/g, (_, id) => { if (!this.figIds[id]) throw new Error(`${this.s.file}: unknown @f:${id}`); this.usedFigs.add(id); return this.figIds[id]; });
  }
  runs(t, base) { return this.book.runs(this.local(t), base); }
  p(t, o = {}) { const { base, ...rest } = o; return new d.Paragraph({ children: this.runs(t, base), ...rest }); }
  loList(ids) { return String(ids).split(",").map((s) => this.book.resolve(`@lo:${s.trim()}`)).join(", "); }
  ref(t) { return this.book.resolve(this.local(t)); }

  // ---------------------------------------------------------- building blocks
  grid(b, indent = IND) {
    const width = Math.round((TW - indent) * (b.frac || 1)); // frac < 1: a narrow table (small matrices)
    const rel = b.widths || b.head.map(() => 1);
    const sum = rel.reduce((a, x) => a + x, 0);
    const cols = rel.map((x) => Math.floor((x / sum) * width));
    cols[cols.length - 1] += width - cols.reduce((a, x) => a + x, 0);
    const align = (i) => ({ l: d.AlignmentType.LEFT, c: d.AlignmentType.CENTER, r: d.AlignmentType.RIGHT })[(b.align || "")[i] || "l"];
    const size = b.size || 20;
    const cell = (content, i, header, bold) => {
      const spec = typeof content === "object" && content !== null ? content : { x: String(content) };
      return new d.TableCell({
        width: { size: cols[i], type: d.WidthType.DXA },
        shading: header ? { fill: COLOR.primary, type: d.ShadingType.CLEAR, color: "auto" } : (spec.fill ? { fill: spec.fill, type: d.ShadingType.CLEAR, color: "auto" } : undefined),
        borders: header ? { top: NONE, bottom: NONE, left: NONE, right: NONE } : { top: NONE, left: NONE, right: NONE, bottom: THIN() },
        margins: { top: b.pad ?? 50, bottom: b.pad ?? 50, left: 90, right: 90 },
        verticalAlign: d.VerticalAlign.CENTER,
        children: [new d.Paragraph({
          alignment: align(i), spacing: { after: 0, line: 252, lineRule: d.LineRuleType.AUTO },
          children: this.runs(spec.x, { size, bold: header || spec.bold || bold, color: header ? COLOR.white : spec.color, font: spec.code || b.code ? FONT.code : undefined }),
        })],
      });
    };
    const out = [];
    if (b.cap) out.push(new d.Paragraph({ style: "Caption", keepNext: true, indent: { left: indent }, spacing: { before: 80, after: 60 }, children: this.runs(b.cap, { italics: true }) }));
    out.push(new d.Table({
      width: { size: width, type: d.WidthType.DXA }, columnWidths: cols,
      ...(indent ? { indent: { size: indent, type: d.WidthType.DXA } } : {}),
      borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
      rows: [
        new d.TableRow({ tableHeader: true, cantSplit: true, children: b.head.map((h, i) => cell(h, i, true)) }),
        ...b.rows.map((r, k) => new d.TableRow({ cantSplit: true, children: r.map((x, i) => cell(x, i, false, b.boldLast && k === b.rows.length - 1)) })),
      ],
    }));
    out.push(this.book.spacer(b.after ?? 140));
    return out;
  }

  figure(b) {
    const dim = this.manifest[b.file];
    if (!dim) throw new Error(`${this.s.file}: figure ${b.file} missing from manifest`);
    if (!this.usedFigs.has(b.id)) this.warn(`Figure ${b._num} (${b.id}) appears before it is referenced`);
    const scale = b.scale || 1;
    return [
      new d.Paragraph({
        alignment: d.AlignmentType.CENTER, keepNext: true, spacing: { before: 100, after: 40 },
        children: [new d.ImageRun({
          type: "png", data: fs.readFileSync(path.join(ROOT, "figures", "png", `${b.file}.png`)),
          transformation: { width: Math.round(dim.w * scale), height: Math.round(dim.h * scale) },
          altText: { title: `Figure ${b._num}`, description: this.book.plain(this.local(b.cap)), name: b.file },
        })],
      }),
      new d.Paragraph({ style: "Caption", children: [new d.TextRun({ text: `Figure ${b._num}  `, bold: true, italics: true }), ...this.runs(b.cap, { italics: true })] }),
    ];
  }

  code(lines) { return [this.book.codeBlock(lines, { width: TW - IND, size: 18, indent: IND }), this.book.spacer(100)]; }

  blocks(list, { indent = IND, size } = {}) {
    const out = [];
    for (const b of list || []) {
      if (typeof b === "string") { out.push(this.p(b, { indent: { left: indent }, spacing: { after: 80 }, base: size ? { size } : undefined })); continue; }
      switch (b.t) {
        case "code": out.push(...this.code(b.src ? src(b.src, path.join(ROOT, "code")) : b.lines)); break;
        case "table": out.push(...this.grid(b, indent)); break;
        case "fig": out.push(...this.figure(b)); break;
        case "ul": out.push(...b.items.map((it) => new d.Paragraph({ numbering: { reference: "bullets", level: 0 }, indent: { left: indent + 360, hanging: 260 }, spacing: { after: 50 }, children: this.runs(it) }))); break;
        case "out": {
          const v = this.results[b.key];
          if (v === undefined) throw new Error(`${this.s.file}: no saved output for ${b.key} (run the checks first)`);
          const lines = String(v).replace(/\n$/, "").split("\n");
          out.push(...this.code(lines));
          break;
        }
        case "result": {
          const r = this.results[b.key];
          if (!r) throw new Error(`${this.s.file}: no saved result for ${b.key} (run the checks first)`);
          const fmt = (x) => (x === null ? "NULL" : typeof x === "number" && !Number.isInteger(x) ? String(Math.round(x * 100) / 100) : String(x));
          out.push(...this.grid({ head: r.cols, rows: r.rows.map((row) => row.map(fmt)), align: r.cols.map((c, i) => (typeof r.rows[0]?.[i] === "number" ? "r" : "l")).join(""), widths: b.widths, code: true, size: 18, cap: b.cap }, indent));
          break;
        }
        default: throw new Error(`${this.s.file}: unknown block ${b.t}`);
      }
    }
    return out;
  }

  tag(text) { return this.book.tagRun(text); }

  // ---------------------------------------------------------- questions
  question(q) {
    const out = [];
    const more = (q.body && q.body.length) || q.opts || q.parts;
    out.push(new d.Paragraph({
      indent: { left: IND, hanging: IND }, spacing: { before: 160, after: more ? 80 : 120 }, keepNext: !!more,
      children: [new d.TextRun({ text: `Q${q._num}\t`, bold: true, color: COLOR.primary }), ...this.runs(q.x), this.tag(`${q.pts} pts · ${this.loList(q.lo)}`)],
    }));
    out.push(...this.blocks(q.body));
    if (q.opts) {
      const L = "ABCDE";
      const short = q.opts.every((o) => o.replace(/[`$*]/g, "").length <= 18) && q.opts.length <= 4;
      if (short) {
        const step = Math.floor((TW - IND) / q.opts.length);
        const kids = [];
        q.opts.forEach((o, i) => { kids.push(new d.TextRun({ text: `${i ? "\t" : ""}(${L[i]})  `, bold: true, color: COLOR.primary }), ...this.runs(o)); });
        out.push(new d.Paragraph({ indent: { left: IND }, tabStops: q.opts.slice(1).map((_, i) => ({ type: d.TabStopType.LEFT, position: IND + step * (i + 1) })), spacing: { after: 120 }, children: kids }));
      } else {
        q.opts.forEach((o, i) => out.push(new d.Paragraph({
          indent: { left: IND + 440, hanging: 440 }, spacing: { after: i === q.opts.length - 1 ? 120 : 40 }, keepNext: i < q.opts.length - 1,
          children: [new d.TextRun({ text: `(${L[i]})\t`, bold: true, color: COLOR.primary }), ...this.runs(o)],
        })));
      }
    }
    (q.parts || []).forEach(([x, pts, extra], i) => {
      const last = i === q.parts.length - 1;
      out.push(new d.Paragraph({
        indent: { left: IND + 400, hanging: 400 }, spacing: { after: last && !extra ? 120 : 50 }, keepNext: !last,
        children: [new d.TextRun({ text: `(${String.fromCharCode(97 + i)})\t` }), ...this.runs(x), this.tag(`[${pts}]`)],
      }));
      if (extra) out.push(...this.blocks(extra, { indent: IND + 400 }));
    });
    return out;
  }

  // ---------------------------------------------------------- answers
  answer(q) {
    const a = q.ans;
    const out = [new d.Paragraph({
      indent: { left: IND, hanging: IND }, spacing: { before: 200, after: 80 }, keepNext: true,
      children: [new d.TextRun({ text: `Q${q._num}\t`, bold: true, color: COLOR.primary }), ...this.runs(a.key, { bold: true }), this.tag(`${q.pts} pts`)],
    })];
    out.push(...this.blocks(a.work));
    const grey = { color: COLOR.grey, size: 19 };
    if (a.marks) out.push(this.p(`**Marking:** ${a.marks}`, { indent: { left: IND }, spacing: { before: 40, after: 30 }, base: grey }));
    out.push(this.p(`**Review:** ${this.loList(q.lo)} → ${this.ref(a.review)}`, { indent: { left: IND }, spacing: { after: 100 }, base: grey }));
    return out;
  }

  // ---------------------------------------------------------- front matter
  front() {
    const s = this.s, out = [];
    out.push(new d.Paragraph({ style: "ChapterLabel", children: [new d.TextRun(s.label)] }));
    out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, children: [new d.TextRun(s.title)] }));
    out.push(new d.Paragraph({ style: "Lead", children: this.runs(s.intro) }));
    const nq = s.parts.reduce((a, p) => a + p.qs.length, 0);
    out.push(...this.grid({
      head: ["Time", "Total", "Questions", "You may use"], widths: [1.3, 1.3, 2.6, 3.6], align: "llll",
      rows: [[`${s.minutes} minutes`, `${this.total()} points`, `${nq} in ${s.parts.length} parts`, s.allowed || "pen, paper and a basic calculator"]],
    }, 0));
    if (s.kind === "test") {
      const chs = s.chapters.map(this.chap);
      const kids = [this.book.p(`This test checks the learning outcomes of Chapter${chs.length > 1 ? "s" : ""} ${chs.map((ch) => ch.n).join(", ")}:`, { spacing: { after: 80 } })];
      for (const it of chs.flatMap((ch) => ch._los)) kids.push(new d.Paragraph({
        indent: { left: 900, hanging: 900 }, spacing: { after: 50 },
        children: [new d.TextRun({ text: `LO ${it._num}\t`, bold: true, color: COLOR.primary }), ...this.book.runs(it.x.charAt(0).toUpperCase() + it.x.slice(1) + ".")],
      }));
      out.push(...this.book.callout("outcomes", { label: "Outcomes", title: "What this test checks", children: kids }));
    } else {
      out.push(this.p(`The questions cover ${this.byChapter().length} chapters of the study book:`, { spacing: { after: 60 } }));
      out.push(...this.grid({ head: ["Chapter", "Topic", "Questions", "Points"], widths: [0.9, 4.4, 2.2, 0.9], align: "clcr", rows: this.byChapter().map((r) => [String(r.n), r.title, r.qs.join(", "), String(r.max)]) }, 0));
    }
    out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: [new d.TextRun("Instructions")] }));
    out.push(...this.book.bullets(s.instructions || [
      `Work in one sitting, without the book or notes, and stop after ${s.minutes} minutes.`,
      "Show your working. Most points are for the method, so a correct method with a slip still earns marks.",
      "In multiple-choice questions exactly one option is correct; write its letter.",
      "Afterwards, mark your answers with the answer key at the end and fill in the score sheet. It tells you which sections to revise.",
    ]));
    return out;
  }

  // ---------------------------------------------------------- score sheet
  total() { return this.s.parts.reduce((a, p) => a + p.qs.reduce((b, q) => b + q.pts, 0), 0); }

  byChapter() {
    const m = {};
    for (const p of this.s.parts) for (const q of p.qs) {
      const n = +String(q.lo).split(",")[0].trim().split("/")[0];
      m[n] = m[n] || { n, title: this.chap(n).title, qs: [], max: 0 };
      m[n].qs.push(`Q${q._num}`); m[n].max += q.pts;
    }
    return Object.values(m).sort((a, b) => a.n - b.n);
  }

  byOutcome() {
    const m = {};
    for (const p of this.s.parts) for (const q of p.qs) {
      const first = String(q.lo).split(",")[0].trim();
      const lab = this.book.resolve(`@lo:${first}`);
      m[lab] = m[lab] || { lab, qs: [], max: 0 };
      m[lab].qs.push(`Q${q._num}`); m[lab].max += q.pts;
    }
    return Object.values(m).sort((a, b) => a.lab.localeCompare(b.lab, "en", { numeric: true }));
  }

  scoreSheet() {
    const out = [new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, pageBreakBefore: true, children: [new d.TextRun("Score sheet")] })];
    out.push(this.p("Write the points you earned in the last column, then add them up per question and per area.", { spacing: { after: 80 } }));
    const rows = this.s.parts.flatMap((p) => p.qs.map((q) => [`Q${q._num}`, q.topic, this.loList(q.lo), String(q.pts), ""]));
    rows.push([{ x: "Total", bold: true }, "", "", { x: String(this.total()), bold: true }, ""]);
    const dense = this.s.kind !== "test" ? { size: 18, pad: 30 } : {}; // 17 rows must leave room for the chapter table
    out.push(...this.grid({ head: ["Question", "Topic", "Outcome", "Max", "Your points"], widths: [0.9, 4.0, 1.5, 0.7, 1.3], align: "lllrr", rows, ...dense }, 0));
    if (this.s.kind === "test") {
      out.push(this.p("**By outcome.** A low share in one row points to the sections listed in the answer key for those questions.", { spacing: { after: 60 } }));
      out.push(...this.grid({ head: ["Outcome", "Questions", "Max", "Your points", "Share"], widths: [1.3, 3.2, 0.9, 1.4, 1.2], align: "llrrr", rows: this.byOutcome().map((r) => [r.lab, r.qs.join(", "), String(r.max), "", "%"]) }, 0));
    } else {
      out.push(this.p("**By chapter.** Revise first the chapters where your share is lowest.", { spacing: { after: 60 } }));
      out.push(...this.grid({ head: ["Chapter", "Questions", "Max", "Your points", "Share"], widths: [3.4, 2.0, 0.8, 1.3, 0.9], align: "llrrr", rows: this.byChapter().map((r) => [`${r.n} ${this.chap(r.n).short}`, r.qs.join(", "), String(r.max), "", "%"]), ...dense }, 0));
    }
    out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_3, children: [new d.TextRun("What your score means")] }));
    out.push(...this.book.bullets(this.s.bands || (this.s.kind === "test" ? [
      "**85–100 points:** you have mastered the chapter. Move on, and redo this test in two weeks to keep it fresh.",
      "**60–84 points:** the basics are in place. Rework the questions you lost points on, then the ●● exercises of the chapter.",
      "**Below 60 points:** reread the sections named in the answer key, redo their worked examples without looking, then take the test again.",
    ] : [
      `**75–100 points:** you are well prepared. Keep practising under time pressure${this.otherMocks ? " with the other mock exams" : ""}.`,
      `**50–74 points:** solid in parts. For every chapter below 60 %, redo ${this.selfTests ? "its chapter self-test and " : ""}the ●● exercises.`,
      `**Below 50 points:** ${this.selfTests ? "work through the chapter self-tests first and" : "reread the sections named in the answer key, redo their worked examples, then"} take this mock exam again later.`,
    ])));
    return out;
  }

  // ---------------------------------------------------------- assemble
  questionKids() {
    const out = this.front();
    if (this.s.before) {
      out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: [new d.TextRun(this.s.before.title)] }));
      out.push(...this.blocks(this.s.before.blocks, { indent: 0 }));
    }
    for (const part of this.s.parts) {
      out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: [new d.TextRun(part.title)] }));
      const pts = part.qs.reduce((a, q) => a + q.pts, 0);
      out.push(this.p(part.note || `${part.qs.length} questions · ${pts} points`, { base: { color: COLOR.grey, size: 20 }, spacing: { after: 60 }, keepNext: true }));
      for (const q of part.qs) out.push(...this.question(q));
    }
    out.push(this.p("End of the questions. Mark your work with the answer key on the next page.", { alignment: d.AlignmentType.CENTER, spacing: { before: 360 }, base: { color: COLOR.grey, italics: true, size: 20 } }));
    return out;
  }

  answerKids() {
    const out = [new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, children: [new d.TextRun("Answer key")] })];
    out.push(this.p(this.s.keyIntro || "Mark your work question by question. Give the points listed under **Marking**: a correct method with an arithmetic slip loses only the points for that step. **Review** names the outcome and the place in the study book to revisit if you lost points.", { spacing: { after: 120 } }));
    for (const part of this.s.parts) {
      out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: [new d.TextRun(part.title)] }));
      for (const q of part.qs) out.push(...this.answer(q));
    }
    out.push(...this.scoreSheet());
    return out;
  }

  qa() {
    const tot = this.total();
    const want = this.s.points || 100;
    if (tot !== want) this.warn(`total is ${tot} points, not ${want}`);
    for (const part of this.s.parts) for (const q of part.qs) {
      if (q.parts) {
        const sum = q.parts.reduce((a, p) => a + p[1], 0);
        if (sum !== q.pts) this.warn(`Q${q._num}: parts add up to ${sum}, question is worth ${q.pts}`);
      }
      if (q.opts && !/^\*\*\([A-E]\)/.test(q.ans.key)) this.warn(`Q${q._num}: multiple-choice key should start with **(X)**`);
      if (!q.topic) this.warn(`Q${q._num}: no topic for the score sheet`);
    }
    if (this.s.kind === "test") {
      const used = new Set(this.s.parts.flatMap((p) => p.qs.flatMap((q) => String(q.lo).split(",").map((x) => x.trim()))));
      for (const ch of this.s.chapters.map(this.chap)) for (const it of ch._los) if (!used.has(`${ch.n}/${it.id}`)) this.warn(`LO ${it._num} is not tested`);
    }
    for (const id of Object.keys(this.figIds)) if (!this.usedFigs.has(id)) this.warn(`${this.figIds[id]} (${id}) is never referenced`);
  }
}

module.exports = { TestDoc, loadBook };
