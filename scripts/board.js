// Draws the circuit board that is the home page: places the parts, routes a track
// for every net and writes an SVG. There is a wide board and a tall one for phones.
// Run "npm run board" after changing it. All sizes are in millimetres.
import fs from "node:fs";
import site from "../content.js";

const TALL = process.argv[2] === "tall";
const [W, H] = TALL ? [64, 141] : [144, 80];
const GRID = 0.25, S = 10;
const OUT = `src/board-${TALL ? "tall" : "wide"}.svg`;

// Parts that open something. The rest are tools, which light up what they connect to.
const LINKS = {
  work: ["#work", "Selected work"], projects: ["#projects", "GitHub projects"], experience: ["#experience", "Experience"],
  skills: ["#skills", "Skills"],
  github: [site.github, "GitHub"], linkedin: [site.linkedin, "LinkedIn"]
};

const pads = [];   // { x, y, w, h, net, kind, part }
const nets = {};   // name -> { pads, from, to, width }
const under = [], over = [], silk = [];
const n = v => String(Math.round(v * S * 10) / 10);

/* ---------- Lettering: single-stroke, like a real silkscreen ---------- */

const G = {
  A: "0 6 0 2 2 0 4 2 4 6|0 4 4 4", B: "0 0 0 6 3 6 4 5 4 4 3 3 0 3|0 0 3 0 4 1 4 2 3 3", C: "4 1 3 0 1 0 0 1 0 5 1 6 3 6 4 5",
  D: "0 0 0 6 2 6 4 4 4 2 2 0 0 0", E: "4 0 0 0 0 6 4 6|0 3 3 3", F: "4 0 0 0 0 6|0 3 3 3", G: "4 1 3 0 1 0 0 1 0 5 1 6 3 6 4 5 4 3 2 3",
  H: "0 0 0 6|4 0 4 6|0 3 4 3", I: "1 0 3 0|2 0 2 6|1 6 3 6", J: "4 0 4 5 3 6 1 6 0 5", K: "0 0 0 6|4 0 0 4|1.5 2.5 4 6", L: "0 0 0 6 4 6",
  M: "0 6 0 0 2 3 4 0 4 6", N: "0 6 0 0 4 6 4 0", O: "1 0 3 0 4 1 4 5 3 6 1 6 0 5 0 1 1 0", P: "0 6 0 0 3 0 4 1 4 2 3 3 0 3",
  Q: "1 0 3 0 4 1 4 5 3 6 1 6 0 5 0 1 1 0|2.5 4.5 4 6", R: "0 6 0 0 3 0 4 1 4 2 3 3 0 3|2 3 4 6", S: "4 1 3 0 1 0 0 1 0 2 1 3 3 3 4 4 4 5 3 6 1 6 0 5",
  T: "0 0 4 0|2 0 2 6", U: "0 0 0 5 1 6 3 6 4 5 4 0", V: "0 0 2 6 4 0", W: "0 0 1 6 2 3 3 6 4 0", X: "0 0 4 6|4 0 0 6", Y: "0 0 2 3 4 0|2 3 2 6",
  Z: "0 0 4 0 0 6 4 6", 0: "1 0 3 0 4 1 4 5 3 6 1 6 0 5 0 1 1 0", 1: "1 1 2 0 2 6|1 6 3 6", 2: "0 1 1 0 3 0 4 1 4 2 0 6 4 6", 3: "0 0 4 0 2 2 3 2 4 3 4 5 3 6 1 6 0 5",
  4: "3 6 3 0 0 4 4 4", 5: "4 0 0 0 0 2 3 2 4 3 4 5 3 6 1 6 0 5", 6: "3 0 1 0 0 2 0 5 1 6 3 6 4 5 4 4 3 3 0 3", 7: "0 0 4 0 1 6",
  8: "1 0 3 0 4 1 4 2 3 3 1 3 0 4 0 5 1 6 3 6 4 5 4 4 3 3|1 3 0 2 0 1 1 0", 9: "1 6 3 6 4 4 4 1 3 0 1 0 0 1 0 2 1 3 4 3",
  "-": "1 3 3 3", ".": "2 5.8 2 6", "+": "0.5 3 3.5 3|2 1.5 2 4.5", "/": "0 6 4 0"
};

// Path for text of a given height, anchored start, middle or end, turned 0 or 90 degrees
function text(str, x, y, size, anchor = "middle", turn = false) {
  const u = size / 6, adv = 5.6 * u, total = str.length * adv - 1.6 * u;
  let cx = anchor === "middle" ? -total / 2 : anchor === "end" ? -total : 0;
  let d = "";
  for (const ch of str) {
    for (const line of (G[ch] || "").split("|")) {
      const v = line.split(" ").map(Number);
      for (let i = 0; i + 1 < v.length; i += 2) {
        const a = cx + v[i] * u, b = (v[i + 1] - 3) * u;
        d += (i ? "L" : "M") + (turn ? n(x + b) + " " + n(y - a) : n(x + a) + " " + n(y + b));
      }
    }
    cx += adv;
  }
  return d;
}
const print = (...args) => silk.push(text(...args));

// Same uneven numbers every time, so a redraw only changes what was edited
let seed = 7;
const uneven = amount => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * amount; };

// One line of printed ink: soft corners, and no two letters quite alike
function ink(str, x, y, size, tilt = 0) {
  const u = size / 6, adv = 5.6 * u, total = str.length * adv - 1.6 * u;
  let d = "";
  [...str].forEach((ch, k) => {
    const left = -total / 2 + k * adv + uneven(0.12 * u), drop = uneven(0.16 * u);
    for (const line of (G[ch] || "").split("|")) {
      const v = line.split(" ").map(Number), at = [];
      for (let i = 0; i + 1 < v.length; i += 2) {
        const a = left + v[i] * u + uneven(0.09 * u), b = (v[i + 1] - 3) * u + drop + uneven(0.09 * u);
        at.push([x + a - b * tilt, y + b + a * tilt]);
      }
      at.forEach((p, i) => {
        const from = at[i - 1], to = at[i + 1];
        if (!from || !to) { d += (i ? "L" : "M") + n(p[0]) + " " + n(p[1]); return; }
        const near = q => { const len = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.5, 0.7 * u / len); return n(p[0] + (q[0] - p[0]) * t) + " " + n(p[1] + (q[1] - p[1]) * t); };
        d += `L${near(from)}Q${n(p[0])} ${n(p[1])} ${near(to)}`;
      });
    }
  });
  return d;
}

// Marking on a part: lines of nearly the same size, printed a little off square, with specks where the ink didn't take
function mark(lines, x, y, size, cls = "", tilt = uneven(0.014)) {
  const sizes = lines.map((_, i) => i ? size[1] : size[0]), pitch = size[1] * 1.6;
  const mid = y - (lines.length - 1) * pitch / 2, dx = uneven(0.12), dy = uneven(0.08);
  return lines.map((line, i) => {
    const across = x + dx - (mid - y + i * pitch) * tilt;
    const d = ink(line, across, mid + dy + i * pitch - (i ? 0 : (size[0] - size[1]) / 2), sizes[i], tilt);
    return `<path class="etch ${cls}" stroke-width="${(sizes[i] * 1.45 + uneven(0.08)).toFixed(2)}" d="${d}"/><path class="worn ${cls}" stroke-dashoffset="${Math.round(uneven(40))}" d="${d}"/>`;
  }).join("");
}
const rect = (x, y, w, h, cls, rx = 0) => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${n(rx)}"` : ""}/>`;
const outline = (x, y, w, h) => silk.push(`M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`);

// Larger silkscreen, drawn with a heavier line
const bold = (str, x, y, size, anchor) => `<path class="silk" style="stroke-width:${(size * 1.35).toFixed(1)}" d="${text(str, x, y, size, anchor)}"/>`;
const clear = [];   // no stitching vias through large lettering
function label(str, x, y, size, anchor = "middle") {
  over.push(bold(str, x, y, size, anchor));
  const w = str.length * 0.93 * size, left = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  for (let i = 0; i < w; i += 1) clear.push([left + i, y, size / 2 + 0.6]);
}

/* ---------- Nets ---------- */

function pad(x, y, w, h, net, kind = "smd", part = "") {
  const p = { x, y, w, h, net, kind, part };
  pads.push(p);
  if (net) (nets[net] ||= { pads: [] }).pads.push(p);
  return p;
}
let gnd = 0, auto = 0;
const ground = () => `gnd${gnd++}`;
const group = (id, content) => {
  const link = LINKS[id];
  over.push(link ? `<a class="part part--link" data-part="${id}" href="${link[0]}" aria-label="${link[1]}">${content}</a>`
    : id ? `<g class="part" data-part="${id}">${content}</g>` : content);
};

/* ---------- Parts ---------- */

// Chip with gull-wing legs along the top and bottom
function soic(ref, name, x, y, pins, netList, id, second, bodyH = 3.9, size = [1.05, 1.05]) {
  const lines = [name, ...second];
  const half = pins / 2, w = half * 1.25 + 0.1, legY = bodyH / 2 + 0.75;
  let legs = "";
  netList.forEach((net, i) => {
    const top = i >= half, k = top ? pins - 1 - i : i;
    const px = x - (half - 1) * 0.625 + k * 1.25, py = y + (top ? -legY : legY);
    pad(px, py, 0.6, 1.5, net, "smd", id);
    legs += rect(px - 0.2, top ? y - bodyH / 2 - 0.95 : y + bodyH / 2, 0.4, 0.95, "leg");
  });
  group(id, legs + rect(x - w / 2, y - bodyH / 2, w, bodyH, "chip", 0.15) +
    `<path class="dimple" d="M${n(x - w / 2)} ${n(y - 0.55)}a5.5 5.5 0 0 1 0 11z"/>` +
    mark(lines, x + 0.25, y, size.map(v => Math.min(v, (w - 1.3) / Math.max(...lines.map(l => l.length)) / 0.93)), LINKS[id] ? "bright" : ""));
  silk.push(`M${n(x - w / 2 - 0.35)} ${n(y - bodyH / 2)}v${n(bodyH)}M${n(x + w / 2 + 0.35)} ${n(y - bodyH / 2)}v${n(bodyH)}`);
  silk.push(`M${n(x - w / 2 - 0.35)} ${n(y + bodyH / 2 + 0.9)}l-6 5v-10z`);
  print(ref, x - w / 2 - 1.2, y, 1.05, "middle", true);
}

const JELLY = { r: "body-r", c: "body-c", led: "body-led" };
// Two-pad part. Leave net b empty to ground it.
function chip2(ref, x, y, a, b, turn = false, type = "c", value = "", side = -1, id = "") {
  const g = 0.8, pw = 0.85, ph = 0.95;
  const at = s => turn ? [x, y + s * g, ph, pw] : [x + s * g, y, pw, ph];
  pad(...at(-1), a); pad(...at(1), b || ground());
  const [bw, bh] = turn ? [0.85, 1.7] : [1.7, 0.85];
  let s = rect(x - bw / 2, y - bh / 2, bw, bh, "end", 0.08);
  s += turn ? rect(x - bw / 2, y - 0.5, bw, 1, JELLY[type]) : rect(x - 0.5, y - bh / 2, 1, bh, JELLY[type]);
  if (value) s += `<path class="etch" stroke-width="0.6" d="${text(value, x, y, 0.38, "middle", turn)}"/>`;
  if (type === "led") s += `<circle class="glow" cx="${n(x)}" cy="${n(y)}" r="3"/>`;
  group(id, s);
  if (turn) print(ref, x + side * 1.15, y, 0.85, "middle", true); else print(ref, x, y + side * 1.2, 0.85);
}

// Lit LED on the board beside a part that opens a section, with its resistor. The processor drives it.
let leds = 0;
function led(id, x, y, turn, rx, ry, rturn = turn, side = -1, rside = side) {
  const i = leds++, ref = `D${5 + i}`, at = s => turn ? [x, y + s * 1.6, 1.9, 1.1] : [x + s * 1.6, y, 1.1, 1.9];
  chip2(`R${12 + i}`, rx, ry, `dc:${4 + i}`, `led:${4 + i}`, rturn, "r", "471", rside);
  pad(...at(-1), `led:${4 + i}`); pad(...at(1), ground());
  const [w, h] = turn ? [2.7, 3.1] : [3.1, 2.7];
  over.push(`<a class="led" href="${LINKS[id][0]}" tabindex="-1" aria-hidden="true">` + rect(x - w / 2, y - h / 2, w, h, "body-led", 0.2) +
    `<path class="crease" d="M${n(x + w / 2 - 0.6)} ${n(y + h / 2)}l6 -6"/><circle class="lamp" cx="${n(x)}" cy="${n(y)}" r="10.5"/></a>`);
  if (!side) print(ref, x, y - 3.1, 0.95); else if (turn) print(ref, x + side * 2.1, y, 0.95, "middle", true); else print(ref, x + side * 3.4, y, 0.95);
}

// Pin header down the left or right edge, with a label inside each pin
function header(ref, x, y, labels, inward) {
  labels.forEach((label, i) => {
    const py = y + i * 2.5, power = /^(GND|3V3|5V)$/.test(label);
    const id = power ? "" : label.toLowerCase();
    const net = label === "GND" ? ground() : power ? "" : `${id}:skills`;
    pad(x, py, 1.7, 1.7, net, i ? "round" : "square", id);
    const d = text(label, x + inward * 1.5, py, 0.95, inward > 0 ? "start" : "end");
    if (id) group(id, `<path class="silk" d="${d}"/><rect class="hit" x="${n(inward > 0 ? x - 1.2 : x - 8)}" y="${n(py - 1.2)}" width="92" height="24"/>`);
    else silk.push(d);
  });
  outline(x - 1.25, y - 1.25, 2.5, (labels.length - 1) * 2.5 + 2.5);
  silk.push(`M${n(x - 1.25)} ${n(y + 1.25)}h25`);
  print(ref, x, y - 2.1, 1.05);
}

// Main processor. Its pins are handed out by direction, so tracks leave towards the part they reach.
const U1 = { ...(TALL ? { x: 32, y: 89, pins: 24 } : { x: 78, y: 48, pins: 27 }), body: 14 };
function processor() {
  const { x, y, pins, body } = U1, reach = body / 2 + 0.9, total = pins * 4;
  const wanted = Object.keys(nets).filter(k => /(^|:)skills(:|$)/.test(k) || k.startsWith("dc:")).map(name => {
    const p = nets[name].pads[0], dx = p.x - x, dy = p.y - y, m = Math.max(Math.abs(dx), Math.abs(dy));
    const u = dx / m, v = dy / m;   // walk clockwise from the top left corner
    const side = -v === 1 ? 0 : u === 1 ? 1 : v === 1 ? 2 : 3;
    return { name, at: (side + [(u + 1) / 2, (v + 1) / 2, (1 - u) / 2, (1 - v) / 2][side]) * pins };
  }).sort((a, b) => a.at - b.at);
  if (wanted.length > total) throw new Error(`The processor needs ${wanted.length} pins and has ${total}`);
  // Spread the pins that want the same place, keeping their order
  const blocks = [];
  wanted.forEach((w, i) => {
    blocks.push({ sum: w.at - i, count: 1 });
    while (blocks.length > 1 && blocks.at(-2).sum / blocks.at(-2).count > blocks.at(-1).sum / blocks.at(-1).count) {
      const last = blocks.pop(); blocks.at(-1).sum += last.sum; blocks.at(-1).count += last.count;
    }
  });
  const slots = {};
  let k = 0;
  for (const b of blocks) for (let i = 0; i < b.count; i++, k++) slots[Math.round(Math.min(Math.max(b.sum / b.count, 0), total - wanted.length)) + k] = wanted[k].name;

  let legs = "";
  for (let i = 0; i < total; i++) {
    const side = Math.floor(i / pins), along = (i % pins - (pins - 1) / 2) * 0.5, v = side % 2 === 1, s = side === 0 || side === 3 ? -1 : 1;
    const off = side > 1 ? -along : along;
    const px = v ? x + s * reach : x + off + 0.25, py = v ? y + off + 0.25 : y + s * reach;
    pad(px, py, v ? 1.4 : 0.3, v ? 0.3 : 1.4, slots[i] || "", "smd", "skills");
    legs += v ? rect(s < 0 ? px - 0.1 : px - 0.9, py - 0.11, 1, 0.22, "leg") : rect(px - 0.11, s < 0 ? py - 0.1 : py - 0.9, 0.22, 1, "leg");
  }
  const b = body / 2;
  group("skills", legs + `<path class="chip" d="M${n(x - b + 1)} ${n(y - b)}H${n(x + b)}V${n(y + b)}H${n(x - b)}V${n(y - b + 1)}z"/>` +
    `<circle class="dimple" cx="${n(x - b + 1.7)}" cy="${n(y - b + 1.7)}" r="6"/>` +
    mark(["SKILLS", "DEVOPS-100", "2652 A1"], x, y + 0.2, [1.7, 1.3], "bright"));
  const c = b + 0.1;
  for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1]]) silk.push(`M${n(x + sx * (c - 0.6))} ${n(y + sy * c)}H${n(x + sx * c)}V${n(y + sy * (c - 0.6))}`);
  silk.push(`M${n(x - 7.6)} ${n(y - 7.6)}l-7 0l0 -7z`);
  print("U1", x - 10, y - 8.4, 1.05);
}

/* ---------- Bigger parts ---------- */

const NC = "";
const link = (a, b, i) => `${a}:${b}:${i}`;
const many = (a, b, count, from = 0) => Array.from({ length: count }, (_, i) => link(a, b, i + from));

// Intro screen. The text on it is HTML, placed over the board by base.css.
function screen(x, y, w, h) {
  const pins = 8;
  for (let i = 0; i < pins; i++) pad(x + w / 2 + (i - 3.5) * 2.5, y + h - 1.4, 1.5, 1.5, i === 0 ? ground() : i === 1 ? "" : link("display", "skills", i), i ? "round" : "square");
  under.push(rect(x, y, w, h, "module", 0.8) + rect(x + 1.2, y + 1.2, w - 2.4, h - 4.4, "glass", 0.4));
  print("DS1", x + w - 2, y - 1.2, 1.05);
}

// Radio-style module under a metal can
function can(ref, x, y, w, h, side) {
  const count = Math.floor((w - 3) / 1.25);
  for (let i = 0; i < count; i++) {
    const px = x + w / 2 + (i - (count - 1) / 2) * 1.25;
    pad(px, y + h, 0.7, 1.3, i >= 2 && i < 8 ? link("work", "skills", i) : i % 5 ? NC : ground(), "smd", "work");
  }
  for (let i = 0; i < 7; i++) pad(side < 0 ? x : x + w, y + 3 + i * 1.25, 1.3, 0.7, i === 6 ? ground() : NC, "smd", "work");
  group("work", rect(x, y - 1.4, w, h + 1.6, "module", 0.2) + rect(x + 1, y - 0.6, w - 2, h - 0.4, "metal", 0.4) +
    mark(["WORK", "PLATFORM MODULE", "GCP/AWS/METAL"], x + w / 2, y + h / 2 - 0.4, [1.7, 1.2], "dark"));
  print(ref, x + 1.4, y - 2.5, 1.05);
}

// Memory card socket with the card pushed in from the top
function socket(ref, x, y, w, h) {
  for (let i = 0; i < 8; i++) pad(x + w / 2 + (i - 3.5) * 1.1, y + h + 0.5, 0.7, 1.4, i === 2 ? ground() : i < 7 ? link("projects", "skills", i) : NC, "smd", "projects");
  for (const px of [x - 0.3, x + w + 0.3]) for (const py of [y + 2, y + h - 1.5]) pad(px, py, 1.2, 1.6, ground(), "smd", "projects");
  group("projects", rect(x + 1.8, y - 2.6, w - 3.6, 6, "chip", 0.5) + rect(x, y, w, h, "metal", 0.3) +
    `<path class="crease" d="M${n(x + 1.5)} ${n(y + 1.2)}h${n(w - 3)}M${n(x + 1.5)} ${n(y + h - 1.6)}h${n((w - 3) / 3)}m${n((w - 3) / 3)} 0h${n((w - 3) / 3)}"/>` +
    mark(["PROJECTS", "PUSH CARD"], x + w / 2, y + h / 2 + 0.2, [1.7, 1.3], "dark"));
  print(ref, x - 1.6, y + h + 0.8, 1.05);
}

// USB-C on the top edge
function usb(ref, x) {
  for (let i = 0; i < 12; i++) pad(x - 2.75 + i * 0.5, 7.7, 0.3, 1.3, i === 0 || i === 11 ? ground() : i < 5 ? link("github", TALL ? "skills" : "actions", i) : i === 5 || i === 6 ? `cc:${i - 4}` : NC, "smd", "github");
  for (const sx of [-4.4, 4.4]) for (const sy of [6.6, 2.4]) pad(x + sx, sy, 1, 1.9, "", "slot");
  group("github", rect(x - 4.5, -0.9, 9, 7.6, "metal", 0.5) + rect(x - 3.4, 0.6, 1.1, 2.2, "slot-cut", 0.2) + rect(x + 2.3, 0.6, 1.1, 2.2, "slot-cut", 0.2) + mark(["GITHUB"], x, 4.7, [1.3, 1.3], "dark"));
  print(ref, x - 6.6, 5.4, 1.05);
}

// Network socket on the top or bottom edge
function socket8(ref, x, top) {
  const y = top ? 5 : H - 5, d = top ? 1 : -1;
  for (let i = 0; i < 8; i++) pad(x + (i - 3.5) * 1.25, y + d * (i % 2 ? 8.6 : 7), 0.9, 0.9, i < 4 ? link("linkedin", "skills", i) : i === 4 ? ground() : NC, "round", "linkedin");
  group("linkedin", rect(x - 7.5, y - 6, 15, 12, "metal", 0.3) + rect(x - 5.2, top ? y - 6 : y + 3.6, 10.4, 2.4, "slot-cut", 0.2) +
    `<rect class="link-up" x="${n(x - 6.9)}" y="${n(top ? y - 5.6 : y + 4)}" width="11" height="16"/><rect class="link-on" x="${n(x + 5.8)}" y="${n(top ? y - 5.6 : y + 4)}" width="11" height="16"/>` +
    mark(["LINKEDIN"], x, y + d * 1.2, [1.6, 1.6], "dark"));
  print(ref, x - 9, y + d * 5, 1.05);
}

function regulator(x, y, out, sw) {
  [["pwr:in", 0], [ground(), 1], [sw, 2]].forEach(([net, i]) => pad(x - 2.25 + i * 2.25, y + 3.2, 1, 1.5, net, "smd", "linux"));
  pad(x, y - 2.8, 3.2, 1.6, out, "smd", "linux");
  group("linux", rect(x - 1.45, y - 3.2, 2.9, 1.2, "leg") + [0, 1, 2].map(i => rect(x - 2.55 + i * 2.25, y + 1.9, 0.6, 1.4, "leg")).join("") +
    rect(x - 3.35, y - 2.1, 6.7, 4.2, "chip", 0.15) + mark(["LINUX", "LTS 3V3"], x, y, [0.9, 0.9]));
  print("U7", x - 4.5, y, 1.05, "middle", true);
}

// Row of status lights, each with its resistor
function lights(x, y) {
  for (let i = 0; i < 4; i++) {
    chip2(`R${8 + i}`, x + i * 3, y, link("prometheus", "grafana", i), `led:${i}`, true, "r", "471", -1);
    chip2(`D${1 + i}`, x + i * 3, y + 4, `led:${i}`, "", true, "led", "", -1, "grafana");
  }
  group("grafana", bold("GRAFANA", x + 4.5, y + 7.3, 1.4) + `<rect class="hit" x="${n(x - 1.5)}" y="${n(y + 2)}" width="120" height="65"/>`);
}

function crystal(x, y) {
  pad(x - 2.1, y - 1.4, 1.4, 1.2, "airflow:skills:0", "smd", "airflow"); pad(x + 2.1, y - 1.4, 1.4, 1.2, ground(), "smd", "airflow");
  pad(x - 2.1, y + 1.4, 1.4, 1.2, ground(), "smd", "airflow"); pad(x + 2.1, y + 1.4, 1.4, 1.2, "airflow:skills:1", "smd", "airflow");
  group("airflow", rect(x - 2.8, y - 2, 5.6, 4, "metal", 0.5) + mark(["AIRFLOW", "24.000"], x, y, [0.75, 0.75], "dark"));
  print("Y1", x, y + 3.3, 0.95);
}

// Cloud providers on the card edge
function fingers(id, x) {
  for (let i = 0; i < 8; i++) pad(x + i, H - 2.1, 0.65, 3.6, i < 4 ? link("skills", id, i) : i < 6 ? link("terraform", id, i) : i === 6 ? NC : ground(), "finger", id);
  group(id, bold(id.toUpperCase(), x + 3.5, H - 5.3, 2) + `<rect class="hit" x="${n(x - 0.5)}" y="${n(H - 6.5)}" width="80" height="60"/>`);
}

/* ---------- Placement ---------- */

let fiducials;
if (TALL) {
  fiducials = [[10, 15], [54, 138]];
  usb("J1", 19); socket8("J4", 43, true);
  label(site.name.toUpperCase(), 4.2, 22, 2.6, "start"); label("TOMWIGLEY.COM", 60, 19.4, 1.4, "end"); print("REV 1.0", 60, 21.7, 1, "end");
  label("TOOLS", 2.2, 78.4, 1.8, "start"); label("SERVICES", 61.8, 78.4, 1.8, "end");
  screen(4, 25.5, 56, 31);
  can("U6", 5, 62, 25, 14, -1);
  socket("J5", 36.5, 63, 21, 12);
  header("J2", 3.5, 83, ["GND", "PYTHON", "BASH", "GIT", "JENKINS", "CHEF", "PACKER", "SNYK", "3V3"], 1);
  header("J3", 60.5, 83, ["GND", "KAFKA", "HADOOP", "REDIS", "POSTGRES", "ELASTIC", "NGINX", "VAULT", "5V"], -1);
  soic("U3", "EXPERIENCE", 17, 114, 28, Array.from({ length: 28 }, (_, i) => i > 15 && i < 24 ? link("experience", "skills", i) : i === 0 || i === 27 ? ground() : NC), "experience", ["FLASH MEMORY", "2611 V3 B"], 8, [1.6, 1.3]);
  soic("U8", "PROMETHEUS", 50, 109, 16, [...many("prometheus", "grafana", 4), NC, NC, NC, ground(), ...many("prometheus", "skills", 4), NC, NC, NC, NC], "prometheus", ["TSDB 9100"]);
  lights(45.5, 115.5);
  crystal(35.5, 105.5);
  const tools = (name, x, ref, nets, second) => soic(ref, name.toUpperCase(), x, 129.5, 14, nets, name, [second]);
  tools("terraform", 13, "U2", [link("terraform", "gcp", 4), link("terraform", "gcp", 5), NC, link("terraform", "aws", 5), NC, "tf:a", ground(), ...many("terraform", "skills", 4), NC, NC, ground()], "STATE-14");
  tools("docker", 31.5, "U4", [ground(), NC, NC, NC, NC, "do:a", NC, ...many("docker", "kubernetes", 2), ...many("docker", "skills", 4), ground()], "OCI-14");
  tools("kubernetes", 50, "U5", [ground(), NC, "ku:a", NC, NC, NC, NC, NC, ...many("kubernetes", "skills", 4), ...many("docker", "kubernetes", 2).reverse()], "K8S-14");
  fingers("gcp", 22); fingers("aws", 33);
  led("work", 26.5, 58.7, false, 19.5, 58.8, false, -1); led("projects", 61, 67, true, 61, 72.2, true, 0, -1);
  led("skills", 44, 79, false, 49, 81.5, false, -1, 1); led("experience", 28.6, 112, true, 28.6, 117.2, true, 1);
  chip2("C1", 13, 135.6, "tf:a", ""); chip2("C2", 47, 135.6, "ku:a", "", false, "c"); chip2("C3", 41.5, 123.5, "do:a", "", false, "c");
  chip2("C8", 17, 80.5, "dc:0", ""); chip2("C9", 43.5, 82.6, "dc:1", ""); chip2("C10", 45.5, 100.5, "dc:2", ""); chip2("C11", 21, 100.5, "dc:3", "");
  chip2("R1", 8.5, 9.5, "cc:1", "", true, "r", "512"); chip2("R2", 29.5, 11.5, "cc:2", "", true, "r", "512");
} else {
  fiducials = [[10, 4], [134, 75.5]];
  usb("J1", 75);
  label(site.name.toUpperCase(), 19.2, 6.6, 2.5, "start");
  label("TOOLS", 2.2, 61.2, 2, "start"); label("SERVICES", 141.8, 61.2, 2, "end"); label("POWER", 24, 63.8, 1.8);
  screen(19, 10, 48, 31);
  header("J2", 3.5, 14.5, ["3V3", "GND", "PYTHON", "BASH", "RUBY", "PWSH", "YAML", "GIT", "GND", "TERRAGRUNT", "PACKER", "JENKINS", "GITLAB", "CHEF", "CHECKOV", "SNYK", "GND", "5V"], 1);
  header("J3", 140.5, 14.5, ["5V", "GND", "NGINX", "TRAEFIK", "CONSUL", "REDIS", "MONGODB", "CLOUDERA", "GND", "MYSQL", "POSTGRES", "RABBITMQ", "ELASTIC", "LOGSTASH", "NAGIOS", "ZABBIX", "GND", "3V3"], -1);
  can("U6", 84.5, 7, 21, 14, -1);
  socket("J5", 110, 7.5, 17, 13);
  soic("U12", "KAFKA", 119.5, 36, 14, [...many("kafka", "skills", 5), ground(), NC, NC, NC, NC, ...many("kafka", "hadoop", 2), NC, ground()], "kafka", ["STREAM-14"]);
  soic("U13", "HADOOP", 122.5, 27.5, 14, [...many("kafka", "hadoop", 2).reverse(), NC, NC, NC, NC, ground(), NC, NC, NC, NC, NC, NC, ground()], "hadoop", ["HDFS-14"]);
  soic("U3", "EXPERIENCE", 34, 52, 28, Array.from({ length: 28 }, (_, i) => i > 13 && i < 22 ? link("experience", "skills", i) : i === 0 || i === 27 ? ground() : NC), "experience", ["FLASH MEMORY", "2611 V3 B"], 8, [1.6, 1.3]);
  soic("U10", "ACTIONS", 75, 18, 8, [...many("actions", "terraform", 2), ...many("actions", "skills", 2), ...many("github", "actions", 4, 1).reverse()], "actions", ["CI/CD"]);
  soic("U2", "TERRAFORM", 100, 31.5, 16, [...many("terraform", "skills", 4), link("terraform", "gcp", 4), link("terraform", "gcp", 5), link("terraform", "aws", 4), link("terraform", "aws", 5), ground(), "tf:a", NC, NC, NC, ...many("actions", "terraform", 2).reverse(), NC], "terraform", ["TF-16 2640"]);
  soic("U5", "VAULT", 98, 45, 8, [...many("vault", "skills", 2), "va:a", ground(), NC, NC, ...many("vault", "skills", 2, 2)], "vault", ["KV-8"]);
  soic("U4", "PROMETHEUS", 109, 56, 16, [...many("prometheus", "grafana", 4), NC, "pr:a", NC, ground(), "pr:b", NC, NC, ...many("prometheus", "skills", 4), ground()], "prometheus", ["TSDB 9100"]);
  soic("U8", "KUBERNETES", 56, 47, 16, [...many("kubernetes", "docker", 4), NC, NC, "ku:a", ground(), ...many("kubernetes", "skills", 6), NC, ground()], "kubernetes", ["K8S-16"]);
  soic("U9", "DOCKER", 56, 59, 14, [...many("docker", "ansible", 2), NC, NC, NC, "do:a", ground(), ...many("docker", "skills", 3), ...many("kubernetes", "docker", 4).reverse()], "docker", ["OCI-14"]);
  soic("U11", "ANSIBLE", 49, 71, 14, ["linux:ansible:1", NC, NC, NC, NC, "an:a", ground(), ...many("ansible", "skills", 3), ...many("docker", "ansible", 2), NC, "linux:ansible:0"], "ansible", ["PLAY-14"]);
  regulator(24, 70, "linux:ansible:0", "pwr:sw");
  pad(32, 71, 1.3, 3, "pwr:sw"); pad(36, 71, 1.3, 3, "linux:ansible:1");
  group("", rect(31.4, 68.4, 5.2, 5.2, "choke", 0.7) + `<circle class="choke-ring" cx="340" cy="710" r="19"/>` + mark(["4R7"], 34, 71, [1, 1]));
  print("L1", 34, 67.3, 0.95);
  crystal(68, 63.5);
  fingers("gcp", 71); fingers("aws", 82);
  socket8("J4", 122, false);
  lights(100.5, 63.5);
  led("work", 102.5, 3, false, 95.5, 3.4, false, -1); led("projects", 130.4, 9.5, true, 130.4, 15, true, 1);
  led("skills", 90.4, 40.2, false, 96, 40.2, false, 1, -1); led("experience", 45.6, 50, true, 45.6, 55.4, true, 1);
  chip2("R1", 69.5, 12, "cc:1", "", true, "r", "512"); chip2("R2", 81, 12, "cc:2", "", true, "r", "512", 1);
  chip2("C1", 109, 29, "tf:a", "", true, "c", "", 1); chip2("C2", 104, 48.5, "va:a", "", false); chip2("C3", 117.5, 52, "pr:b", "", false);
  chip2("C4", 117, 60.5, "pr:a", "", true, "c", "", 1); chip2("C5", 64, 52.5, "ku:a", "", false, "c", "", 1); chip2("C6", 63.5, 67.5, "do:a", "", true); chip2("C7", 57, 75.5, "an:a", "", true, "c", "", 1);
  chip2("C8", 68.5, 36.5, "dc:0", "", true); chip2("C9", 89.5, 37, "dc:1", ""); chip2("C10", 89.5, 58.5, "dc:2", "", false, "c", "", 1); chip2("C11", 78, 59.6, "dc:3", "", false, "c", "", 1);
  chip2("C12", 17, 71, "pwr:in", "", true); chip2("C13", 40.3, 75.8, "linux:ansible:1", "", true, "c", "", 1);
  label("TOMWIGLEY.COM", 102, 74.2, 1.7); print("REV 1.0", 102, 77, 1.2);
}
processor();

/* ---------- Router: A* on two layers, ripping up tracks that block others ---------- */

const NX = W / GRID + 1, NY = H / GRID + 1, N = NX * NY;
const names = Object.keys(nets).filter(k => nets[k].pads.length > 1);
const netId = Object.fromEntries(Object.keys(nets).map((k, i) => [k, i + 1]));
const fixed = [new Int16Array(N), new Int16Array(N)];   // copper that never moves
const laid = [new Int16Array(N), new Int16Array(N)];    // tracks
const cell = (x, y) => Math.round(y / GRID) * NX + Math.round(x / GRID);

function settle(p) {
  const id = p.net ? netId[p.net] : 32000, through = /round|square|slot|hidden/.test(p.kind);
  for (let x = Math.ceil((p.x - p.w / 2 + 0.05) / GRID); x <= (p.x + p.w / 2 - 0.05) / GRID; x++)
    for (let y = Math.ceil((p.y - p.h / 2 + 0.05) / GRID); y <= (p.y + p.h / 2 - 0.05) / GRID; y++) {
      if (x < 0 || y < 0 || x >= NX || y >= NY) continue;
      fixed[0][y * NX + x] = id; if (through) fixed[1][y * NX + x] = id;
    }
}
pads.forEach(settle);
const holes = [[3.5, 4], [W - 3.5, 4], [3.5, H - 4], [W - 3.5, H - 4]];
for (const [hx, hy] of holes) for (let i = 0; i < N; i++) if (Math.hypot((i % NX) * GRID - hx, Math.floor(i / NX) * GRID - hy) < 2.6) fixed[0][i] = fixed[1][i] = 32000;

const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const RING = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) RING.push(a * NX + b);
const RING2 = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) RING2.push(a * NX + b);

// What sits within reach of each cell: 0 for nothing, a net's id, or -1 for several nets
function spread(map, ring, out = new Int16Array(N)) {
  out.fill(0);
  for (let i = 0; i < N; i++) if (map[i]) for (const o of ring) out[i + o] = out[i + o] && out[i + o] !== map[i] ? -1 : map[i];
  return out;
}
const nearFixed = new Map([RING, RING2].map(ring => [ring, fixed.map(m => spread(m, ring))]));
const nearLaid = new Map([RING, RING2].map(ring => [ring, laid.map(m => spread(m, ring))]));

// 0 = free, -1 = never, otherwise the number of tracks that would have to move
function conflict(layer, i, id, ring) {
  const f = nearFixed.get(ring)[layer][i], t = nearLaid.get(ring)[layer][i];
  if (f && f !== id) return -1;
  if (!t || t === id) return 0;
  let hits = 0;
  for (const o of ring) { const k = laid[layer][i + o]; if (k && k !== id) hits++; }
  return hits;
}

const cost = new Float64Array(N * 2), seen = new Int32Array(N * 2), from = new Int32Array(N * 2), way = new Int8Array(N * 2);
const grudge = [new Float32Array(N), new Float32Array(N)];
let run = 0;
function route(id, start, goal, polite = false) {   // polite: go round other tracks, never move them
  run++;
  const gx = goal % NX, gy = Math.floor(goal / NX), heap = [];
  const h = i => { const dx = Math.abs(i % NX - gx), dy = Math.abs(Math.floor(i / NX) - gy); return 1.4 * (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)); };
  const push = (f, s) => { let i = heap.push([f, s]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, s]; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
  const visit = (s, c, prev, d) => { if (seen[s] === run && cost[s] <= c) return; seen[s] = run; cost[s] = c; from[s] = prev; way[s] = d; push(c + h(s % N), s); };
  visit(start, 0, -1, -1);
  while (heap.length) {
    const [f, s] = pop(), layer = s >= N ? 1 : 0, i = s % N;
    if (f > cost[s] + h(i) + 0.001) continue;
    if (i === goal && layer === 0) { const path = []; for (let k = s; k !== -1; k = from[k]) path.push(k); return path.reverse(); }
    const x = i % NX, y = Math.floor(i / NX);
    for (let d = 0; d < 8; d++) {
      const turn = way[s] < 0 ? 0 : Math.min((d - way[s] + 8) % 8, (way[s] - d + 8) % 8);
      if (turn > 1) continue;
      const nx = x + DIR[d][0], ny = y + DIR[d][1];
      if (nx < 3 || ny < 3 || nx > NX - 4 || ny > NY - 4) { if (ny * NX + nx !== goal) continue; }
      const j = ny * NX + nx, hit = conflict(layer, j, id, RING);
      if (hit < 0 || (polite && hit)) continue;
      visit(j + layer * N, cost[s] + (d % 2 ? 1.414 : 1) + turn * 1.5 + hit * 6 + grudge[layer][j] + (layer ? 0.15 : 0), s, d);
    }
    const a = conflict(0, i, id, RING2), b = conflict(1, i, id, RING2);
    if (a >= 0 && b >= 0 && !(polite && a + b) && fixed[0][i] === 0) visit(i + (layer ? 0 : N), cost[s] + 14 + (a + b) * 6, s, way[s]);
  }
  return null;
}

const jobs = [];
for (const name of names) {
  const list = nets[name].pads;
  for (let i = 1; i < list.length; i++) jobs.push({ name, id: netId[name], a: list[i - 1], b: list[i] });
}
const length = j => Math.hypot(j.a.x - j.b.x, j.a.y - j.b.y);
let queue = [...jobs].sort((p, q) => length(p) - length(q)), tries = 0;
const redraw = () => { laid[0].fill(0); laid[1].fill(0); for (const j of jobs) if (j.path) for (const s of j.path) laid[s >= N ? 1 : 0][s % N] = j.id; for (const [ring, maps] of nearLaid) maps.forEach((m, l) => spread(laid[l], ring, m)); };
while (queue.length && tries++ < 1500) {
  const job = queue.shift();
  const path = route(job.id, cell(job.a.x, job.a.y), cell(job.b.x, job.b.y));
  if (!path) {   // turns are limited, so the other direction can succeed where this one failed
    job.failed = (job.failed || 0) + 1;
    if (job.failed < 4) { [job.a, job.b] = [job.b, job.a]; queue.push(job); } else console.warn("No way through for", job.name);
    continue;
  }
  const out = new Set();
  path.forEach((s, k) => {
    const l = s >= N ? 1 : 0, i = s % N, via = (k && path[k - 1] % N === i) || (k + 1 < path.length && path[k + 1] % N === i);
    for (const o of via ? RING2 : RING) for (const m of via ? [0, 1] : [l]) { const t = laid[m][i + o]; if (t && t !== job.id) { out.add(t); grudge[m][i + o] += 0.8; } }
  });
  for (const j of jobs) if (j.path && out.has(j.id)) { j.path = null; queue.push(j); }
  job.path = path; redraw();
}
console.log(`${jobs.filter(j => j.path).length} of ${jobs.length} tracks routed in ${tries} steps`);

/* ---------- Drawing ---------- */

const vias = [], tracks = [];
function trace(job) {
  const sides = [[], []];
  let d = "", layer = -1, prev = null, last = "";
  const at = i => `${n((i % NX) * GRID)} ${n(Math.floor(i / NX) * GRID)}`;
  job.path.forEach((s, k) => {
    const l = s >= N ? 1 : 0, i = s % N;
    if (l !== layer) { if (d) { sides[layer].push(d + "L" + at(prev)); vias.push([(i % NX) * GRID, Math.floor(i / NX) * GRID]); } d = "M" + at(i); layer = l; last = ""; prev = i; return; }
    const step = i - prev; if (last !== "" && step !== last) d += "L" + at(prev);
    last = step; prev = i; if (k === job.path.length - 1) d += "L" + at(i);
  });
  sides[layer].push(d);
  tracks.push({ ...job, top: sides[0].join(""), bottom: sides[1].join("") });
}
jobs.filter(job => job.path).forEach(trace);

// Each grounded pad drops to the ground plane through its own via, if there is room beside it
const stubs = [];
function drop(p) {
  const id = netId[p.net];
  const spot = [[0, p.h / 2 + 0.75], [0, -p.h / 2 - 0.75], [p.w / 2 + 0.75, 0], [-p.w / 2 - 0.75, 0]].map(([a, b]) => [p.x + a, p.y + b])
    .find(([x, y]) => x > 1 && y > 1 && x < W - 1 && y < H - 1 && conflict(0, cell(x, y), id, RING2) === 0 && conflict(1, cell(x, y), id, RING2) === 0 && vias.every(v => Math.hypot(v[0] - x, v[1] - y) > 0.9));
  if (spot) { vias.push(spot); stubs.push(`M${n(p.x)} ${n(p.y)}L${n(spot[0])} ${n(spot[1])}`); settle({ x: spot[0], y: spot[1], w: 0.8, h: 0.8, net: p.net, kind: "hidden" }); }
}
pads.filter(p => /^gnd/.test(p.net) && !/round|square|finger|slot/.test(p.kind)).forEach(drop);

/* ---------- Small parts in the gaps, once the main tracks are down ---------- */

const refs = { C: 13, R: 15, D: 8, Q: 0, L: 1, TP: 0, SW: 0, RV: 0, RN: 0, F: 0 };
const pill = (x, y, w, h, cls, rx = 0) => rect(x - w / 2, y - h / 2, w, h, cls, rx);
const disc = (x, y, radius, cls) => `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${n(radius)}"/>`;
const pick = list => list[Math.floor((uneven(0.499) + 0.5) * list.length)];
const smd = (gap, w, h) => [[-gap, 0, w, h], [gap, 0, w, h]];
const holesAt = gap => [[-gap, 0, 1.3, 1.3, "round"], [gap, 0, 1.3, 1.3, "round"]];
const small = (body, values) => ({ ref: values ? "R" : "C", w: 2.9, h: 1.1, pads: smd(0.8, 0.85, 0.95), draw: (x, y) => pill(x, y, 1.7, 0.85, "end", 0.08) + pill(x, y, 1, 0.85, body) +
  (values ? `<path class="etch" stroke-width="0.6" d="${text(pick(values), x, y, 0.38)}"/>` : "") });
const electrolytic = (d, value) => ({ ref: "C", w: d + 2, h: d + 0.5, pads: smd(d / 2 + 0.1, 1.5, 1), draw: (x, y) => pill(x, y, d + 0.3, d + 0.3, "base", 0.6) + disc(x, y, d / 2, "metal") +
  `<path class="stripe" d="M${n(x - d * 0.3)} ${n(y - d * 0.4)}A${n(d / 2)} ${n(d / 2)} 0 0 0 ${n(x - d * 0.3)} ${n(y + d * 0.4)}z"/>` + mark(value, x + d * 0.1, y, [d * 0.17, d * 0.17], "dark") });
const PARTS = {
  resistor: small("body-r", ["103", "472", "331", "220", "104", "512"]),
  capacitor: small("body-c"),
  can: electrolytic(6.3, ["100", "16V"]),
  smallCan: electrolytic(4.3, ["47", "25V"]),
  film: { ref: "C", w: 6.6, h: 2.9, pads: holesAt(2.2), draw: (x, y) => pill(x, y, 6.4, 2.7, "film", 0.25) + mark([pick(["100NK63", "330NK63", "470NK63"])], x, y, [0.88, 0.88], "red") },
  disc: { ref: "C", w: 4, h: 1.8, pads: holesAt(1.25), draw: (x, y) => pill(x, y, 3.8, 1.6, "disc", 0.8) + pill(x - 0.4, y - 0.35, 2, 0.3, "shine", 0.15) },
  tantalum: { ref: "C", w: 5, h: 2.1, pads: smd(1.8, 1.3, 1.4), draw: (x, y) => pill(x, y, 4, 1.2, "leg") + pill(x, y, 3.5, 1.9, "film", 0.1) + pill(x - 1.35, y, 0.5, 1.9, "stripe") + mark(["107"], x + 0.3, y, [0.8, 0.8], "red") },
  axial: { ref: "R", w: 9.4, h: 2, pads: holesAt(4), draw: (x, y) => `<path class="lead" d="M${n(x - 4)} ${n(y)}h80"/>` + pill(x, y, 4.6, 1.5, "ohm", 0.6) + pill(x - 1.7, y, 1.2, 1.8, "ohm", 0.5) + pill(x + 1.7, y, 1.2, 1.8, "ohm", 0.5) +
    [-1.7, -0.8, -0.1, 1.7].map((dx, i) => pill(x + dx, y, 0.35, i % 3 ? 1.5 : 1.8, i === 3 ? "band-gold" : pick(["band-a", "band-b", "band-c", "band-d"]))).join("") },
  diode: { ref: "D", w: 6, h: 2.6, pads: smd(2.2, 1.5, 1.6), draw: (x, y) => pill(x, y, 5, 1.4, "leg") + pill(x, y, 4, 2.4, "chip", 0.15) + pill(x - 1.4, y, 0.5, 2.4, "end") + mark(["SS14"], x + 0.4, y, [0.7, 0.7]) },
  transistor: { ref: "Q", w: 3.2, h: 3.6, pads: [[-0.95, 1.2, 0.8, 1], [0.95, 1.2, 0.8, 1], [0, -1.2, 0.8, 1]], draw: (x, y) => pill(x - 0.95, y + 0.9, 0.4, 0.9, "leg") + pill(x + 0.95, y + 0.9, 0.4, 0.9, "leg") + pill(x, y - 0.9, 0.4, 0.9, "leg") + pill(x, y, 2.9, 1.4, "chip", 0.1) + mark(["1AM"], x, y, [0.65, 0.65]) },
  array: { ref: "RN", w: 4.2, h: 3.2, pads: [-1.5, -0.5, 0.5, 1.5].flatMap(a => [[a, -1, 0.6, 1], [a, 1, 0.6, 1]]), draw: (x, y) => [-1.5, -0.5, 0.5, 1.5].map(a => pill(x + a, y, 0.6, 2.2, "end")).join("") + pill(x, y, 4, 1.4, "body-r") + mark(["103"], x, y, [0.7, 0.7]) },
  coil: { ref: "L", w: 6.4, h: 5.2, pads: smd(2.2, 1.6, 3), draw: (x, y) => pill(x, y, 5.2, 5.2, "choke", 0.7) + disc(x, y, 1.9, "choke-ring") + mark(["100"], x, y, [1, 1]) },
  button: { ref: "SW", label: "RESET", at: TALL ? [57, 12] : [12, 12], w: 8.4, h: 6, pads: [[-3.4, -2, 1.4, 1], [3.4, -2, 1.4, 1], [-3.4, 2, 1.4, 1], [3.4, 2, 1.4, 1]], draw: (x, y) => `<g class="reset" role="button" tabindex="0" aria-label="Reset the display">` + pill(x, y, 6, 6, "metal", 0.4) + [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]].map(([a, b]) => disc(x + a, y + b, 0.4, "slot-cut")).join("") + disc(x, y, 1.75, "knob") + pill(x, y + 0.6, 10, 10, "hit") + "</g>" },
  trimmer: { ref: "RV", w: 6.4, h: 5.4, pads: [[-2, 1.5, 1.2, 1.2, "round"], [2, 1.5, 1.2, 1.2, "round"], [0, -1.5, 1.2, 1.2, "round"]], draw: (x, y) => pill(x, y, 6.2, 5.2, "trim", 0.3) + disc(x + 1.9, y - 1.4, 0.75, "brass") + `<path class="slit" d="M${n(x + 1.4)} ${n(y - 1.1)}l10 -6"/>` + mark(["1K", "W103"], x - 0.6, y + 0.5, [0.95, 0.95], "pale") },
  fuse: { ref: "F", w: 4.4, h: 1.9, pads: smd(1.5, 1.1, 1.7), draw: (x, y) => pill(x, y, 3.4, 1.6, "end", 0.1) + pill(x, y, 2.1, 1.6, "fuse") + mark(["T1A"], x, y, [0.65, 0.65], "dark") },
  point: { ref: "TP", w: 1.6, h: 1.6, pads: [[0, 0, 1.3, 1.3, "test"]], draw: () => "" }
};

// Everything a new part has to keep clear of
const busy = new Uint8Array(N);
const block = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.round(y0 / GRID)); y <= Math.min(NY - 1, y1 / GRID); y++) for (let x = Math.max(0, Math.round(x0 / GRID)); x <= Math.min(NX - 1, x1 / GRID); x++) busy[y * NX + x] = 1; };
block(0, 0, W, 1.4); block(0, H - 1.4, W, H); block(0, 0, 1.4, H); block(W - 1.4, 0, W, H);
for (const p of pads) block(p.x - p.w / 2 - 0.4, p.y - p.h / 2 - 0.4, p.x + p.w / 2 + 0.4, p.y + p.h / 2 + 0.4);
for (const [x, y, reach] of [...holes.map(h => [...h, 3]), ...fiducials.map(f => [...f, 1.6]), ...vias.map(v => [...v, 0.6]), ...clear, [U1.x, U1.y, U1.body / 2 + 1.8]]) block(x - reach, y - reach, x + reach, y + reach);
for (const [, x, y, w, h] of [...under, ...over].join("").matchAll(/<rect [^>]*x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/g)) block(x / S - 0.4, y / S - 0.4, (+x + +w) / S + 0.4, (+y + +h) / S + 0.4);
for (const [, x, y] of silk.join("").matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)) block(x / S - 0.5, y / S - 0.5, x / S + 0.5, y / S + 0.5);
laid[0].forEach((id, i) => { if (id) { const x = (i % NX) * GRID, y = Math.floor(i / NX) * GRID; block(x - 0.3, y - 0.3, x + 0.3, y + 0.3); } });

const sum = new Int32Array(N);
const recount = () => { for (let i = 0; i < N; i++) sum[i] = busy[i] + (i % NX ? sum[i - 1] : 0) + (i >= NX ? sum[i - NX] : 0) - (i % NX && i >= NX ? sum[i - NX - 1] : 0); };
const roomy = (x, y, w, h) => {
  const x0 = Math.round((x - w / 2) / GRID) - 1, x1 = Math.round((x + w / 2) / GRID), y0 = Math.round((y - h / 2) / GRID) - 1, y1 = Math.round((y + h / 2) / GRID);
  return x0 >= 0 && y0 >= 0 && x1 < NX && y1 < NY && sum[y1 * NX + x1] - sum[y0 * NX + x1] - sum[y1 * NX + x0] + sum[y0 * NX + x0] === 0;
};

// Put a row of matching parts in the free spot furthest from others like it
const added = [];
function fill(kind, count = 1) {
  const part = PARTS[kind], pitch = part.h + (part.pads[0][4] === "round" ? 0.5 : 0.9);
  const w = part.w + 0.4, h = part.h + pitch * (count - 1) + 0.4, side = 2.4;   // room for the references at one end
  recount();
  const below = part.label ? 2.2 : 0;
  let best = null;
  for (const turn of part.label ? [false] : [false, true]) for (let y = 2; y < H - 1; y += 0.5) for (let x = 2; x < W - 1; x += 0.5) {
    const [fw, fh] = count > 1 ? [w + side, h] : [w, h + 1.4 + below];
    if (!(turn ? roomy(x, y, fh, fw) : roomy(x, y, fw, fh))) continue;
    const near = Math.min(40, ...added.map(o => Math.hypot(o.x - x, o.y - y) * (o.kind === kind ? 1 : 2.2)));
    const score = part.at ? -Math.hypot(part.at[0] - x, part.at[1] - y) : near + uneven(1.5);
    if (!best || score > best.score) best = { x, y, turn, score, fw, fh };
  }
  if (!best && part.label) throw new Error(`No room for ${part.label}`);
  if (!best) return false;
  const { x, y, turn, fw, fh } = best;
  const place = (a, b) => turn ? [x - b, y + a] : [x + a, y + b];
  for (let i = 0; i < count; i++) {
    const a = count > 1 ? side / 2 : 0, b = count > 1 ? (i - (count - 1) / 2) * pitch : 0.7 - below / 2;
    const [px, py] = place(a, b), ref = part.ref + ++refs[part.ref];
    const own = part.pads.map(([dx, dy, pw, ph, type = "smd"]) => { const [qx, qy] = place(a + dx, b + dy); return pad(qx, qy, turn ? ph : pw, turn ? pw : ph, "", type); });
    const body = part.draw(px, py);
    over.push(turn && body ? `<g transform="rotate(90 ${n(px)} ${n(py)})">${body}</g>` : body);
    const [rx, ry] = count > 1 ? place(-part.w / 2 - 0.1, b) : place(0, b - part.h / 2 - 0.7);
    print(ref, rx, ry, 0.8, "middle", turn);
    if (part.label) label(part.label, px, py + part.h / 2 + 1.3, 1.5);
    added.push({ kind, x: px, y: py, pads: own });
  }
  if (turn) block(x - fh / 2, y - fw / 2, x + fh / 2, y + fw / 2); else block(x - fw / 2, y - fh / 2, x + fw / 2, y + fh / 2);
  return true;
}
const mix = TALL
  ? [["button"], ["can"], ["trimmer"], ["axial", 3], ["smallCan"], ["film"], ["smallCan"], ["axial", 2], ["diode"], ["film"], ["array"], ["tantalum"], ["transistor"], ["disc"], ["tantalum"], ["transistor"], ["disc"], ["fuse"]]
  : [["button"], ["can"], ["axial", 4], ["trimmer"], ["can"], ["coil"], ["axial", 3], ["smallCan"], ["film", 2], ["smallCan"], ["diode"], ["axial", 2], ["film"], ["array"], ["smallCan"], ["diode"], ["tantalum"], ["array"], ["transistor", 1], ["disc"], ["film"], ["transistor"], ["tantalum"], ["disc"], ["transistor"], ["disc"], ["tantalum"], ["fuse"], ["disc"]];
for (const [kind, count] of mix) fill(kind, count);
for (const count of [4, 3, 3, 4, 3, 2, 2, 2, 2]) fill(pick(["resistor", "capacitor"]), count);
for (let i = 0; i < (TALL ? 26 : 50); i++) fill(i % 6 === 5 ? "point" : i % 2 ? "resistor" : "capacitor");

// Wire each new part to a spare pin nearby, or to its neighbour, and ground the rest
const fresh = added.flatMap(o => o.pads);
let last = Object.keys(netId).length;
const join = (net, ...list) => { nets[net] = { pads: list }; netId[net] ||= ++last; for (const p of list) { p.net = net; settle(p); } };
const refresh = () => { for (const [ring, maps] of nearFixed) maps.forEach((m, l) => spread(fixed[l], ring, m)); };
fresh.forEach(settle); refresh();
let wired = 0;
for (const o of added) for (const p of o.pads.filter((_, i) => i % 2 === 0)) {
  if (p.net) continue;
  const spare = pads.filter(q => !q.net && q !== p && !o.pads.includes(q) && q.kind !== "slot" && Math.hypot(q.x - p.x, q.y - p.y) < 22)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 2);
  for (const q of spare) {
    const net = `aux:${wired}`;
    join(net, p, q); refresh();
    const path = route(netId[net], cell(p.x, p.y), cell(q.x, q.y), true);
    if (path) { const job = { name: net, id: netId[net], a: p, b: q, path }; jobs.push(job); trace(job); redraw(); wired++; break; }
    p.net = q.net = ""; settle(p); settle(q); refresh();
  }
}
fresh.filter(p => !p.net && !/round|test/.test(p.kind)).forEach(p => { join(ground(), p); refresh(); drop(p); });
refresh();
console.log(`${added.length} small parts added, ${wired} of their tracks routed`);

const taken = [...pads.map(p => [p.x, p.y, Math.max(p.w, p.h) / 2 + 0.6]), ...vias.map(v => [...v, 1]), ...holes.map(h => [...h, 3]), ...clear];
const free = (x, y) => taken.every(([a, b, r]) => Math.hypot(a - x, b - y) > r) && conflict(0, cell(x, y), -5, RING2) === 0 && conflict(1, cell(x, y), -5, RING2) === 0;

// Stitching vias tie the ground pours together
for (let y = 1; y < H; y += 3) for (let x = 1; x < W; x += 3) { const edge = x < 2 || y < 2 || x > W - 2 || y > H - 2; if ((edge || (x * 7 + y * 3) % 5 < 2) && free(x, y)) vias.push([x, y]); }

const roundish = p => p.kind === "round" || p.kind === "test";
const padShape = (p, grow, cls) => roundish(p) ? `<circle class="${cls}" cx="${n(p.x)}" cy="${n(p.y)}" r="${n(p.w / 2 + grow)}"/>`
  : rect(p.x - p.w / 2 - grow, p.y - p.h / 2 - grow, p.w + 2 * grow, p.h + 2 * grow, cls, p.kind === "slot" ? p.w / 2 : p.kind === "square" ? 0 : 0.08 + grow / 2);
const finish = p => /round|square|slot|finger|test/.test(p.kind) ? "gold" : "tin";
const circles = (list, r, cls) => `<path class="${cls}" d="${list.map(([x, y]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`).join("")}"/>`;
const all = tracks.map(t => t.top).join("");

const svg = `<svg class="board board--${TALL ? "tall" : "wide"}" viewBox="-6 -14 ${W * S + 12} ${H * S + 28}" role="group" aria-label="Circuit board. Each large part opens a section.">
<rect class="edge" width="${W * S}" height="${H * S}" rx="26"/>
<rect class="pour" x="5" y="5" width="${W * S - 10}" height="${H * S - 10}" rx="22"/>
<path class="gap" d="${all}"/>
${pads.filter(p => !/^gnd/.test(p.net)).map(p => padShape(p, 0.22, "cut")).join("")}
<path class="wire" d="${all}${stubs.join("")}"/>
${circles(vias, 0.32, "ring")}${circles(vias, 0.15, "drill")}
${tracks.map(t => { const [a, b] = t.name.split(":"); return b && !/^(\d|a|b|in|sw)$/.test(b) ? `<path class="net" data-from="${a}" data-to="${b}" d="${t.top}${t.bottom}"/>` : ""; }).join("\n")}
${under.join("")}
${pads.map(p => padShape(p, 0, finish(p))).join("")}
${pads.filter(p => p.kind === "round" || p.kind === "square").map(p => `<circle class="hole" cx="${n(p.x)}" cy="${n(p.y)}" r="${n(p.w * 0.29)}"/>`).join("")}
${holes.map(([x, y]) => `<circle class="gold" cx="${n(x)}" cy="${n(y)}" r="23"/><circle class="hole" cx="${n(x)}" cy="${n(y)}" r="16"/>`).join("")}
${fiducials.map(([x, y]) => `<circle class="cut" cx="${n(x)}" cy="${n(y)}" r="10"/><circle class="tin" cx="${n(x)}" cy="${n(y)}" r="5"/>`).join("")}
<path class="silk" d="${silk.join("")}"/>
${over.join("\n")}
</svg>
`;
fs.writeFileSync(OUT, svg);
console.log(`${OUT}: ${Math.round(svg.length / 1024)} KB`);
