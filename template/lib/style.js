// Design system constants — change the look of the whole book here.
// Units: DXA/twips (1 cm = 567), half-points for font sizes.

const PAGE = {
  width: 11906,          // A4
  height: 16838,
  margin: 1418,          // 2.5 cm
};
PAGE.textWidth = PAGE.width - 2 * PAGE.margin; // 9070

const COLOR = {
  primary: "1F3A5F",
  accent: "2A7F9E",
  text: "222222",
  grey: "6B7280",
  lightGrey: "E5E7EB",
  white: "FFFFFF",
};

const FONT = {
  body: "Calibri",
  math: "Cambria Math",
  code: "Consolas",
};

// Sizes in half-points
const SIZE = {
  body: 22,      // 11 pt
  h1: 44,        // 22 pt
  h2: 30,        // 15 pt
  h3: 24,        // 12 pt
  caption: 19,   // 9.5 pt
  tag: 18,       // 9 pt
  code: 19,      // 9.5 pt
  chapterLabel: 24,
  header: 18,
};

// Callout signal system (docs/writing-standard.md, "Callouts"). Each type always means the same thing:
// never add a type ad hoc.
const CALLOUTS = {
  think:    { icon: "?", label: "Think",          fill: "FFF4CC", accent: "B7791F" },
  def:      { icon: "i", label: "Definition",     fill: "E8F0FA", accent: "2E5C8A" },
  key:      { icon: "✓", label: "Key Idea",       fill: "E6F4EA", accent: "2E7D32" },
  mistake:  { icon: "!", label: "Common Mistake", fill: "FDECEA", accent: "C62828" },
  example:  { icon: "▶", label: "Example",        fill: "F3F4F6", accent: "455A64" },
  practice: { icon: "✎", label: "Practice",       fill: "F3E8FA", accent: "6A1B9A" },
  outcomes: { icon: "◎", label: "Outcomes",       fill: "EEF2F7", accent: "1F3A5F" },
};

const LEVEL_DOTS = { 1: "●", 2: "●●", 3: "●●●" };

// Figures: SVGs are drawn at 1 px = 1/96 in, so a 560 px wide SVG is ~14.8 cm.
const FIG_MAX_PX = 566; // 15 cm

module.exports = { PAGE, COLOR, FONT, SIZE, CALLOUTS, LEVEL_DOTS, FIG_MAX_PX };
