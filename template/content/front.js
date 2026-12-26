// Front matter: title page data and "How to use this book".
// `file` names the output: out/<file>.docx. Rewrite every text here for the new book.
const { CALLOUTS } = require("../lib/style");

const legend = [
  ["think", "A question to answer in your head before reading on. The answer follows in the text."],
  ["def", "A formal definition of a key term. All of them are collected in the glossary at the end."],
  ["key", "The one thing to remember; the chapter's key takeaways."],
  ["mistake", "A misconception that leads to a wrong number or a wrong decision."],
  ["example", "A worked example: Given · Find · Assumptions · Solution · Check."],
  ["practice", "A quick check to do on paper before moving on."],
  ["outcomes", "Learning outcomes at the start of a chapter, self-check at the end."],
].map(([k, meaning]) => [{ x: `${CALLOUTS[k].icon}  ${CALLOUTS[k].label}`, color: CALLOUTS[k].accent, bold: true }, meaning]);

module.exports = {
  file: "Sample_Study_Book",
  title: {
    label: "Sample study book",
    title: "Resistor Networks",
    subtitle: "A one-chapter sample of the study-book template",
    topics: "Series · Parallel · Equivalent resistance · Voltage and current division",
    edition: "Edition 0.1",
    date: "Sample",
    note: "This sample shows the main building blocks of the template. Every number in the worked examples is recomputed by verify/ch1_check.py, and the code listing is printed from the file that the check runs.",
  },
  preface: {
    n: "P", plain: true, title: "How to use this book",
    blocks: [
      { t: "toc", x: "Contents" },
      { t: "pagebreak" },
      { t: "h1", x: "How to use this book" },
      "This sample book has one chapter on resistors in series and parallel. It assumes Ohm's law, $V$ = $I$ · $R$, and nothing else. Read it with a pen: every example can be done by hand.",
      { t: "h2", x: "How each chapter works", plain: true },
      "Every chapter has the same structure, so you always know where to look:",
      {
        t: "ol", items: [
          "**Opener:** why the topic matters, and a *Think* question to start you reasoning.",
          "**Learning outcomes:** what you will be able to do, numbered LO 1.1, LO 1.2 and so on.",
          "**Sections:** intuition first, then definition, formula, figure, worked example, common mistake and quick check.",
          "**Review:** key takeaways and a concept map.",
          "**Exercises** at three levels, then a **self-check** list that points back to the right section.",
        ],
      },
      "Worked examples always follow five steps: **Given, Find, Assumptions, Solution, Check**. Every example and exercise is tagged with the outcome it trains, for example → LO 1.2.",
      { t: "h2", x: "Boxes", plain: true },
      "Seven kinds of box appear throughout the book. Each one always means the same thing:",
      { t: "table", nonum: true, cap: null, head: ["Box", "What it signals"], widths: [1.8, 6.2], rows: legend },
      "Exercise difficulty is marked ● basic, ●● intermediate and ●●● challenging. The answers to all quick checks and exercises, the glossary, the symbols and the references are in the appendices.",
    ],
  },
};
