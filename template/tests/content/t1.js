// Self-test 1 — Resistor networks (sample). Every number is checked in tests/verify/t1_check.py.
// Spec format: docs/tests.md. Book references name their chapter: @sec:1/series, @ex:1/net, LO "1/par".
module.exports = {
  kind: "test", n: 1, chapters: [1],
  file: "Test_1_Resistor_Networks",
  label: "Self-test 1", title: "Resistor Networks", short: "Resistor networks",
  minutes: 30,
  intro: "This test covers Chapter 1 of the study book: series and parallel resistors and series–parallel networks. Take it after you have done the chapter's exercises.",
  parts: [
    {
      title: "Part A — Short questions", note: "3 questions × 10 points · about 10 minutes",
      qs: [
        {
          pts: 10, lo: "1/series", topic: "Current in a series circuit",
          x: "Resistors of 1 Ω, 2 Ω and 3 Ω are in series on a 12 V source. What is the current?",
          opts: ["1 A", "2 A", "6 A", "12 A"],
          ans: {
            key: "**(B)** 2 A",
            work: ["R_{eq} = 1 + 2 + 3 = 6 Ω, so I = 12 / 6 = 2 A."],
            marks: "10 points for (B).",
            review: "@sec:1/series, @ex:1/series",
          },
        },
        {
          pts: 10, lo: "1/par", topic: "Two resistors in parallel",
          x: "What is the equivalent resistance of 12 Ω and 4 Ω in parallel?",
          opts: ["3 Ω", "8 Ω", "16 Ω", "48 Ω"],
          ans: {
            key: "**(A)** 3 Ω",
            work: ["Product over sum: 12 · 4 / (12 + 4) = 48 / 16 = 3 Ω, smaller than the smaller resistor, as it must be."],
            marks: "10 points for (A).",
            review: "@sec:1/par, @ex:1/par",
          },
        },
        {
          pts: 10, lo: "1/par", topic: "Reading code",
          x: "What does this program print?",
          body: [{ t: "code", src: "t1/q3.py" }],
          parts: [["the first line", 5], ["the second line", 5]],
          ans: {
            key: "10.0 and 30.0",
            work: [
              "Three equal 30 Ω resistors in parallel give 30 / 3 = 10 Ω. 30 ∥ 60 = 1800 / 90 = 20 Ω, plus 10 Ω in series gives 30 Ω. Python prints floats from `/`:",
              { t: "out", key: "t1_q3" },
            ],
            marks: "5 points per line; 3 points for 10 or 30 without the `.0`.",
            review: "@sec:1/par, @lst:1/req",
          },
        },
      ],
    },
    {
      title: "Part B — Problems", note: "2 problems × 35 points · about 20 minutes",
      qs: [
        {
          pts: 35, lo: "1/net", topic: "Reducing a network",
          x: "A 6 Ω resistor is in series with a parallel pair of 4 Ω and 12 Ω, on an 18 V source.",
          parts: [["Calculate the equivalent resistance.", 10], ["Calculate the total current.", 10], ["Calculate the current in each resistor of the parallel pair.", 15]],
          ans: {
            key: "(a) 9 Ω (b) 2 A (c) 1.5 A and 0.5 A",
            work: [
              "(a) 4 ∥ 12 = 48 / 16 = 3 Ω; R_{eq} = 6 + 3 = 9 Ω.",
              "(b) I = 18 / 9 = 2 A.",
              "(c) The pair gets 2 · 3 = 6 V: 6 / 4 = 1.5 A and 6 / 12 = 0.5 A. Check: 1.5 + 0.5 = 2 A ✓.",
            ],
            marks: "(a) 5 for the parallel pair, 5 for the sum. (b) 10. (c) 5 for the pair's voltage, 5 per current.",
            review: "@sec:1/net, @ex:1/net",
          },
        },
        {
          pts: 35, lo: "1/series, 1/par", topic: "A loaded voltage divider",
          x: "Two resistors $R_{1}$ and $R_{2}$ in series, 900 Ω in total, take 3 V across $R_{2}$ from a 9 V source.",
          parts: [["Calculate $R_{1}$ and $R_{2}$.", 15], ["A 300 Ω load is connected in parallel with $R_{2}$. Calculate the voltage across the load.", 20]],
          ans: {
            key: "(a) R_{1} = 600 Ω, R_{2} = 300 Ω (b) 1.8 V",
            work: [
              "(a) The current is 9 / 900 = 0.01 A, so R_{2} = 3 / 0.01 = 300 Ω and R_{1} = 900 − 300 = 600 Ω.",
              "(b) 300 ∥ 300 = 150 Ω; R_{eq} = 600 + 150 = 750 Ω; I = 9 / 750 = 0.012 A; the load gets 0.012 · 150 = 1.8 V. The load pulls the voltage down from 3 V.",
            ],
            marks: "(a) 5 for the current, 5 per resistor. (b) 5 for the parallel value, 5 for R_{eq}, 5 for I, 5 for the voltage.",
            review: "@sec:1/series, @sec:1/par, @ex:1/net",
          },
        },
      ],
    },
  ],
};
