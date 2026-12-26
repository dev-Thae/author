// Minimal SVG drawing helpers that only use the book palette.
const C = {
  primary: "#1F3A5F",
  accent: "#2A7F9E",
  text: "#222222",
  grey: "#6B7280",
  light: "#E5E7EB",
  white: "#FFFFFF",
};
const FONT = "Calibri, Carlito, 'Liberation Sans', Arial, sans-serif";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function doc(w, h, body) {
  const markers = ["primary", "accent", "grey", "text"].map((k) =>
    `<marker id="arr-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    `<path d="M0,0 L10,5 L0,10 z" fill="${C[k]}"/></marker>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${FONT}">` +
    `<defs>${markers}</defs><rect x="0" y="0" width="${w}" height="${h}" fill="${C.white}"/>${body}</svg>\n`;
}

function rect(x, y, w, h, o = {}) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 5}" fill="${o.fill || C.white}" ` +
    `stroke="${o.stroke || C.primary}" stroke-width="${o.sw ?? 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
}

function text(x, y, s, o = {}) {
  return `<text x="${x}" y="${y}" font-size="${o.size || 13}" fill="${o.fill || C.text}" text-anchor="${o.anchor || "middle"}"` +
    `${o.weight ? ` font-weight="${o.weight}"` : ""}${o.italic ? ` font-style="italic"` : ""}${o.family ? ` font-family="${o.family}"` : ""}` +
    ` dominant-baseline="${o.baseline || "middle"}"${o.rotate ? ` transform="rotate(${o.rotate} ${x} ${y})"` : ""}>${esc(s)}</text>`;
}

// multi-line text centred on (x, y)
function lines(x, y, arr, o = {}) {
  const lh = o.lh || (o.size || 13) * 1.25;
  const y0 = y - ((arr.length - 1) * lh) / 2;
  return arr.map((s, i) => text(x, y0 + i * lh, s, { ...o, weight: i === 0 ? o.weight : o.weight2 })).join("");
}

function line(x1, y1, x2, y2, o = {}) {
  const color = o.color || "grey";
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C[color] || color}" stroke-width="${o.sw ?? 1.5}"` +
    `${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.arrow ? ` marker-end="url(#arr-${color})"` : ""}` +
    `${o.arrow === "both" ? ` marker-start="url(#arr-${color})"` : ""}/>`;
}

function path(dd, o = {}) {
  const color = o.color || "primary";
  return `<path d="${dd}" fill="${o.fill || "none"}" stroke="${C[color] || color}" stroke-width="${o.sw ?? 1.5}"` +
    `${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.arrow ? ` marker-end="url(#arr-${color})"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
}

function circle(cx, cy, r, o = {}) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${o.fill || C.white}" stroke="${o.stroke || C.primary}" stroke-width="${o.sw ?? 1.5}"/>`;
}

// A box with centred (multi-line) label. kind: "primary" | "accent" | "soft"
function node(cx, cy, w, h, label, kind = "primary", o = {}) {
  const style = {
    primary: { fill: C.white, stroke: C.primary, tc: C.primary },
    accent: { fill: C.white, stroke: C.accent, tc: C.accent },
    solid: { fill: C.primary, stroke: C.primary, tc: C.white },
    solidAccent: { fill: C.accent, stroke: C.accent, tc: C.white },
    soft: { fill: C.light, stroke: C.grey, tc: C.text },
  }[kind];
  const arr = Array.isArray(label) ? label : [label];
  return rect(cx - w / 2, cy - h / 2, w, h, { fill: style.fill, stroke: style.stroke, rx: o.rx ?? 6 }) +
    lines(cx, cy, arr, { size: o.size || 13, fill: style.tc, weight: o.weight || "bold", weight2: "normal" });
}

// Arrow between two boxes given centres and half sizes; stops at the box borders.
function connect(a, b, o = {}) {
  const [ax, ay, aw, ah] = a, [bx, by, bw, bh] = b;
  const clip = (cx, cy, hw, hh, dx, dy) => {
    const tx = dx === 0 ? Infinity : hw / Math.abs(dx);
    const ty = dy === 0 ? Infinity : hh / Math.abs(dy);
    const t = Math.min(tx, ty);
    return [cx + dx * t, cy + dy * t];
  };
  const dx = bx - ax, dy = by - ay;
  const [x1, y1] = clip(ax, ay, aw / 2 + 2, ah / 2 + 2, dx, dy);
  const [x2, y2] = clip(bx, by, bw / 2 + 4, bh / 2 + 4, -dx, -dy);
  let s = line(x1, y1, x2, y2, { color: o.color || "grey", arrow: o.arrow ?? true, sw: o.sw, dash: o.dash });
  if (o.label) {
    const mx = (x1 + x2) / 2 + (o.lx || 0), my = (y1 + y2) / 2 + (o.ly || 0);
    const w = o.label.length * 6.2 + 10;
    s += `<rect x="${mx - w / 2}" y="${my - 9}" width="${w}" height="18" fill="${C.white}"/>` +
      text(mx, my, o.label, { size: 12, fill: C.grey, italic: true });
  }
  return s;
}

// Concept map: nodes {id, x, y, w, h, label[], kind}, edges [from, to, label, opts]
function conceptMap(w, h, nodes, edges) {
  const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
  let s = "";
  for (const [f, t, label, o = {}] of edges) {
    const A = by[f], B = by[t];
    s += connect([A.x, A.y, A.w, A.h], [B.x, B.y, B.w, B.h], { label, ...o });
  }
  for (const n of nodes) s += node(n.x, n.y, n.w, n.h, n.label, n.kind || "primary", { size: n.size || 13 });
  return doc(w, h, s);
}

module.exports = { C, FONT, doc, rect, text, lines, line, path, circle, node, connect, conceptMap, esc };
