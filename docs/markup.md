# Content markup

A book's text lives in `content/*.js` as plain JavaScript objects. `build.js` numbers everything, resolves
cross-references, renders Word paragraphs and collects QA warnings. The sample chapter
[`template/content/ch1.js`](../template/content/ch1.js) uses the main block types below.

## Files

| File | Exports |
|---|---|
| `content/front.js` | `file` (output name: `out/<file>.docx`), `title` (title page), `preface` (contents + "How to use this book") |
| `content/chN.js` | one chapter: `{ n, title, short, symbols, blocks }`; found automatically, sorted by N |
| `content/translations.js` | optional second glossary column: `{ language: "Türkçe", terms: { "english term": "…" } }` |
| `content/refs.js` | optional references appendix: `[{ key: "[1]", x: "…" }]` |

`title` fields: `label` (small caps line), `title`, `subtitle`, `topics` (one line, `·`-separated),
`edition`, `date`, `note` (small print at the bottom), optional `description` (document metadata).

Chapter fields: `n` (number), `title`, `short` (running header), `symbols` (`[[symbol, meaning, unit], …]`,
collected into the symbols appendix; use `–` for no unit), `blocks` (the content, in order).

## Inline markup

Works in every text field of a block, including headings and box titles, and in the chapter `title`. These are
plain text: the title page fields, `short`, and the `label`, `title` and part titles of a test.

| Write | Get |
|---|---|
| `**bold**` | **bold** |
| `*italic*` | *italic* |
| `` `code` `` | `code` in Consolas |
| `$x + y$` | math in Cambria Math (markup works inside) |
| `x^{2}`, `x_{i}` | superscript, subscript (e.g. `n_{0}`, `^{k−ε}`; they cannot be nested) |
| `\\*`, `\\$`, `\\_` | a literal `*`, `$`, `_` (double the backslash inside a JS string) |

Never leave a bare `*` in prose: two of them pair up into italics. Put code in backticks, and write a
stand-alone star as `∗` (U+2217), as in A∗.

## Cross-references

`@sec:id @fig:id @tab:id @eq:id @ex:id @lst:id @lo:id @qc:id @xr:id` are replaced by "§1.2", "Figure 1.3",
"Table 2.1", "(1.4)", "Example 1.2", "Listing 1.1", "LO 1.3", "Quick check 1.1", "Exercise 1.5".
They refer to the current chapter; `@sec:2/dijkstra` refers to Chapter 2. An unknown reference stops the
build. An exercise without an `id` gets `c<chapter>x<k>`, e.g. `@xr:c1x3`.

## Blocks

A plain string is a paragraph. Every other block is an object with a type `t`.

### Structure

| Block | Fields | Notes |
|---|---|---|
| `chapter` | `why`, `think: { title, body }`, `bridge` | opener: label, title, "Why this matters", Think box, bridge sentence |
| `lo` | `items: [{ id, x, review }]` | `x` starts with a lower-case verb; `review` lists `@sec:`/`@ex:` refs for the self-check |
| `h2` / `h3` | `x`, `id`, `plain` | numbered section / subsection (§1.2, §1.2.1); `plain: true` for unnumbered ("Exercises") |
| `p` | `x`, `keepNext` | paragraph (same as a string, with options) |
| `ul` / `ol` | `items` | bullet / numbered list |
| `selfcheck` | — | self-check list built from the outcomes; put last |
| `pagebreak`, `toc`, `h1`, `ans` | | used by front matter and appendices |

### Content

| Block | Fields | Notes |
|---|---|---|
| `eq` | `id`, `x` | numbered display equation (1.1) |
| `fig` | `id`, `file`, `cap`, `alt`, `scale` | `file` = figure name from `figures/chN.js` (or `external.json`) |
| `table` | `id`, `cap`, `head`, `rows`, `widths`, `align`, `size`, `nonum` | `widths` relative, `align` like `"lcr"`; a cell is a string or `{ x, bold, italic, color, code }`; tables of ≤ 12 rows stay on one page |
| `code` | `lines`, `id`, `cap` | a caption makes it a numbered listing; use `lines: src("ch1/file.py")` to print a verified file, `lines: out("key")` to print output stored with `save("key", …)` (both from `lib/source.js`) |
| `gloss` | `items: [[term, meaning], …]` | glossary entries without a box |

### Pedagogy (callouts)

| Block | Fields | Notes |
|---|---|---|
| `box` | `k`, `title`, `body`, `gloss` | `k` is `think`, `def`, `key` or `mistake`; `gloss: [[term, one-line meaning]]` adds glossary entries |
| `ex` | `id`, `lo`, `title`, `given`, `givenCode`, `find`, `assume`, `sol`, `check` | worked example; `lo: "calc, conv"` (ids of this chapter's outcomes); `sol` is a list of inner blocks |
| `qc` | `id`, `lo`, `body`, `ans` | quick check; `ans` goes to Appendix A |
| `key` | `items`, `title` | takeaways ("Key takeaways" by default) |
| `exercises` | `items: [{ lvl, lo, x, parts, code, ans, id }]` | `lvl` 1/2/3 = ●/●●/●●●; `parts` = sub-questions (a), (b), …; `ans` goes to Appendix A |

Any callout may take `allowAdjacent: true` to silence the "two callouts in a row" warning.

**Inner blocks** (allowed in `body`, `sol`, `think.body`): strings, `p`, `ul`, `ol`, `eq`, `code`.
Give a list, or one string for a single paragraph. An example without `find`, `assume`, `sol` or `check` stops the build.

## Figures

`figures/chN.js` exports `{ name: () => svgString }`. `node figures/make_figures.js` writes `svg/name.svg`,
a 2× `png/name.png` and the sizes in `manifest.json`. A non-function export (e.g. `helpers`) is skipped,
so chapters and tests can share drawing helpers. Helpers in `lib/svg.js`: `doc`, `rect`, `text`, `lines`,
`line`, `path`, `circle`, `node`, `connect`, `conceptMap`; colours `C.primary`, `C.accent`, `C.text`, `C.grey`,
`C.light`. `line` and `path` take the colour by name (`color: "primary"`), which arrowheads need. `lib/plot.js` maps data coordinates to pixels: `plane({ x, y, w, h, xr, yr })`.

## The look

`lib/style.js` holds page size, colours, fonts, sizes and the callout palette; `lib/doc_setup.js` the Word
styles, headers and footers. When the user asks for a different look, change it there, in the book's own
copy, never per block.
