// Chapter 1 — Resistors in Series and Parallel (sample chapter: replace it with the book's first chapter)
// Markup: **bold**, *italic*, `code`, $math$, ^{sup}, _{sub}; refs @fig: @tab: @eq: @ex: @sec: @lst: @lo: @qc:
// See docs/markup.md. Every number is recomputed by verify/ch1_check.py.
const { src } = require("../lib/source");

module.exports = {
  n: 1,
  title: "Resistors in Series and Parallel",
  short: "Resistor networks",
  symbols: [
    ["R", "resistance", "Ω (ohm)"],
    ["V", "voltage", "V (volt)"],
    ["I", "current", "A (ampere)"],
    ["R_{eq}", "equivalent resistance of a network", "Ω"],
  ],
  blocks: [
    {
      t: "chapter",
      why: "Almost every circuit contains resistors that share a current or a voltage. Before you can find any current in such a circuit, you have to replace a group of resistors by one **equivalent** resistor. Two rules do this, one for each way of connecting them, and together they reduce most networks to a single resistance in a few steps.",
      think: {
        title: "Fairy lights and house lights",
        body: ["In an old string of fairy lights, one broken bulb makes the whole string go dark. When a lamp breaks in your house, the other lamps stay on. What is different about how the bulbs are connected?"],
      },
      bridge: "Keep your answer in mind; @sec:par explains the difference.",
    },
    {
      t: "lo",
      items: [
        { id: "series", x: "calculate the equivalent resistance of resistors in series and the voltage across each of them", review: "@sec:series, @ex:series" },
        { id: "par", x: "calculate the equivalent resistance of resistors in parallel and the current through each of them", review: "@sec:par, @ex:par" },
        { id: "net", x: "reduce a series–parallel network step by step to one equivalent resistance and find every current in it", review: "@sec:net, @ex:net" },
      ],
    },

    // ------------------------------------------------------------------ 1.1
    { t: "h2", id: "series", x: "Resistors in series" },
    "Resistors are **in series** when they are connected end to end, so that the same current flows through each of them, as in @fig:basic (a). The charge has only one path, and every resistor it passes uses up part of the source voltage. Ohm published the law $V$ = $I$ · $R$ that we use in every step in 1827 [1].",
    { t: "fig", id: "basic", file: "ch1_basic", cap: "(a) Three resistors in series share one current $I$. (b) Two resistors in parallel share one voltage $V$." },
    {
      t: "box", k: "def", title: "Series connection",
      body: [
        "Resistors are in series when the same current flows through all of them. Their **equivalent resistance** is the single resistance that draws the same current from the same source:",
        { t: "eq", id: "series", x: "R_{eq} = R_{1} + R_{2} + … + R_{n}" },
      ],
      gloss: [
        ["series connection", "resistors connected end to end so that one current flows through all of them"],
        ["equivalent resistance", "the single resistance that draws the same current from a source as the whole network"],
      ],
    },
    "The voltage across each resistor is $I$ · $R_{k}$, so a larger resistor takes a larger share of the source voltage. This is a **voltage divider**, and the shares always add up to the source voltage.",
    {
      t: "ex", id: "series", lo: "series", title: "Three resistors in series",
      given: "$R_{1}$ = 2 Ω, $R_{2}$ = 4 Ω and $R_{3}$ = 6 Ω in series on a $V$ = 24 V source, as in @fig:basic (a).",
      find: "the equivalent resistance, the current and the voltage across each resistor.",
      assume: "ideal source and wires without resistance.",
      sol: [
        "By @eq:series, $R_{eq}$ = 2 + 4 + 6 = 12 Ω.",
        "Ohm's law for the whole circuit: $I$ = $V$ / $R_{eq}$ = 24 / 12 = 2 A.",
        "Each voltage is $I$ · $R_{k}$: $V_{1}$ = 2 · 2 = 4 V, $V_{2}$ = 2 · 4 = 8 V, $V_{3}$ = 2 · 6 = 12 V.",
      ],
      check: "4 + 8 + 12 = 24 V, the source voltage ✓. The largest resistor takes the largest share ✓.",
    },
    "A quick check makes sure the rule is in your hands, not only in your eyes.",
    {
      t: "qc", id: "s1", lo: "series",
      body: ["A 100 Ω and a 220 Ω resistor are in series on a 9 V battery. Calculate the equivalent resistance and the current."],
      ans: "R_{eq} = 100 + 220 = 320 Ω; I = 9 / 320 = 0.028 A = 28.1 mA.",
    },

    // ------------------------------------------------------------------ 1.2
    { t: "h2", id: "par", x: "Resistors in parallel" },
    "Resistors are **in parallel** when both their ends are joined, as in @fig:basic (b). They all see the same voltage, and the current splits between them. This answers the opening question: house lamps are in parallel, so each lamp has its own path and keeps working when another breaks. The old fairy lights were in series, with one path for all.",
    {
      t: "box", k: "def", title: "Parallel connection",
      body: [
        "Resistors are in parallel when the same voltage lies across all of them. The reciprocals of their resistances add up:",
        { t: "eq", id: "par", x: "1 / R_{eq} = 1 / R_{1} + 1 / R_{2} + … + 1 / R_{n}" },
        "For two resistors this gives the *product over sum*:",
        { t: "eq", id: "two", x: "R_{eq} = R_{1}R_{2} / (R_{1} + R_{2})" },
      ],
      gloss: [
        ["parallel connection", "resistors joined at both ends so that one voltage lies across all of them"],
        ["current divider", "a parallel group in which the current splits in inverse proportion to the resistances"],
        ["voltage divider", "a series chain in which the voltage splits in proportion to the resistances"],
      ],
    },
    "Every extra path lets more current flow, so the equivalent resistance of a parallel group is always *smaller* than its smallest resistor. @tab:compare puts the two connections side by side.",
    {
      t: "table", id: "compare", cap: "Series and parallel connections compared",
      head: ["", "Series", "Parallel"], widths: [2.4, 3.3, 3.3], align: "lll",
      rows: [
        [{ x: "Shared quantity", bold: true }, "current $I$", "voltage $V$"],
        [{ x: "Equivalent resistance", bold: true }, "$R_{eq}$ = $R_{1}$ + $R_{2}$ + …", "1/$R_{eq}$ = 1/$R_{1}$ + 1/$R_{2}$ + …"],
        [{ x: "Compared with the parts", bold: true }, "larger than the largest", "smaller than the smallest"],
        [{ x: "Adding a resistor", bold: true }, "$R_{eq}$ grows", "$R_{eq}$ falls"],
        [{ x: "What splits", bold: true }, "the voltage", "the current"],
      ],
    },
    {
      t: "ex", id: "par", lo: "par", title: "Two resistors in parallel",
      given: "$R_{1}$ = 6 Ω and $R_{2}$ = 3 Ω in parallel on a $V$ = 12 V source, as in @fig:basic (b).",
      find: "the equivalent resistance, the current in each resistor and the total current.",
      assume: "ideal source and wires without resistance.",
      sol: [
        "By @eq:two, $R_{eq}$ = 6 · 3 / (6 + 3) = 18 / 9 = 2 Ω.",
        "Both resistors see 12 V: $I_{1}$ = 12 / 6 = 2 A and $I_{2}$ = 12 / 3 = 4 A.",
        "The total current is the sum, $I$ = 2 + 4 = 6 A.",
      ],
      check: "$V$ / $R_{eq}$ = 12 / 2 = 6 A, the same total ✓. 2 Ω is smaller than the smallest resistor, 3 Ω ✓.",
    },
    "The most common slip with @eq:par comes at the very last step.",
    {
      t: "box", k: "mistake", title: "Forgetting to invert",
      body: ["@eq:par gives 1/$R_{eq}$, not $R_{eq}$. For 6 Ω and 3 Ω, 1/6 + 1/3 = 1/2, so $R_{eq}$ = 2 Ω, not 0.5 Ω. If your parallel result is not smaller than the smallest resistor, you have forgotten to invert."],
    },
    "Equal resistors in parallel give a result worth remembering.",
    {
      t: "qc", id: "p1", lo: "par",
      body: ["Show that $n$ equal resistors $R$ in parallel have $R_{eq}$ = $R$ / $n$, and use it for four 100 Ω resistors."],
      ans: "1/R_{eq} = n · (1/R) = n/R, so R_{eq} = R/n. Four 100 Ω resistors: 25 Ω.",
    },

    // ------------------------------------------------------------------ 1.3
    { t: "h2", id: "net", x: "Series–parallel networks" },
    "Most networks mix both connections. They are reduced from the inside out:",
    {
      t: "ol", items: [
        "Find a group of resistors that is purely in series or purely in parallel.",
        "Replace the group by its equivalent resistance and redraw the network.",
        "Repeat until one resistance is left, then find the total current.",
        "Work back outwards: use the shared current or voltage of each group to find every current and voltage.",
      ],
    },
    "@fig:net shows a network that needs two steps.",
    { t: "fig", id: "net", file: "ch1_net", cap: "A series–parallel network: $R_{1}$ in series with the parallel pair $R_{2}$ and $R_{3}$." },
    {
      t: "ex", id: "net", lo: "net", title: "Reducing a network",
      given: "the network of @fig:net with $R_{1}$ = 4 Ω, $R_{2}$ = 12 Ω, $R_{3}$ = 6 Ω and $V$ = 24 V.",
      find: "the equivalent resistance and the current through each resistor.",
      assume: "ideal source and wires without resistance.",
      sol: [
        "$R_{2}$ and $R_{3}$ are in parallel: 12 · 6 / (12 + 6) = 72 / 18 = 4 Ω.",
        "This 4 Ω is in series with $R_{1}$: $R_{eq}$ = 4 + 4 = 8 Ω, so $I$ = 24 / 8 = 3 A flows through $R_{1}$.",
        "The parallel pair gets $V_{p}$ = 3 · 4 = 12 V, so $I_{2}$ = 12 / 12 = 1 A and $I_{3}$ = 12 / 6 = 2 A.",
      ],
      check: "$I_{2}$ + $I_{3}$ = 3 A = $I$ ✓, and $V_{1}$ + $V_{p}$ = 12 + 12 = 24 V ✓.",
    },
    "The two rules are short enough to write as code. @lst:req computes the three equivalent resistances of this chapter, and prints `12`, `2.0` and `8.0`.",
    { t: "code", id: "req", cap: "Equivalent resistance in Python (verify/ch1/req.py)", lines: src("ch1/req.py") },

    // ------------------------------------------------------------------ review
    {
      t: "key",
      items: [
        "Series: one current, $R_{eq}$ = $R_{1}$ + $R_{2}$ + …, and the voltage splits in proportion to $R$.",
        "Parallel: one voltage, 1/$R_{eq}$ = 1/$R_{1}$ + 1/$R_{2}$ + …, and the current splits in inverse proportion to $R$.",
        "A parallel result is always smaller than the smallest resistor: if it is not, invert.",
        "Reduce a network from the inside out, then work back outwards for the currents.",
      ],
    },
    "@fig:map connects the ideas of the chapter.",
    { t: "fig", id: "map", file: "ch1_map", cap: "Concept map of Chapter 1." },

    // ------------------------------------------------------------------ exercises
    { t: "h2", x: "Exercises", plain: true },
    {
      t: "exercises",
      items: [
        { lvl: 1, lo: "series", x: "Resistors of 5 Ω, 10 Ω and 15 Ω are in series on 12 V. Calculate the equivalent resistance, the current and the voltage across the 10 Ω resistor.",
          ans: "R_{eq} = 30 Ω; I = 12 / 30 = 0.4 A; V = 0.4 · 10 = 4 V." },
        { lvl: 1, lo: "par", x: "Calculate the equivalent resistance of 20 Ω and 30 Ω in parallel.",
          ans: "20 · 30 / (20 + 30) = 600 / 50 = 12 Ω." },
        { lvl: 1, lo: "par", x: "Four 8 Ω resistors are connected in parallel. What is their equivalent resistance?",
          ans: "8 / 4 = 2 Ω." },
        { lvl: 2, lo: "par", x: "A 10 Ω and a 15 Ω resistor are in parallel on 6 V.",
          parts: ["Calculate the current in each resistor and the total current.", "Calculate the equivalent resistance in two ways and check that they agree."],
          ans: "(a) 6/10 = 0.6 A and 6/15 = 0.4 A; total 1.0 A. (b) 10 · 15 / 25 = 6 Ω, and V / I = 6 / 1.0 = 6 Ω." },
        { lvl: 2, lo: "net", x: "A 2 Ω resistor, a parallel pair of 6 Ω and 3 Ω, and a 1 Ω resistor are connected in series on 10 V. Find the equivalent resistance, the total current and the current in the 6 Ω resistor.",
          ans: "6 ∥ 3 = 2 Ω; R_{eq} = 2 + 2 + 1 = 5 Ω; I = 2 A; the pair gets 2 · 2 = 4 V, so 4 / 6 = 0.67 A flows in the 6 Ω resistor (1.33 A in the 3 Ω)." },
        { lvl: 3, lo: "net, par", x: "You have only 10 Ω resistors. What is the smallest number of them that gives exactly 15 Ω? Show that fewer cannot work.",
          ans: "Three: 10 + (10 ∥ 10) = 10 + 5 = 15 Ω. One resistor gives only 10 Ω; two give 20 Ω (series) or 5 Ω (parallel). None is 15 Ω." },
      ],
    },
    { t: "selfcheck" },
  ],
};
