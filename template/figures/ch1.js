// Chapter 1 figures (sample): series and parallel circuits, a series–parallel network, concept map.
// Each export is one figure: name -> () => SVG string. Use only the palette in lib/svg.js; max width 566 px.
const { C, doc, text, line, path, conceptMap } = require("../lib/svg");

// ------------------------------------------------------------------ circuit helpers
const wire = (x1, y1, x2, y2) => line(x1, y1, x2, y2, { color: "text", sw: 1.6 });
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${C.text}"/>`;

// zigzag resistor between two points on a horizontal (dir "h") or vertical (dir "v") wire
function resistor(x1, y1, x2, y2, dir = "h") {
  const L = 40, n = 6, amp = 7;
  const along = dir === "h" ? (x1 + x2) / 2 - L / 2 : (y1 + y2) / 2 - L / 2;
  const pt = (s, off) => (dir === "h" ? `${s},${y1 + off}` : `${x1 + off},${s}`);
  let d = `M${x1},${y1} L${pt(along, 0)}`;
  for (let i = 0; i < n; i++) d += ` L${pt(along + ((2 * i + 1) * L) / (2 * n), i % 2 ? amp : -amp)}`;
  d += ` L${pt(along + L, 0)} L${x2},${y2}`;
  return path(d, { color: "primary", sw: 1.8 });
}

// battery on a vertical wire from y1 (top, + side) to y2
function battery(x, y1, y2) {
  const m = (y1 + y2) / 2;
  return wire(x, y1, x, m - 5) + wire(x, m + 5, x, y2) +
    line(x - 16, m - 5, x + 16, m - 5, { color: "text", sw: 1.8 }) +
    line(x - 8, m + 5, x + 8, m + 5, { color: "text", sw: 4 }) +
    text(x + 22, m - 12, "+", { size: 13, fill: C.text });
}

const label = (x, y, s, o = {}) => text(x, y, s, { size: 13, fill: C.primary, weight: "bold", ...o });
const current = (x1, y1, x2, y2, s, lx, ly) => line(x1, y1, x2, y2, { color: "accent", arrow: true, sw: 1.6 }) + text(lx, ly, s, { size: 13, fill: C.accent, italic: true, weight: "bold" });

// ------------------------------------------------------------------ (a) series, (b) parallel
function ch1_basic() {
  const W = 560, H = 250;
  let s = "";
  // (a) series loop: battery left, three resistors on the top wire
  const L = 40, R = 260, T = 60, B = 200;
  s += battery(L, T, B) + wire(L, B, R, B) + wire(R, T, R, B);
  s += resistor(L, T, 110, T) + resistor(110, T, 185, T) + resistor(185, T, R, T);
  s += label(85, T - 22, "R₁") + label(150, T - 22, "R₂") + label(222, T - 22, "R₃");
  s += text(L - 22, (T + B) / 2, "V", { size: 14, italic: true, weight: "bold" });
  s += current(170, B - 14, 130, B - 14, "I", 150, B - 28);
  s += text(150, 236, "(a) series: one current", { size: 13, fill: C.grey, italic: true });
  // (b) parallel: battery left, two resistors between the rails
  const L2 = 320, X1 = 420, X2 = 510;
  s += battery(L2, T, B) + wire(L2, T, X2, T) + wire(L2, B, X2, B);
  s += resistor(X1, T, X1, B, "v") + resistor(X2, T, X2, B, "v");
  s += dot(X1, T) + dot(X1, B);
  s += label(X1 - 26, (T + B) / 2, "R₁") + label(X2 - 26, (T + B) / 2, "R₂");
  s += text(L2 - 22, (T + B) / 2, "V", { size: 14, italic: true, weight: "bold" });
  s += current(X1 + 12, T + 22, X1 + 12, T + 46, "I₁", X1 + 26, T + 34) + current(X2 + 12, T + 22, X2 + 12, T + 46, "I₂", X2 + 26, T + 34);
  s += text(420, 236, "(b) parallel: one voltage", { size: 13, fill: C.grey, italic: true });
  return doc(W, H, s);
}

// ------------------------------------------------------------------ R1 in series with R2 ∥ R3 (Example 1.3)
function ch1_net() {
  const W = 480, H = 240, L = 60, T = 50, B = 200, X2 = 300, X3 = 400;
  let s = battery(L, T, B) + wire(L, B, X3, B) + wire(X2, T, X3, T);
  s += resistor(L, T, X2, T);
  s += resistor(X2, T, X2, B, "v") + resistor(X3, T, X3, B, "v");
  s += dot(X2, T) + dot(X2, B);
  s += label(180, T - 22, "R₁ = 4 Ω");
  s += label(X2 - 48, (T + B) / 2, "R₂ = 12 Ω") + label(X3 + 44, (T + B) / 2, "R₃ = 6 Ω");
  s += text(L - 22, (T + B) / 2, "24 V", { size: 13, weight: "bold", anchor: "end" });
  s += current(110, T + 16, 150, T + 16, "I", 130, T + 30);
  return doc(W, H, s);
}

// ------------------------------------------------------------------ concept map
function ch1_map() {
  const nodes = [
    { id: "net", x: 270, y: 36, w: 220, h: 40, label: ["Series–parallel network"], kind: "solid" },
    { id: "ser", x: 130, y: 126, w: 180, h: 48, label: ["Series", "one current I"] },
    { id: "par", x: 410, y: 126, w: 180, h: 48, label: ["Parallel", "one voltage V"] },
    { id: "rs", x: 130, y: 216, w: 200, h: 40, label: ["Req = R₁ + R₂ + …"], kind: "accent" },
    { id: "rp", x: 410, y: 216, w: 220, h: 40, label: ["1/Req = 1/R₁ + 1/R₂ + …"], kind: "accent" },
    { id: "vd", x: 130, y: 300, w: 180, h: 40, label: ["voltage divider"], kind: "soft" },
    { id: "cd", x: 410, y: 300, w: 180, h: 40, label: ["current divider"], kind: "soft" },
  ];
  const edges = [
    ["net", "ser", "contains"], ["net", "par", "contains"],
    ["ser", "rs", "gives"], ["par", "rp", "gives"],
    ["rs", "vd", "splits V"], ["rp", "cd", "splits I"],
  ];
  return conceptMap(540, 330, nodes, edges);
}

module.exports = { ch1_basic, ch1_net, ch1_map };
