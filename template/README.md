# Study book — build sources

A book made from this template builds into `out/<file>.docx` (A4 Word, editable); `file` is set in
`content/front.js`. The plan for all chapters is in `outline.md`. The writing rules are in
`../docs/writing-standard.md` (or `../../docs/` from `private/<slug>/`).

```
outline.md              the plan: audience, coverage table, outcomes per chapter
build.js                assembles the book: title page, contents, chapters, appendices (answers, glossary, symbols, references)
lib/style.js            design system: page, palette, fonts, callout types (change the look here)
lib/render.js           block renderer: numbering, @refs, callouts, worked examples, exercises, QA checks
lib/doc_setup.js        Word styles, headers and footers (shared with the tests)
lib/svg.js, lib/plot.js SVG helpers (palette only) and coordinate planes
lib/source.js           src(): print code from verify/ exactly as it was run (@hide lines are not printed); out(): print output stored by save()
content/front.js        output name, title page and "How to use this book"
content/chN.js          one chapter as blocks (found automatically)
content/translations.js optional second glossary language
content/refs.js         optional references appendix (create it when the book cites sources)
figures/chN.js          figure generators;  figures/svg, figures/png, figures/manifest.json are generated
verify/helpers.py       check(), printed(), run_py(), save()
verify/chN_check.py     recomputes every number Chapter N prints;  verify/chN/ holds its programs
tests/                  self-tests and mock exams (see ../docs/tests.md)
sources/                the material the book follows (copies, paths or notes)
```

## Build

```bash
export NODE_PATH=~/docxenv/node_modules          # npm install --prefix ~/docxenv docx@^9
node figures/make_figures.js                     # SVG -> PNG (needs rsvg-convert)
for f in verify/ch*_check.py; do python3 "$f" || break; done           # all checks must pass
node build.js                                    # writes out/<file>.docx and prints QA warnings
```

Tests:

```bash
node tests/figures/make.js
for f in tests/verify/*_check.py; do python3 "$f" || break; done
node tests/build_tests.js                        # writes out/tests/*.docx
```

The build warns about: figures, tables or listings that are never referenced or appear before their first
reference; two callouts in a row; outcomes without a worked example or exercise; glossary terms without a
translation (when a second language is set). It also prints the exercise difficulty mix per chapter.

Open the file in Word and update fields once (Ctrl+A, F9) so the table of contents shows page numbers.
