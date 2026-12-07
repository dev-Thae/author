// Coordinate-plane helpers for the figures (palette only). A plane maps data coordinates to SVG pixels.
const { C, text, line } = require("./svg");

// plane({x, y, w, h, xr: [min, max], yr: [min, max]}) -> { X, Y, P, grid(), axes() }
function plane({ x, y, w, h, xr, yr }) {
  const X = (v) => x + ((v - xr[0]) / (xr[1] - xr[0])) * w;
  const Y = (v) => y + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
  const P = (pt) => [X(pt[0]), Y(pt[1])];
  return {
    X, Y, P,
    // light grid on integer steps
    grid(step = 1) {
      let s = "";
      for (let v = Math.ceil(xr[0]); v <= xr[1]; v += step) s += line(X(v), Y(yr[0]), X(v), Y(yr[1]), { color: "light", sw: 1 });
      for (let v = Math.ceil(yr[0]); v <= yr[1]; v += step) s += line(X(xr[0]), Y(v), X(xr[1]), Y(v), { color: "light", sw: 1 });
      return s;
    },
    // axes through 0 (or the lower edge) with tick labels every `tick` units
    axes(tick = 1, o = {}) {
      const x0 = xr[0] <= 0 && xr[1] >= 0 ? 0 : xr[0];
      const y0 = yr[0] <= 0 && yr[1] >= 0 ? 0 : yr[0];
      let s = line(X(xr[0]), Y(y0), X(xr[1]) + 8, Y(y0), { color: "grey", arrow: true, sw: 1.2 });
      s += line(X(x0), Y(yr[0]), X(x0), Y(yr[1]) - 8, { color: "grey", arrow: true, sw: 1.2 });
      if (o.labels !== false) {
        for (let v = Math.ceil(xr[0] / tick) * tick; v <= xr[1]; v += tick) if (v !== 0) s += text(X(v), Y(y0) + 13, String(v), { size: 11, fill: C.grey });
        for (let v = Math.ceil(yr[0] / tick) * tick; v <= yr[1]; v += tick) if (v !== 0) s += text(X(x0) - 9, Y(v), String(v), { size: 11, fill: C.grey, anchor: "end" });
        s += text(X(x0) - 8, Y(y0) + 12, "0", { size: 11, fill: C.grey, anchor: "end" });
      }
      return s;
    },
  };
}

// a dot with an optional label; o.side: "r" | "l" | "t" | "b"
function dot(x, y, label, o = {}) {
  const r = o.r || 4.5, color = o.color || C.primary;
  let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.hollow ? C.white : color}" stroke="${color}" stroke-width="1.6"/>`;
  if (label) {
    const side = o.side || "r", gap = r + 4;
    const [tx, ty, anchor] = { r: [x + gap, y, "start"], l: [x - gap, y, "end"], t: [x, y - gap - 5, "middle"], b: [x, y + gap + 7, "middle"] }[side];
    s += text(tx + (o.dx || 0), ty + (o.dy || 0), label, { size: o.size || 13, anchor, fill: o.tc || C.text, weight: o.weight, italic: o.italic });
  }
  return s;
}

// arrow from (x1, y1) to (x2, y2) in a palette colour name
function arrow(x1, y1, x2, y2, color = "primary", o = {}) {
  return line(x1, y1, x2, y2, { color, arrow: true, sw: o.sw ?? 2, dash: o.dash });
}

// circular arc of radius r around (cx, cy) from angle a1 to a2 (degrees, counter-clockwise, y up)
function arc(cx, cy, r, a1, a2, color = C.accent, sw = 1.5) {
  const rad = (a) => (a * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(a1)), y1 = cy - r * Math.sin(rad(a1));
  const x2 = cx + r * Math.cos(rad(a2)), y2 = cy - r * Math.sin(rad(a2));
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return `<path d="M ${x1} ${y1} A ${r} ${r} 0 ${large} 0 ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="${sw}"/>`;
}

// a five-pointed star (the query) centred on (x, y)
function star(x, y, r = 9, color = C.accent) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.42 : r;
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${color}" stroke="${C.white}" stroke-width="1"/>`;
}

module.exports = { plane, dot, arrow, arc, star };
