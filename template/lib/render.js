// Block renderer for the study book. Content is written as plain block objects (see content/*.js and
// docs/markup.md). Two passes:
//   1. number()  — assigns section/figure/table/equation/example/... numbers and labels
//   2. render()  — turns blocks into docx paragraphs/tables, resolving @refs
// It also collects QA warnings (unreferenced figures, LO alignment, adjacent callouts).

const fs = require("fs");
const SPACERS = new WeakSet();  // empty spacing paragraphs, dropped before a page break
const path = require("path");
const d = require("docx");
const { PAGE, COLOR, FONT, SIZE, CALLOUTS, LEVEL_DOTS } = require("./style");

const TW = PAGE.textWidth;
const NONE = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
const THIN = (color = COLOR.lightGrey, size = 4) => ({ style: d.BorderStyle.SINGLE, size, color });
const CALLOUT_TYPES = new Set(["box", "ex", "qc", "lo", "selfcheck", "key"]);

// ---------------------------------------------------------------- inline markup
// `code`  $math$  **bold**  *italic*  ^{sup}  _{sub}      escapes: \*  \$  \_
// ^{...} and _{...} cannot be nested: _{n_{0}} stops the build
const TOKEN = /(`[^`]+`)|(\$[^$]+\$)|(\*\*.+?\*\*)|(\*[^*\s][^*]*?\*)|(\^\{(?:[^{}]|\{[^{}]*\})*\})|(_\{(?:[^{}]|\{[^{}]*\})*\})/g;
const ESC = [["\\*", "\u0001", "*"], ["\\$", "\u0002", "$"], ["\\_", "\u0003", "_"]];

function escapeIn(s) { for (const [a, b] of ESC) s = s.split(a).join(b); return s; }
function escapeOut(s) { for (const [, b, c] of ESC) s = s.split(b).join(c); return s; }

function runOf(text, p) {
  return new d.TextRun({
    text: escapeOut(text),
    bold: p.bold, italics: p.italics, font: p.font, size: p.size, color: p.color,
    superScript: p.superScript, subScript: p.subScript,
  });
}

function parseRuns(text, base = {}) {
  const out = [];
  const re = new RegExp(TOKEN.source, "g");
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(runOf(text.slice(last, m.index), base));
    const t = m[0];
    if (m[1]) out.push(runOf(t.slice(1, -1), { ...base, font: FONT.code, size: base.inherit ? undefined : (base.size || SIZE.body) - 2 }));  // inherit: keep the size of the paragraph style (headings)
    else if (m[2]) out.push(...parseRuns(t.slice(1, -1), { ...base, font: FONT.math }));
    else if (m[3]) out.push(...parseRuns(t.slice(2, -2), { ...base, bold: true }));
    else if (m[4]) out.push(...parseRuns(t.slice(1, -1), { ...base, italics: true }));
    else if (m[5] || m[6]) {
      if (base.superScript || base.subScript) throw new Error(`Nested super/subscript not supported: ${t}`);
      out.push(...parseRuns(t.slice(2, -1), { ...base, superScript: !!m[5], subScript: !!m[6] }));
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(runOf(text.slice(last), base));
  return out;
}

// the text without markup, for alt texts
function plainText(text) {
  return text.replace(TOKEN, (t, code, math, bold, italic) => {
    if (code) return t.slice(1, -1);
    if (math || italic) return plainText(t.slice(1, -1));
    return plainText(bold ? t.slice(2, -2) : t.slice(2, -1));
  });
}

// inner blocks may be given as a list or as one string
const asList = (blocks) => (typeof blocks === "string" ? [blocks] : blocks || []);

// ---------------------------------------------------------------- the book
class Book {
  constructor({ figDir, manifest }) {
    this.figDir = figDir;
    this.manifest = manifest;          // { name: {w, h} } in px
    this.labels = {};                  // "fig:growth" -> "Figure 1.1"
    this.referenced = new Set();
    this.warnings = [];
    this.answers = [];                 // [{chapter, title, qc:[], ex:[]}]
    this.glossary = [];                // [{term, meaning, ch}]
    this.listInstance = 0;
  }

  warn(msg) { this.warnings.push(msg); }

  // ---------------------------------------------------------- pass 1: numbering
  number(ch) {
    const n = ch.n;
    const c = { sec: 0, sub: 0, fig: 0, tab: 0, eq: 0, ex: 0, lst: 0, lo: 0, qc: 0, xr: 0 };
    const label = (kind, id, text) => {
      if (!id) return;
      const key = `${n}|${kind}:${id}`;
      if (this.labels[key]) throw new Error(`Duplicate label ${key}`);
      this.labels[key] = text;
    };
    const walk = (blocks) => {
      for (const b of asList(blocks)) {
        if (typeof b === "string") continue;
        switch (b.t) {
          case "chapter": walk(b.think.body); break;
          case "h2": if (!b.plain) { c.sec++; c.sub = 0; b._num = `${n}.${c.sec}`; label("sec", b.id, `§${b._num}`); } break;
          case "h3": if (!b.plain) { c.sub++; b._num = `${n}.${c.sec}.${c.sub}`; label("sec", b.id, `§${b._num}`); } break;
          case "fig": c.fig++; b._num = `${n}.${c.fig}`; label("fig", b.id, `Figure ${b._num}`); break;
          case "table": if (!b.nonum) { c.tab++; b._num = `${n}.${c.tab}`; label("tab", b.id, `Table ${b._num}`); } break;
          case "eq": c.eq++; b._num = `${n}.${c.eq}`; label("eq", b.id, `(${b._num})`); break;
          case "code": if (b.cap) { c.lst++; b._num = `${n}.${c.lst}`; label("lst", b.id, `Listing ${b._num}`); } break;
          case "ex": c.ex++; b._num = `${n}.${c.ex}`; label("ex", b.id, `Example ${b._num}`); walk(b.sol); break;
          case "qc": c.qc++; b._num = `${n}.${c.qc}`; label("qc", b.id, `Quick check ${b._num}`); walk(b.body); break;
          case "lo": for (const it of b.items) { c.lo++; it._num = `${n}.${c.lo}`; label("lo", it.id, `LO ${it._num}`); } ch._los = b.items; break;
          case "exercises": for (const it of b.items) { c.xr++; it._num = `${n}.${c.xr}`; label("xr", it.id || `c${n}x${c.xr}`, `Exercise ${it._num}`); } break;
          case "box": walk(b.body); break;
        }
      }
    };
    walk(ch.blocks);
  }

  // ---------------------------------------------------------- refs
  // @kind:id refers to the current chapter; @kind:N/id to chapter N
  key(kind, id, chap = this.cur) { return `${chap}|${kind}:${id}`; }

  resolve(text) {
    return text.replace(/@(fig|tab|eq|ex|sec|lst|lo|xr|qc):(?:(\w+)\/)?([A-Za-z0-9_-]+)/g, (_, k, chap, id) => {
      const key = this.key(k, id, chap || this.cur);
      if (!this.labels[key]) throw new Error(`Unknown reference @${k}:${chap ? chap + "/" : ""}${id} (chapter ${this.cur}) in: ${text.slice(0, 60)}`);
      this.referenced.add(key);
      return this.labels[key];
    });
  }

  runs(text, base) { return parseRuns(escapeIn(this.resolve(text)), base); }
  plain(text) { return escapeOut(plainText(escapeIn(this.resolve(text)))); }

  loTag(ids) {
    const list = String(ids).split(",").map((s) => s.trim()).filter(Boolean);
    return "→ " + list.map((id) => this.resolve(`@lo:${id}`)).join(", ");
  }

  // ---------------------------------------------------------- primitives
  p(text, opts = {}) {
    const { base, ...rest } = opts;
    return new d.Paragraph({ children: this.runs(text, base), ...rest });
  }

  bullets(items, { numbered = false, indent = 0 } = {}) {
    const ref = numbered ? "steps" : "bullets";
    const instance = numbered ? ++this.listInstance : undefined;
    return items.map((it) => new d.Paragraph({
      numbering: { reference: ref, level: indent, ...(numbered ? { instance } : {}) },
      spacing: { after: 60 },
      children: this.runs(it),
    }));
  }

  tagRun(text) {
    return new d.TextRun({
      children: [new d.PositionalTab({
        alignment: d.PositionalTabAlignment.RIGHT,
        relativeTo: d.PositionalTabRelativeTo.MARGIN,
        leader: d.PositionalTabLeader.NONE,
      }), text],
      size: SIZE.tag, color: COLOR.grey,
    });
  }

  eq(b) {
    return new d.Paragraph({
      style: "Equation",
      tabStops: [
        { type: d.TabStopType.CENTER, position: Math.round(TW / 2) },
        { type: d.TabStopType.RIGHT, position: TW },
      ],
      children: [
        new d.TextRun({ text: "\t" }),
        ...this.runs(b.x, { font: FONT.math }),
        new d.TextRun({ text: `\t(${b._num})`, font: FONT.body }),
      ],
    });
  }

  codeBlock(lines, { width = TW, size = SIZE.code, indent = 0 } = {}) {
    const paras = lines.map((ln) => new d.Paragraph({
      spacing: { after: 0, line: 240, lineRule: d.LineRuleType.AUTO },
      children: [new d.TextRun({ text: ln.length ? ln : " ", font: FONT.code, size })],
    }));
    const B = THIN(COLOR.lightGrey, 6);
    return new d.Table({
      width: { size: width, type: d.WidthType.DXA },
      columnWidths: [width],
      ...(indent ? { indent: { size: indent, type: d.WidthType.DXA } } : {}),
      borders: { top: B, bottom: B, left: B, right: B, insideHorizontal: NONE, insideVertical: NONE },
      rows: [new d.TableRow({
        cantSplit: lines.length < 30,
        children: [new d.TableCell({
          width: { size: width, type: d.WidthType.DXA },
          margins: { top: 100, bottom: 100, left: 160, right: 160 },
          borders: { top: B, bottom: B, left: B, right: B },
          children: paras,
        })],
      })],
    });
  }

  spacer(after = 120) {
    const sp = new d.Paragraph({ spacing: { before: 0, after }, children: [] });
    SPACERS.add(sp);
    return sp;
  }

  callout(kind, { label, title, tag, children }) {
    const s = CALLOUTS[kind];
    const head = `${s.icon}  ${label || s.label}${title ? " — " : ""}`;
    const titleChildren = [new d.TextRun({ text: head, bold: true, color: s.accent }), ...(title ? this.runs(title, { bold: true, color: s.accent }) : [])];
    if (tag) titleChildren.push(this.tagRun(tag));
    const inner = TW;
    return [
      new d.Table({
        width: { size: inner, type: d.WidthType.DXA },
        columnWidths: [inner],
        borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
        rows: [new d.TableRow({
          cantSplit: true,
          children: [new d.TableCell({
            width: { size: inner, type: d.WidthType.DXA },
            shading: { fill: s.fill, type: d.ShadingType.CLEAR, color: "auto" },
            borders: { top: NONE, bottom: NONE, right: NONE, left: { style: d.BorderStyle.SINGLE, size: 24, color: s.accent } },
            margins: { top: 120, bottom: 120, left: 200, right: 200 },
            children: [new d.Paragraph({ spacing: { after: 80 }, keepNext: true, children: titleChildren }), ...children],
          })],
        })],
      }),
      this.spacer(160),
    ];
  }

  // body blocks allowed inside callouts
  inner(blocks) {
    const out = [];
    for (const b of asList(blocks)) {
      if (typeof b === "string") { out.push(this.p(b, { spacing: { after: 80 } })); continue; }
      switch (b.t) {
        case "p": out.push(this.p(b.x, { spacing: { after: 80 } })); break;
        case "ul": out.push(...this.bullets(b.items)); break;
        case "ol": out.push(...this.bullets(b.items, { numbered: true })); break;
        case "eq": out.push(this.eq(b)); break;
        case "code": out.push(this.codeBlock(b.lines, { width: TW - 460, size: 18 }), this.spacer(60)); break;
        default: throw new Error(`Block type ${b.t} not allowed inside a callout`);
      }
    }
    return out;
  }

  labelled(lbl, text) { return this.p(`**${lbl}** ${text}`, { spacing: { after: 80 } }); }

  // ---------------------------------------------------------- figures & tables
  figure(b) {
    const dim = this.manifest[b.file];
    if (!dim) throw new Error(`Figure ${b.file} missing from manifest`);
    const key = this.key("fig", b.id);
    if (!this.referenced.has(key)) this.warn(`${this.labels[key]} (${b.id}) appears before it is referenced`);
    const scale = b.scale || 1;
    return [
      new d.Paragraph({
        alignment: d.AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 },
        children: [new d.ImageRun({
          type: "png",
          data: fs.readFileSync(path.join(this.figDir, `${b.file}.png`)),
          transformation: { width: Math.round(dim.w * scale), height: Math.round(dim.h * scale) },
          altText: { title: `Figure ${b._num}`, description: this.plain(b.alt || b.cap), name: b.file },
        })],
      }),
      new d.Paragraph({ style: "Caption", keepLines: true, children: [
        new d.TextRun({ text: `Figure ${b._num}  `, bold: true, italics: true }),
        ...this.runs(b.cap, { italics: true }),
      ] }),
    ];
  }

  table(b) {
    const key = this.key("tab", b.id);
    if (!b.nonum && !this.referenced.has(key)) this.warn(`${this.labels[key]} (${b.id}) appears before it is referenced`);
    const rel = b.widths || b.head.map(() => 1);
    const sum = rel.reduce((a, x) => a + x, 0);
    const cols = rel.map((x) => Math.floor((x / sum) * TW));
    cols[cols.length - 1] += TW - cols.reduce((a, x) => a + x, 0);
    const align = (i) => ({ l: d.AlignmentType.LEFT, c: d.AlignmentType.CENTER, r: d.AlignmentType.RIGHT })[(b.align || "")[i] || "l"];
    const size = b.size || 20;
    const keep = b.rows.length <= 12;  // short tables stay on one page: keep every row with the next
    const cell = (content, i, header, keepNext = false) => {
      const spec = typeof content === "object" && content !== null ? content : { x: String(content) };
      return new d.TableCell({
        width: { size: cols[i], type: d.WidthType.DXA },
        shading: header ? { fill: COLOR.primary, type: d.ShadingType.CLEAR, color: "auto" } : undefined,
        borders: header
          ? { top: NONE, bottom: NONE, left: NONE, right: NONE }
          : { top: NONE, left: NONE, right: NONE, bottom: THIN() },
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        verticalAlign: d.VerticalAlign.CENTER,
        children: [new d.Paragraph({
          alignment: align(i), spacing: { after: 0, line: 252, lineRule: d.LineRuleType.AUTO }, keepNext,
          children: this.runs(spec.x, {
            size, bold: header || spec.bold, italics: spec.italic, color: header ? COLOR.white : spec.color,
            font: spec.code ? FONT.code : undefined,
          }),
        })],
      });
    };
    return [
      ...(b.cap ? [new d.Paragraph({ style: "Caption", keepNext: true, spacing: { before: 160, after: 80 }, children: [
        ...(b.nonum ? [] : [new d.TextRun({ text: `Table ${b._num}  `, bold: true, italics: true })]),
        ...this.runs(b.cap, { italics: true }),
      ] })] : [this.spacer(80)]),
      new d.Table({
        width: { size: TW, type: d.WidthType.DXA },
        columnWidths: cols,
        borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
        rows: [
          new d.TableRow({ tableHeader: true, cantSplit: true, children: b.head.map((h, i) => cell(h, i, true, true)) }),
          ...b.rows.map((r, k) => new d.TableRow({ cantSplit: true, children: r.map((x, i) => cell(x, i, false, keep && k < b.rows.length - 1)) })),
        ],
      }),
      this.spacer(200),
    ];
  }

  listing(b) {
    const out = [];
    if (b.cap) {
      const key = this.key("lst", b.id);
      if (!this.referenced.has(key)) this.warn(`${this.labels[key]} (${b.id}) appears before it is referenced`);
      out.push(new d.Paragraph({ style: "Caption", keepNext: true, spacing: { before: 160, after: 80 }, children: [
        new d.TextRun({ text: `Listing ${b._num}  `, bold: true, italics: true }),
        ...this.runs(b.cap, { italics: true }),
      ] }));
    }
    out.push(this.codeBlock(b.lines), this.spacer(160));
    return out;
  }

  // ---------------------------------------------------------- pedagogy blocks
  loBox(ch, b) {
    const kids = [this.p("After this chapter you will be able to:", { spacing: { after: 80 } })];
    for (const it of b.items) {
      kids.push(new d.Paragraph({
        indent: { left: 900, hanging: 900 }, spacing: { after: 60 },
        children: [
          new d.TextRun({ text: `LO ${it._num}\t`, bold: true, color: COLOR.primary }),
          ...this.runs(it.x.charAt(0).toUpperCase() + it.x.slice(1) + "."),
        ],
      }));
    }
    return this.callout("outcomes", { label: "Outcomes", title: "Learning outcomes", children: kids });
  }

  selfCheck(ch) {
    const kids = [this.p("Tick each outcome you can do without looking back. If you cannot, review the sections and examples in brackets.", { spacing: { after: 80 } })];
    for (const it of ch._los) {
      kids.push(new d.Paragraph({
        indent: { left: 400, hanging: 400 }, spacing: { after: 60 },
        children: [
          new d.TextRun({ text: "☐\t", color: COLOR.primary }),
          ...this.runs(`I can ${it.x}. `),
          new d.TextRun({ text: `(LO ${it._num} → ${this.resolve(it.review)})`, color: COLOR.grey, size: SIZE.tag }),
        ],
      }));
    }
    return this.callout("outcomes", { label: "Self-check", title: null, children: kids });
  }

  example(b) {
    const missing = ["find", "assume", "sol", "check"].filter((k) => !b[k]);
    if (missing.length) throw new Error(`Example ${b._num} (${b.title}): missing ${missing.join(", ")}`);
    const kids = [];
    if (b.given) kids.push(this.labelled("Given:", b.given));
    if (b.givenCode) kids.push(this.codeBlock(b.givenCode, { width: TW - 460, size: 18 }), this.spacer(60));
    kids.push(this.labelled("Find:", b.find));
    kids.push(this.labelled("Assumptions:", b.assume));
    kids.push(this.p("**Solution:**", { spacing: { after: 60 } }));
    kids.push(...this.inner(b.sol));
    kids.push(this.labelled("Check:", b.check));
    return this.callout("example", { label: `Example ${b._num}`, title: b.title, tag: this.loTag(b.lo), children: kids });
  }

  quickCheck(ch, b) {
    const kids = this.inner(b.body);
    this.curAnswers.qc.push({ num: b._num, ans: this.resolve(b.ans) });
    return this.callout("practice", { label: "Practice", title: `Quick check ${b._num}`, tag: b.lo ? this.loTag(b.lo) : undefined, children: kids });
  }

  exercises(ch, b) {
    const out = [this.p("Difficulty: ● basic · ●● intermediate · ●●● challenging. Answers to all exercises are in Appendix A.", { base: { color: COLOR.grey, size: 20 }, spacing: { after: 160 } })];
    for (const it of b.items) {
      const lead = [
        new d.TextRun({ text: `${it._num}\t`, bold: true, color: COLOR.primary }),
        new d.TextRun({ text: `${LEVEL_DOTS[it.lvl]}  `, color: COLOR.primary, size: 18 }),
      ];
      const tag = this.tagRun(this.loTag(it.lo));
      const hasMore = (it.parts && it.parts.length) || it.code;
      out.push(new d.Paragraph({
        indent: { left: 680, hanging: 680 }, spacing: { after: hasMore ? 60 : 140 }, keepNext: !!hasMore,
        children: [...lead, ...this.runs(it.x), ...(hasMore ? [] : [tag])],
      }));
      if (it.code) {
        out.push(this.codeBlock(it.code, { width: TW - 680, size: 18, indent: 680 }));
        if (!it.parts) out.push(new d.Paragraph({ spacing: { before: 40, after: 140 }, children: [tag] }));
      }
      (it.parts || []).forEach((pt, i) => {
        const last = i === it.parts.length - 1;
        out.push(new d.Paragraph({
          indent: { left: 1080, hanging: 400 }, spacing: { after: last ? 140 : 40 }, keepNext: !last,
          children: [new d.TextRun({ text: `(${String.fromCharCode(97 + i)})\t` }), ...this.runs(pt), ...(last ? [tag] : [])],
        }));
      });
      this.curAnswers.ex.push({ num: it._num, ans: this.resolve(it.ans) });
    }
    return out;
  }

  // ---------------------------------------------------------- pass 2: render
  render(ch) {
    this.cur = ch.n;
    this.curAnswers = { chapter: ch.n, title: ch.title && this.resolve(ch.title), qc: [], ex: [] };
    const out = [];
    let prevCallout = false;
    const isCallout = (b) => typeof b === "object" && CALLOUT_TYPES.has(b.t);
    for (const b of ch.blocks) {
      if (isCallout(b) && prevCallout && !b.allowAdjacent) {
        this.warn(`Ch ${ch.n}: two callouts in a row (${b.t} ${b._num || b.title || ""})`);
      }
      prevCallout = isCallout(b);
      if (typeof b === "string") { out.push(this.p(b)); continue; }
      switch (b.t) {
        case "chapter": out.push(...this.chapterOpener(ch, b)); prevCallout = !b.bridge; break;
        case "h1": out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, children: this.runs(b.x, { inherit: true }) })); prevCallout = false; break;
        // pageBreakBefore on an empty paragraph: no blank page when the break falls at the top of a page
        case "pagebreak":
          while (out.length && SPACERS.has(out[out.length - 1])) out.pop();  // a spacer could spill onto a page of its own
          out.push(new d.Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0 }, children: [] })); break;
        case "toc": out.push(new d.Paragraph({ style: "FrontTitle", children: [new d.TextRun(b.x || "Contents")] }),
          new d.TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-2" })); break;
        case "ans": out.push(new d.Paragraph({ indent: { left: 1300, hanging: 1300 }, spacing: { after: 100 },
          children: [new d.TextRun({ text: `${b.label}\t`, bold: true, color: COLOR.primary }), ...this.runs(b.x)] })); break;
        case "h2": out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: this.runs(b.plain ? b.x : `${b._num} ${b.x}`, { inherit: true }) })); prevCallout = false; break;
        case "h3": out.push(new d.Paragraph({ heading: d.HeadingLevel.HEADING_3, children: this.runs(b.plain ? b.x : `${b._num} ${b.x}`, { inherit: true }) })); prevCallout = false; break;
        case "p": out.push(this.p(b.x, b.keepNext ? { keepNext: true } : {})); break;
        case "ul": out.push(...this.bullets(b.items), this.spacer(60)); break;
        case "ol": out.push(...this.bullets(b.items, { numbered: true }), this.spacer(60)); break;
        case "eq": out.push(this.eq(b)); break;
        case "fig": out.push(...this.figure(b)); break;
        case "table": out.push(...this.table(b)); break;
        case "code": out.push(...this.listing(b)); break;
        case "lo": out.push(...this.loBox(ch, b)); break;
        case "box": {
          for (const [term, meaning] of b.gloss || []) this.glossary.push({ term, meaning, ch: ch.n });
          const kids = this.inner(b.body);
          out.push(...this.callout(b.k, { title: b.title, children: kids }));
          break;
        }
        case "ex": out.push(...this.example(b)); break;
        case "qc": out.push(...this.quickCheck(ch, b)); break;
        case "key": out.push(...this.callout("key", { title: b.title || "Key takeaways", children: this.bullets(b.items) })); break;
        case "exercises": out.push(...this.exercises(ch, b)); break;
        case "selfcheck": out.push(...this.selfCheck(ch)); break;
        case "gloss": for (const [term, meaning] of b.items) this.glossary.push({ term, meaning, ch: ch.n }); break;
        default: throw new Error(`Unknown block type ${b.t}`);
      }
    }
    if (!ch.plain) { this.answers.push(this.curAnswers); this.alignmentReport(ch); }
    return out;
  }

  chapterOpener(ch, b) {
    const out = [
      new d.Paragraph({ style: "ChapterLabel", children: [new d.TextRun(`Chapter ${ch.n}`)] }),
      new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, children: this.runs(ch.title, { inherit: true }) }),
      new d.Paragraph({ style: "Lead", children: this.runs("**Why this matters.** " + b.why) }),
    ];
    out.push(...this.callout("think", { title: b.think.title, children: this.inner(b.think.body) }));
    if (b.bridge) out.push(this.p(b.bridge));
    return out;
  }

  alignmentReport(ch) {
    const exByLo = {}, xrByLo = {};
    const add = (m, ids) => String(ids).split(",").map((s) => s.trim()).forEach((id) => { m[id] = (m[id] || 0) + 1; });
    const lvl = { 1: 0, 2: 0, 3: 0 };
    for (const b of ch.blocks) {
      if (b.t === "ex") add(exByLo, b.lo);
      if (b.t === "exercises") for (const it of b.items) { add(xrByLo, it.lo); lvl[it.lvl]++; }
    }
    for (const lo of ch._los || []) {
      if (!exByLo[lo.id]) this.warn(`Ch ${ch.n}: LO ${lo._num} has no worked example`);
      if (!xrByLo[lo.id]) this.warn(`Ch ${ch.n}: LO ${lo._num} has no exercise`);
    }
    const tot = lvl[1] + lvl[2] + lvl[3];
    this.stats = this.stats || [];
    const mix = [1, 2, 3].map((k) => `${"●".repeat(k)} ${Math.round(100 * lvl[k] / tot)}%`).join(" · ");
    this.stats.push(`Ch ${ch.n}: ${tot} exercises${tot ? ` — ${mix}` : ""}; LOs ${(ch._los || []).length}; examples per LO ${JSON.stringify(exByLo)}`);
  }

  checkAllReferenced() {
    for (const key of Object.keys(this.labels)) {
      if (/\|(fig|tab|lst):/.test(key) && !this.referenced.has(key)) this.warn(`${this.labels[key]} (${key}) is never referenced in the text`);
    }
  }
}

module.exports = { Book, parseRuns, NONE, THIN, TW };
