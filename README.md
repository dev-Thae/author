# author: verified study books as Word documents

A toolkit for writing study material with a coding agent: **books, short books, booklets, lecture notes,
self-tests and mock exams**, as clean A4 Word files (.docx). Every chapter follows the same teaching skeleton,
and every number in it is recomputed by a script before the book is built.

## Use it with an agent

Clone the repository, open it in an agent that reads `AGENTS.md` or `CLAUDE.md` (Claude Code, Codex, Cursor,
…), and ask for what you need:

> Write a short study book on database normalization for second-year CS students, with a self-test per chapter.

> Here is my exam syllabus (syllabus.pdf). Make a study book that covers every topic, and three mock exams.

The agent follows [AGENTS.md](AGENTS.md): it agrees the scope and an outline with you, then writes, checks
and builds one chapter at a time in `private/<your-book>/`, and hands you `out/<Book>.docx`.

**Your material stays private.** Everything under `private/` is gitignored: your books, your sources and
their outputs are never committed, even if you push your fork.

## What a book contains

- Title page, contents, "How to use this book".
- Chapters with a fixed structure: why it matters and a *Think* question, learning outcomes, sections with
  definitions, numbered equations, figures, worked examples (Given · Find · Assumptions · Solution · Check),
  common mistakes and quick checks, then key takeaways, a concept map, exercises at three levels (● ●● ●●●)
  and a self-check.
- Seven callout types, each with one fixed meaning; numbered figures, tables, listings and cross-references.
- Generated appendices: answers to every quick check and exercise, a glossary (optionally with a second
  language), symbols and references.
- Optional tests: chapter self-tests and mock exams with an answer key, marking scheme and score sheet that
  points back to the sections to revise.

The build also checks the teaching design: every outcome has a worked example and an exercise, every figure
is referenced before it appears, no two boxes follow each other, and every test covers its chapter's outcomes.

## Layout

```
AGENTS.md, CLAUDE.md   the playbook agents follow
docs/                  writing standard, content markup, tests format
template/              the engine and a one-chapter sample
scripts/new-book.js    starts a book: copies the template to private/<slug>/ without the sample
private/               your books (gitignored)
```

## Build by hand

Requirements: Node.js 18+, the `docx` npm package (v9), `rsvg-convert` and Python 3.

```bash
npm install --prefix ~/docxenv docx@^9 && export NODE_PATH=~/docxenv/node_modules
cd template
node figures/make_figures.js     # figures: SVG -> PNG
python3 verify/ch1_check.py      # recompute every number of chapter 1
node build.js                    # -> out/Sample_Study_Book.docx
node tests/build_tests.js        # -> out/tests/Test_1_Resistor_Networks.docx (after python3 tests/verify/t1_check.py)
```

To start your own: `node scripts/new-book.js my-book` (creates `private/my-book/`), then see [template/README.md](template/README.md),
[docs/markup.md](docs/markup.md) and [docs/writing-standard.md](docs/writing-standard.md).
Open the result in Word and update fields once (Ctrl+A, F9) to fill in the page numbers of the contents.
