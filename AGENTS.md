# Agent guide

This repository writes **study material as A4 Word documents (.docx)**: books, short books, booklets,
lecture notes, self-tests and mock exams. Every chapter has the same pedagogical skeleton, and every
number in it is recomputed by a script before the book is built.

**When the user asks for a book or any study material** (a study book, course notes, lecture notes, a
booklet, a study guide, exam preparation, practice questions, a self-test, a mock exam, "help me study X"),
follow the playbook below. Do not answer with a long chat message or a Markdown file instead.

## Where things go

| Path | What | Rule |
|---|---|---|
| `template/` | the engine (`lib/`, `build.js`, `tests/`) and a one-chapter sample | **Read-only.** Copy it; never write a book into it |
| `docs/` | [writing-standard.md](docs/writing-standard.md), [markup.md](docs/markup.md), [tests.md](docs/tests.md) | Read before writing |
| `private/<slug>/` | one folder per book: its content, figures, checks, sources and output | **Gitignored.** All of a user's material goes here and only here |

Never commit `private/`, never `git add -f` anything in it, and never copy a user's content, sources or
output into `template/`, `docs/` or the repository root. The user's material is private by default.

## Playbook

### 1. Scope

Find out, from the request or by asking (ask only for what is missing, in one short message):

- **Topic and sources:** syllabus, exam announcement, lecture slides, paper, code repository, or "general".
- **Reader:** level (high school, BSc, MSc, professional) and what they already know.
- **Format:** book (5–8 chapters), short book (3–5), booklet or lecture notes (1–2), or tests only.
  Tests point to the outcomes and sections of a book, so "tests only" means tests for a book already in
  `private/`, or a book whose chapters are reduced to their outcomes and a short summary.
- **Language** of the text, and whether the glossary should give terms in a second language.
- **Extras:** self-tests per chapter, mock exams, a deadline (e.g. an exam date) that limits the length.

Defaults when the user does not say: English, short book, readers who know the prerequisites of the topic,
no tests (offer them at the end).

### 2. Set up the book folder

```bash
node scripts/new-book.js my-topic               # -> private/my-topic/ (short, lower-case slug)
```

This copies `template/` without the sample chapter, the sample test and generated files, and never
overwrites an existing book. Keep the sample (`template/content/ch1.js`, `template/figures/ch1.js`,
`template/verify/ch1_check.py`, `template/tests/content/t1.js`) open as the reference for every block type.
Put the user's source files (or paths and notes about them) in `private/<slug>/sources/`.

### 3. Outline first

Write `outline.md` from [template/outline.md](template/outline.md): audience, prerequisites, a table that maps
every source topic to a chapter, and per chapter the title, 3–5 learning outcomes, sections, worked examples
and figures. **Show the outline to the user and wait for agreement** before writing chapters, unless the
material is a single booklet chapter. Then fill in `content/front.js` (title page, "How to use this book").

### 4. Write, verify and build one chapter at a time

For chapter N, following [docs/writing-standard.md](docs/writing-standard.md) and [docs/markup.md](docs/markup.md):

1. `content/chN.js`: the chapter in the fixed skeleton (opener, outcomes, sections, takeaways, concept map,
   exercises, self-check).
2. `figures/chN.js`: its figures as SVG, including the concept map.
3. `verify/chN_check.py`: recompute **every** number the chapter prints. Put programs the chapter prints in
   `verify/chN/` and print them with `src()`, so the book shows the code that was run.
4. Build and fix until clean:

   ```bash
   node figures/make_figures.js          # SVG -> PNG; then look at every new PNG
   python3 verify/chN_check.py           # must end with "N/N checks passed"
   node build.js                         # must end with "No QA warnings."
   ```

Only then start the next chapter. If a check fails, fix the text, not the check, unless the check is wrong.

### 5. Tests (when asked, or offered at the end)

Write `tests/content/tN.js` (one per chapter) or `mN.js` (mock exams) as in [docs/tests.md](docs/tests.md),
with `tests/verify/<name>_check.py` for every answer, then:

```bash
python3 tests/verify/t1_check.py && node tests/build_tests.js       # -> out/tests/*.docx
```

### 6. Deliver

Tell the user, briefly: the path of `out/<file>.docx` (and `out/tests/`), what it contains (chapters, pages
if known, tests), that all checks pass and the build has no QA warnings (or which warnings remain, and why),
and to open the file in Word and update fields once (Ctrl+A, F9) so the table of contents gets page numbers.
For a PDF, convert with LibreOffice if available: `soffice --headless --convert-to pdf out/<file>.docx`.

## Environment

| Need | Install |
|---|---|
| Node.js 18+ and `docx` 9 | `npm install --prefix ~/docxenv docx@^9`, then `export NODE_PATH=~/docxenv/node_modules`. Install outside the repo: `npm install` fails on some shared and network folders |
| `rsvg-convert` (SVG → PNG) | Debian/Ubuntu `apt install librsvg2-bin`; macOS `brew install librsvg`; Windows: use WSL |
| Python 3 | for the check scripts; standard library only |
| Optional | `uv` (C/C++ via zig when there is no compiler), SQLite (built into Python) |

Check the setup by building the sample once: `cd template && node figures/make_figures.js && python3 verify/ch1_check.py && node build.js`.
The sample's output goes to `template/out/`, which is gitignored.

## Rules

- **Accuracy over volume.** Never invent a number, a program output, an API, a quotation or a reference.
  Compute it, run it, or check it in a source you have read. If something cannot be verified, say so in the text.
- **Follow the standard.** The skeleton, the seven callout types and the outcome alignment are fixed;
  [docs/writing-standard.md](docs/writing-standard.md) is the reference.
- **Book-specific engine changes** (labels in another language, a new colour, an extra appendix) go in the
  book's own copy of `lib/` and `build.js`. Change `template/` only when the user asks to improve the engine
  itself; afterwards the sample must still build with all checks passing and no QA warnings.
- **Generated files** (`out/`, `figures/svg/`, `figures/png/`, `figures/manifest.json`, `verify/out/`) are
  never edited by hand; regenerate them.
