# Writing standard

What every book, booklet, set of lecture notes or test made with this repo must meet. The build checks
the parts marked **(QA)** and prints a warning when they are missed; the rest is on the writer.

## 1. Plan before writing

Write `outline.md` first and get it agreed before any chapter is written (a single booklet chapter needs no agreement):

- **Audience and prerequisites:** who reads it and what they already know. Pitch every explanation at that reader.
- **Format:** book (front matter, chapters, appendices), short book (3–5 chapters) or booklet / lecture notes (1–2 chapters).
- **Sources:** the syllabus, lecture, exam announcement, paper or code the material follows. Map every
  source topic to a chapter in a table, so that nothing is left out.
- **Per chapter:** title, 3–5 learning outcomes, section list, planned worked examples and figures.

## 2. Learning outcomes

- 3–5 per chapter, numbered LO *n.k* by the build.
- Each starts with a measurable verb, written in lower case after "you will be able to":
  *calculate, apply, determine, construct, trace, compare, select, explain, describe, distinguish, derive, design*.
  Never *know*, *understand* or *be familiar with*.
- Each names the concrete task, e.g. "apply Dijkstra's algorithm to a weighted graph, recording the distance table at every step".
- Each has a `review` pointer (sections and examples) that the self-check prints.
- **(QA)** Every outcome has at least one worked example and at least one exercise.

## 3. Chapter skeleton

Every chapter has the same parts in the same order, so the reader always knows where to look:

1. **Opener** (`chapter` block): *Why this matters* (3–5 sentences), a **Think** box with a question the
   reader can reason about before reading, and a bridge sentence saying where the answer comes.
2. **Learning outcomes** (`lo` block).
3. **Sections** (`h2`, optionally `h3`). Inside a section: intuition first, then the definition, the formula,
   a figure, a worked example, a common mistake, a quick check. Not every section needs every element.
4. **Review:** a `key` box with 4–6 takeaways, then a concept map figure.
5. **Exercises** at three levels, then the **self-check** (`selfcheck` block).

Appendices are generated: answers to every quick check and exercise, glossary, symbols, references.

## 4. Callouts

Seven box types. Each always means the same thing, and **no other type may be added**:

| Box | Use it for |
|---|---|
| ? Think | a question to answer before reading on; the text then answers it |
| i Definition | the formal definition of a key term; feeds the glossary through `gloss` |
| ✓ Key Idea | the one thing to remember; the chapter's takeaways |
| ! Common Mistake | a misconception that leads to a wrong number or decision, with the fix |
| ▶ Example | a worked example (see 5) |
| ✎ Practice | a quick check on paper, with its answer in Appendix A |
| ◎ Outcomes | learning outcomes at the start, self-check at the end |

**(QA)** Never put two callouts directly after each other: write at least one sentence of text between them
that leads into the next box. Use `allowAdjacent: true` only when the boxes are one unit.

## 5. Worked examples

Every example has five parts: **Given · Find · Assumptions · Solution · Check**.

- Use small, friendly numbers that can be done by hand (3-4-5 triangles, 6 ∥ 3 = 2), not realistic-looking decimals.
- The solution is a list of short steps, each with one idea and its arithmetic written out.
- The **check** is an independent test of the result (units, a sum that must match, a limiting case,
  another method), never a repetition of the solution.
- Tag each example with the outcome(s) it trains (`lo`).

## 6. Quick checks and exercises

- About one quick check per section, right after the idea it tests; answers go to Appendix A.
- Exercises at three levels: ● basic (one step, like the examples), ●● intermediate (several steps or a new
  situation), ●●● challenging (transfer, proof, design). Aim for about 50 % ●, 33 % ●●, 17 % ●●●.
  The build prints the mix.
- Every exercise has a short answer with the key numbers, not only the final result.

## 7. Figures and tables

- Draw figures as SVG in `figures/chN.js` with the helpers in `lib/svg.js` (and `lib/plot.js` for coordinate
  planes). Use only the palette; at most 566 px (15 cm) wide. One idea per figure; label everything the text refers to.
- Plots made with other tools (matplotlib, screenshots) go in `figures/png/` and are listed in `figures/external.json`.
- Every chapter ends its review with a concept map (`conceptMap` in `lib/svg.js`).
- **(QA)** Every figure, table and listing is referenced in the text (`@fig:id`) *before* it appears.
- Captions are full sentences that say what to see, not just a title.
- Look at every PNG after rendering: no overlapping labels, nothing cut off.

## 8. Every number is verified

- Each chapter has `verify/chN_check.py`, which recomputes **every** number the chapter prints: worked
  examples, quick checks, exercise answers, data behind figures. It prints OK/FAIL per check and exits
  non-zero on a failure. Use exact arithmetic (`fractions.Fraction`) where the text uses exact values.
- Use `printed(n, "…")` to check that the chapter text contains the numbers the script computed.
- Code printed in the book is read from the file that was run (`src()` in `lib/source.js`); lines marked
  `@hide` run but are not printed. Never type program output by hand: run it and copy it, or store it with
  `save()` in the check script and print it with `out()` from `lib/source.js`.
- SQL is run on a real database (SQLite, or PostgreSQL / PGlite when the dialect matters).
- Facts that cannot be computed (dates, API names, citations) are checked against a source you have read.
  Never invent a reference; list only sources you have checked in `content/refs.js`.

## 9. Language

- Plain, direct English. Short sentences. Active voice. One idea per paragraph.
- Define each term the first time it is used, in a Definition box if it is a key term.
- Use the same name for the same thing throughout. Introduce symbols once and list them in `symbols`.
- Address the reader as *you*. No filler ("It is important to note that…"), no hype.
- Units with a space: 24 V, 3 Ω, 15 cm. Multiplication with `·`; minus as `−` in formulas.
- English, unless the user names another language. For a book in another language, write the content in that
  language and change these files in that book's copy:
  - fixed labels and sentences: `lib/style.js` (box names), `lib/render.js`, `build.js`, and for tests
    `tests/lib/render_test.js` and `tests/build_tests.js`;
  - document language for spelling and capitals: add `language: { value: "tr-TR" }` (the language's code) to
    `styles.default.document.run` in `lib/doc_setup.js`;
  - sorting and capitals: the `"en"` in `localeCompare`, and `toUpperCase()` / `toLowerCase()` →
    `toLocaleUpperCase("tr")` / `toLocaleLowerCase("tr")` where the language needs it (Turkish i → İ).
- A second glossary language (e.g. the reader's native language) goes in `content/translations.js`.

## 10. Tests and mock exams

See [tests.md](tests.md). Each question is tagged with the outcome it tests and points back to the section
to review; every chapter outcome is tested (**QA**); points add up to the stated total (**QA**); the answer key
gives the worked answer and a marking scheme.

## 11. Before delivering

- [ ] All check scripts pass.
- [ ] The build prints **No QA warnings** (or each remaining warning is a deliberate choice, explained to the user).
- [ ] Every figure PNG was looked at.
- [ ] The outline's topic table is fully covered.
- [ ] The user is told to open the file in Word and update fields (Ctrl+A, F9) so the contents get page numbers.
