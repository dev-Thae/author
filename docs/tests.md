# Self-tests and mock exams

The tests engine in `template/tests/` builds printable tests that belong to a book: each question is tagged
with a book outcome and points back to the section to review. One Word file per test, with three parts:
the questions, an answer key (worked answers, marking scheme, review pointers) and a score sheet.

## Kinds

| Kind | Spec file | Typical shape | Score sheet |
|---|---|---|---|
| `test` | `tests/content/tN.js` | one chapter, 30–60 min, 100 points: short questions, then problems | by outcome |
| `mock` | `tests/content/mN.js` | the whole syllabus, 120 min, 100 points: one problem per chapter | by chapter |
| `phd` | `tests/content/pN.js` | harder than the book; set `points` for a total other than 100 and `bands` | by chapter |

## Spec

```js
module.exports = {
  kind: "test", n: 1, chapters: [1],            // chapters: the book chapter(s) a "test" covers
  file: "Test_1_Resistor_Networks",              // output: out/tests/<file>.docx
  label: "Self-test 1", title: "…", short: "…",  // short = running header
  minutes: 30, points: 100,                      // points optional (default 100)
  intro: "…", allowed: "pen, paper and a basic calculator",
  instructions: [ … ], bands: [ … ],             // optional: replace the default instructions / score bands
  before: { title: "…", blocks: [ … ] },         // optional: a section before Part A, e.g. a formula sheet
  keyIntro: "…",                                 // optional: replace the opening text of the answer key
  description: "…",                              // optional: replace the description in the Word file properties
  parts: [{ title: "Part A — Short questions", note: "…", qs: [question, …] }],
};
```

A question:

```js
{
  id: "q4", pts: 35, lo: "1/net, 1/par", topic: "Reducing a network",  // lo: chapter/outcome-id
  x: "Question text",
  body: [blocks],                                // code, tables, figures under the question
  opts: ["…", "…", "…", "…"],                    // multiple choice; the key must start with **(B)**
  parts: [["sub-question", points, [extra blocks]], …],
  ans: { key: "short answer", work: [blocks], marks: "marking scheme", review: "@sec:1/net, @ex:1/net" },
}
```

Blocks in `body` and `work`: strings, `{ t: "code", lines | src }` (`src` reads `tests/code/<src>`,
dropping `@hide` lines), `{ t: "table", head, rows, widths, align, frac }`, `{ t: "fig", id, file, cap }`,
`{ t: "ul", items }`, `{ t: "out", key }` (saved program output), `{ t: "result", key, cap }` (saved SQL result).

References: `@q:id` → "Q7" and `@f:id` → "Figure 2" inside the test; book references must name the chapter
(`@sec:2/dijkstra`, `@ex:1/net`, `@lst:1/req`).

## Checks

`tests/verify/<name>_check.py` recomputes every number in the questions and the answer key. `check()` compares
exactly; pass `tol` where the key prints a rounded value. Programs are
run with `run("t1/q3.py")` (Python, C, C++) and SQL with `sql(schema, query)` (SQLite); their output is
stored with `save(key, value)` in `verify/out/results.json`, which `{ t: "out" }` and `{ t: "result" }` print.
Put the domain checkers a book needs (sorting traces, graph algorithms, truth tables, …) in `helpers.py`.

## Build

```bash
node tests/figures/make.js                    # test figures f_*.js -> svg/png (if any)
python3 tests/verify/t1_check.py              # every check script must pass
node tests/build_tests.js                     # all tests -> out/tests/; or: node tests/build_tests.js out/tests t1 m1
```

QA warnings: total points differ from `points`; parts do not add up to the question; an outcome of a chapter
in `chapters` is never tested (kind `test`); a multiple-choice key does not start with `**(X)**`; a question has no `topic`;
a figure is shown before it is referenced, or never referenced.

## Conventions

State any convention a question depends on (tie-breaking, sign conventions, which partition scheme) in the
book and repeat it in the question. The answer key follows the book's conventions exactly.
