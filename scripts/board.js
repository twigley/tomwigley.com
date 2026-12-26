// Draws the circuit board on the home page: places the parts, routes a track
// for every net and writes an SVG. Run "npm run board" after changing it.
// All sizes are in millimetres.
const fs = require("fs");

const W = 80, H = 70, GRID = 0.25, S = 10;
const OUT = "_includes/components/board.svg";
const LABEL = "Drawing of a circuit board whose chips, connectors and pins are labelled with DevOps tools. " +
  "Kubernetes is the main chip, wired to GitHub Actions, Terraform, Docker, Ansible, Vault, Prometheus, Grafana, " +
  "Airflow, Linux, GCP and AWS, with smaller tools and languages on the pin headers.";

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
const mark = (str, x, y, size, cls = "etch", turn = false) => `<path class="${cls}" d="${text(str, x, y, size, "middle", turn)}"/>`;
const rect = (x, y, w, h, cls, rx = 0) => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${n(rx)}"` : ""}/>`;
const outline = (x, y, w, h) => silk.push(`M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`);

/* ---------- Nets ---------- */

function pad(x, y, w, h, net, kind = "smd", part = "") {
  const p = { x, y, w, h, net, kind, part };
  pads.push(p);
  if (net) (nets[net] ||= { pads: [] }).pads.push(p);
  return p;
}
let gnd = 0, auto = 0;
const ground = () => `gnd${gnd++}`;
const group = (id, content) => over.push(id ? `<g class="part" data-part="${id}">${content}</g>` : content);

/* ---------- Parts ---------- */

// Chip with gull-wing legs along the top and bottom
function soic(ref, name, x, y, pins, netList, id, bodyH = 3.9, second = "") {
  const half = pins / 2, w = half * 1.25 + 0.1, legY = bodyH / 2 + 0.75;
  let legs = "";
  netList.forEach((net, i) => {
    const top = i >= half, k = top ? pins - 1 - i : i;
    const px = x - (half - 1) * 0.625 + k * 1.25, py = y + (top ? -legY : legY);
    pad(px, py, 0.6, 1.5, net, "smd", id);
    legs += rect(px - 0.2, top ? y - bodyH / 2 - 0.95 : y + bodyH / 2, 0.4, 0.95, "leg");
  });
  group(id, legs + rect(x - w / 2, y - bodyH / 2, w, bodyH, "chip", 0.15) +
    `<circle class="dimple" cx="${n(x - w / 2 + 0.75)}" cy="${n(y + bodyH / 2 - 0.75)}" r="3"/>` +
    mark(name, x, y - (second ? 0.55 : 0), Math.min(0.95, (w - 1.2) / name.length / 0.93)) + (second ? mark(second, x, y + 0.95, 0.65) : ""));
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
  if (value) s += mark(value, x, y, 0.38, "etch fine", turn);
  if (type === "led") s += `<circle class="glow" cx="${n(x)}" cy="${n(y)}" r="3"/>`;
  group(id, s);
  if (turn) print(ref, x + side * 1.15, y, 0.85, "middle", true); else print(ref, x, y + side * 1.2, 0.85);
}

// Pin header down the left or right edge, with a label inside each pin
function header(ref, x, y, labels, inward) {
  labels.forEach((label, i) => {
    const py = y + i * 2.5, power = /^(GND|3V3|5V)$/.test(label);
    const id = power ? "" : label.toLowerCase();
    const net = label === "GND" ? ground() : power ? "" : `${id}:kubernetes`;
    pad(x, py, 1.7, 1.7, net, i ? "round" : "square", id);
    const d = text(label, x + inward * 1.5, py, 0.95, inward > 0 ? "start" : "end");
    if (id) group(id, `<path class="silk" d="${d}"/><rect class="hit" x="${n(inward > 0 ? x - 1.2 : x - 8)}" y="${n(py - 1.2)}" width="92" height="24"/>`);
    else silk.push(d);
  });
  outline(x - 1.25, y - 1.25, 2.5, (labels.length - 1) * 2.5 + 2.5);
  silk.push(`M${n(x - 1.25)} ${n(y + 1.25)}h25`);
  print(ref, x, y - 2.1, 1.05);
}

// Main processor
const U1 = { x: 40, y: 35, pins: 24, body: 14 };
const quad = { left: [], right: [], top: [], bottom: [] };
function processor() {
  const { x, y, pins, body } = U1, reach = body / 2 + 0.9;
  let legs = "";
  for (const [side, list] of Object.entries(quad)) {
    for (let i = 0; i < pins; i++) {
      const off = (i - pins / 2) * 0.5, v = side === "left" || side === "right", s = side === "left" || side === "top" ? -1 : 1;
      const net = list[i] === undefined ? "" : list[i];
      const px = v ? x + s * reach : x + off, py = v ? y + off : y + s * reach;
      pad(px, py, v ? 1.4 : 0.3, v ? 0.3 : 1.4, net, "smd", "kubernetes");
      legs += v ? rect(s < 0 ? px - 0.1 : px - 0.9, py - 0.11, 1, 0.22, "leg") : rect(px - 0.11, s < 0 ? py - 0.1 : py - 0.9, 0.22, 1, "leg");
    }
  }
  const b = body / 2;
  group("kubernetes", legs + `<path class="chip" d="M${n(x - b + 1)} ${n(y - b)}H${n(x + b)}V${n(y + b)}H${n(x - b)}V${n(y - b + 1)}z"/>` +
    `<circle class="dimple" cx="${n(x - b + 1.7)}" cy="${n(y - b + 1.7)}" r="6"/>` +
    mark("KUBERNETES", x, y - 1.2, 1.1) + mark("K8S-CTRL-100", x, y + 0.6, 0.8) + mark("2652 A1", x, y + 2.2, 0.8));
  const c = b + 0.1;
  for (const [sx, sy] of [[1, -1], [1, 1], [-1, 1]]) silk.push(`M${n(x + sx * (c - 0.6))} ${n(y + sy * c)}H${n(x + sx * c)}V${n(y + sy * (c - 0.6))}`);
  silk.push(`M${n(x - 7.6)} ${n(y - 7.6)}l-7 0l0 -7z`);
  print("U1", x - 10, y - 8.4, 1.05);
}

/* ---------- Placement ---------- */

const NC = "";
const link = (a, b, i) => `${a}:${b}:${i}`;
const many = (a, b, count, from = 0) => Array.from({ length: count }, (_, i) => link(a, b, i + from));

// USB-C: where the pipeline starts
const usb = [ground(), ...many("actions", "terraform", 4), NC, NC, ...many("actions", "docker", 4), ground()];
usb.forEach((net, i) => pad(37.25 + i * 0.5, 7.7, 0.3, 1.3, net, "smd", "actions"));
for (const [px, py] of [[35.6, 6.6], [44.4, 6.6], [35.6, 2.4], [44.4, 2.4]]) pad(px, py, 1, 1.9, "", "slot");
group("actions", rect(35.5, -0.9, 9, 7.6, "metal", 0.5) + rect(36.6, 1.2, 1.1, 2.6, "slot-cut", 0.2) + rect(42.3, 1.2, 1.1, 2.6, "slot-cut", 0.2) +
  mark("GITHUB", 40, 4.6, 0.62, "etch dark") + mark("ACTIONS", 40, 5.6, 0.62, "etch dark"));
print("J1", 46.4, 7.4, 1.05);

header("J2", 3.5, 11.5, ["3V3", "GND", "PYTHON", "BASH", "RUBY", "PWSH", "YAML", "GIT", "GND", "TERRAGRUNT", "PACKER", "JENKINS", "GITLAB", "CHEF", "CHECKOV", "SNYK", "GND", "5V"], 1);
header("J3", 76.5, 11.5, ["5V", "GND", "NGINX", "TRAEFIK", "CONSUL", "REDIS", "KAFKA", "HADOOP", "GND", "MYSQL", "POSTGRES", "RABBITMQ", "ELASTIC", "LOGSTASH", "NAGIOS", "ZABBIX", "GND", "3V3"], -1);

soic("U2", "TERRAFORM", 22, 13.5, 16,
  [...many("terraform", "kubernetes", 6), "tf:a", ground(), ...many("actions", "terraform", 4).reverse(), "tf:b", NC, NC, ground()], "terraform", 3.9, "TF-STATE 16");
soic("U3", "ANSIBLE", 19, 52.5, 14,
  ["linux:ansible:0", "linux:ansible:1", ground(), NC, NC, "an:a", NC, ...many("ansible", "kubernetes", 6), ground()], "ansible", 3.9, "PLAY-14");
soic("U4", "PROMETHEUS", 61.5, 53.5, 16,
  [...many("prometheus", "grafana", 4), NC, NC, "pr:a", ground(), "pr:b", ...many("kubernetes", "prometheus", 6).reverse(), ground()], "prometheus", 3.9, "TSDB 9100");
soic("U5", "VAULT", 60, 40.5, 8, [...many("kubernetes", "vault", 2), "va:a", ground(), NC, NC, ...many("kubernetes", "vault", 2, 2)], "vault", 3.9);

// Docker: a radio-style module under a metal can
for (let i = 0; i < 8; i++) {
  pad(56 + i * 1.25, 21.8, 0.7, 1.3, i < 6 ? link("docker", "kubernetes", i) : ground(), "smd", "docker");
  if (i < 6) pad(54, 11.5 + i * 1.25, 1.3, 0.7, i < 4 ? link("actions", "docker", i) : i === 4 ? "do:a" : ground(), "smd", "docker");
}
group("docker", rect(53.7, 9.8, 13.6, 12.2, "module", 0.2) + rect(54.7, 10.6, 11.8, 10.2, "metal", 0.4) +
  mark("DOCKER", 60.6, 14.7, 1.1, "etch dark") + mark("CONTAINER MODULE", 60.6, 16.9, 0.55, "etch dark") + mark("AMD64/ARM64", 60.6, 18.1, 0.55, "etch dark"));
print("U6", 60.6, 8.7, 1.05);

// Airflow keeps the schedule, so it is the crystal
pad(29.4, 48.2, 1.4, 1.2, "airflow:kubernetes:0", "smd", "airflow"); pad(33.6, 48.2, 1.4, 1.2, ground(), "smd", "airflow");
pad(29.4, 51, 1.4, 1.2, ground(), "smd", "airflow"); pad(33.6, 51, 1.4, 1.2, "airflow:kubernetes:1", "smd", "airflow");
group("airflow", rect(28.7, 47.6, 5.6, 4, "metal", 0.5) + mark("AIRFLOW", 31.5, 49.2, 0.68, "etch dark") + mark("24.000", 31.5, 50.4, 0.55, "etch dark"));
print("Y1", 31.5, 52.9, 0.95);

// Linux sits underneath everything, so it is the power supply
[["pwr:in", 0], [ground(), 1], ["pwr:sw", 2]].forEach(([net, i]) => pad(14 + i * 2.25, 66.2, 1, 1.5, net, "smd", "linux"));
pad(16.25, 60.2, 3.2, 1.6, "linux:ansible:0", "smd", "linux");
group("linux", rect(14.8, 59.8, 2.9, 1.2, "leg") + [0, 1, 2].map(i => rect(13.7 + i * 2.25, 64.9, 0.6, 1.4, "leg")).join("") +
  rect(12.9, 60.9, 6.7, 4.2, "chip", 0.15) + mark("LINUX", 16.25, 62.6, 1.05) + mark("LTS 3V3", 16.25, 64, 0.6));
print("U7", 11.7, 63, 1.05, "middle", true);
pad(22.6, 63.5, 1.3, 3, "pwr:sw"); pad(26.6, 63.5, 1.3, 3, "linux:ansible:1");
group("", rect(22, 60.9, 5.2, 5.2, "choke", 0.7) + `<circle class="choke-ring" cx="246" cy="635" r="19"/>` + mark("4R7", 24.6, 63.5, 0.9));
print("L1", 24.6, 59.9, 0.95);

// Cloud providers on the card edge
for (let i = 0; i < 8; i++) {
  pad(32.5 + i, 67.9, 0.65, 3.6, i < 6 ? link("kubernetes", "gcp", i) : i === 6 ? "terraform:gcp" : ground(), "finger", "gcp");
  pad(43 + i, 67.9, 0.65, 3.6, i < 6 ? link("kubernetes", "aws", i) : i === 6 ? "terraform:aws" : ground(), "finger", "aws");
}
group("gcp", `<path class="silk" d="${text("GCP", 36, 65, 1.2)}"/><rect class="hit" x="320" y="640" width="80" height="60"/>`);
group("aws", `<path class="silk" d="${text("AWS", 46.5, 65, 1.2)}"/><rect class="hit" x="425" y="640" width="80" height="60"/>`);

// Grafana shows what Prometheus sees, so it is the row of lights
for (let i = 0; i < 4; i++) {
  chip2(`R${8 + i}`, 57.5 + i * 3, 60, link("prometheus", "grafana", i), `led:${i}`, true, "r", "471", -1);
  chip2(`D${1 + i}`, 57.5 + i * 3, 64, `led:${i}`, "", true, "led", "", -1, "grafana");
}
group("grafana", `<path class="silk" d="${text("GRAFANA", 62, 66.9, 1.05)}"/><rect class="hit" x="560" y="622" width="120" height="58"/>`);

// Everything small: decoupling, pull-ups and filters
chip2("C1", 13.5, 13, "tf:b", "", true, "c"); chip2("C2", 30.5, 15.5, "tf:a", "", true, "c", "", 1);
chip2("C3", 49.5, 14.5, "do:a", "", true, "c"); chip2("R1", 33, 10.5, "cc:1", "", true, "r", "512"); chip2("R2", 47.7, 10.5, "cc:2", "", true, "r", "512", 1);
usb[5] = "cc:1"; usb[6] = "cc:2";
pads.filter(p => p.y === 7.7).slice(5, 7).forEach((p, i) => { p.net = `cc:${i + 1}`; nets[p.net].pads.push(p); });
chip2("C4", 25.5, 49.5, "an:a", "", true, "c"); chip2("C5", 66.3, 48.6, "pr:b", "", false, "c"); chip2("C6", 70, 58.3, "pr:a", "", true, "c", "", 1);
chip2("C7", 65.3, 44.6, "va:a", "", false, "c", "", 1);
chip2("C8", 29.5, 25.2, "dc:0", "", false, "c"); chip2("C9", 51.5, 26, "dc:1", "", false, "c"); chip2("C10", 50.8, 45.3, "dc:2", "", false, "c", "", 1); chip2("C11", 27.6, 44.2, "dc:3", "", false, "c", "", 1);
chip2("C12", 9.5, 64, "pwr:in", "", true, "c"); chip2("C13", 29.8, 63.3, "linux:ansible:1", "", true, "c", "", 1);
chip2("R3", 53.5, 49, "rs:0", "rs:1", true, "r", "103", 1); chip2("R4", 71, 64, "rs:2", "", true, "r", "0", 1);
[["TP1", 54.5, 33, "tp:0"], ["TP2", 54.5, 36, "tp:1"], ["TP3", 25.5, 33, "tp:2"]].forEach(([ref, x, y, net]) => { pad(x, y, 1.1, 1.1, net, "test"); print(ref, x, y - 1.3, 0.75); });

// Pins on the processor, in an order that keeps the tracks short
const pins = labels => labels.map(l => `${l}:kubernetes`);
quad.left = [...pins(["python", "bash", "ruby", "pwsh", "yaml", "git"]), "", "tp:2", "", ...pins(["terragrunt", "packer", "jenkins", "gitlab", "chef", "checkov", "snyk"]), "", ...many("ansible", "kubernetes", 6), "dc:3"];
quad.right = ["dc:1", ...pins(["nginx", "traefik", "consul", "redis", "kafka", "hadoop"]), "tp:0", ...pins(["mysql", "postgres", "rabbitmq", "elastic", "logstash", "nagios", "zabbix"]), "tp:1", "", ...many("kubernetes", "vault", 4), "", "rs:0", "dc:2"];
quad.top = ["dc:0", "", ...many("terraform", "kubernetes", 6), "", "", "", "", "", "", "", ...many("docker", "kubernetes", 6), "", "", ""];
quad.bottom = ["", "airflow:kubernetes:0", "airflow:kubernetes:1", "", "", ...many("kubernetes", "gcp", 6), "", ...many("kubernetes", "aws", 6), ...many("kubernetes", "prometheus", 6)];
processor();
// Terraform also reaches the clouds directly
pad(26.4, 20.2, 0.6, 0.6, "terraform:gcp", "test", "terraform"); pad(28, 20.2, 0.6, 0.6, "terraform:aws", "test", "terraform");

print("PLATFORM BOARD", 40, 56.4, 1.35); print("REV 1.0", 40, 58.4, 0.95);

/* ---------- Router: A* on two layers, ripping up tracks that block others ---------- */

const NX = W / GRID + 1, NY = H / GRID + 1, N = NX * NY;
const names = Object.keys(nets).filter(k => nets[k].pads.length > 1);
const netId = Object.fromEntries(Object.keys(nets).map((k, i) => [k, i + 1]));
const fixed = [new Int16Array(N), new Int16Array(N)];   // copper that never moves
const laid = [new Int16Array(N), new Int16Array(N)];    // tracks
const cell = (x, y) => Math.round(y / GRID) * NX + Math.round(x / GRID);

for (const p of pads) {
  const id = p.net ? netId[p.net] : 32000, through = p.kind === "round" || p.kind === "square" || p.kind === "slot";
  for (let x = Math.ceil((p.x - p.w / 2 + 0.05) / GRID); x <= (p.x + p.w / 2 - 0.05) / GRID; x++)
    for (let y = Math.ceil((p.y - p.h / 2 + 0.05) / GRID); y <= (p.y + p.h / 2 - 0.05) / GRID; y++) {
      if (x < 0 || y < 0 || x >= NX || y >= NY) continue;
      fixed[0][y * NX + x] = id; if (through) fixed[1][y * NX + x] = id;
    }
}
const holes = [[3.5, 4], [76.5, 4], [3.5, 66], [76.5, 66]];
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

const cost = new Float32Array(N * 2), seen = new Int32Array(N * 2), from = new Int32Array(N * 2), way = new Int8Array(N * 2);
const grudge = [new Float32Array(N), new Float32Array(N)];
let run = 0;
function route(id, start, goal) {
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
      if (hit < 0) continue;
      visit(j + layer * N, cost[s] + (d % 2 ? 1.414 : 1) + turn * 1.5 + hit * 6 + grudge[layer][j] + (layer ? 0.15 : 0), s, d);
    }
    const a = conflict(0, i, id, RING2), b = conflict(1, i, id, RING2);
    if (a >= 0 && b >= 0 && fixed[0][i] === 0) visit(i + (layer ? 0 : N), cost[s] + 14 + (a + b) * 6, s, way[s]);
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
const clear = job => { job.path = null; };
const redraw = () => { laid[0].fill(0); laid[1].fill(0); for (const j of jobs) if (j.path) for (const s of j.path) laid[s >= N ? 1 : 0][s % N] = j.id; for (const [ring, maps] of nearLaid) maps.forEach((m, l) => spread(laid[l], ring, m)); };
while (queue.length && tries++ < 1500) {
  const job = queue.shift();
  const path = route(job.id, cell(job.a.x, job.a.y), cell(job.b.x, job.b.y));
  if (!path) { console.warn("No way through for", job.name); continue; }
  const out = new Set();
  path.forEach((s, k) => {
    const l = s >= N ? 1 : 0, i = s % N, via = (k && path[k - 1] % N === i) || (k + 1 < path.length && path[k + 1] % N === i);
    for (const o of via ? RING2 : RING) for (const m of via ? [0, 1] : [l]) { const t = laid[m][i + o]; if (t && t !== job.id) { out.add(t); grudge[m][i + o] += 0.8; } }
  });
  for (const j of jobs) if (j.path && out.has(j.id)) { clear(j); queue.push(j); }
  job.path = path; redraw();
}
console.log(`${jobs.filter(j => j.path).length} of ${jobs.length} tracks routed in ${tries} steps`);

/* ---------- Drawing ---------- */

const vias = [], tracks = [];
for (const job of jobs) {
  if (!job.path) continue;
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
const taken = [...pads.map(p => [p.x, p.y, Math.max(p.w, p.h) / 2 + 0.6]), ...vias.map(v => [...v, 1]), ...holes.map(h => [...h, 3])];
const free = (x, y) => taken.every(([a, b, r]) => Math.hypot(a - x, b - y) > r) && conflict(0, cell(x, y), -5, RING2) === 0 && conflict(1, cell(x, y), -5, RING2) === 0;

// Each grounded pad drops to the ground plane through its own via, if there is room beside it
const stubs = [];
for (const p of pads) {
  if (!/^gnd/.test(p.net) || p.kind === "round" || p.kind === "square" || p.kind === "finger") continue;
  const spot = [[0, p.h / 2 + 0.75], [0, -p.h / 2 - 0.75], [p.w / 2 + 0.75, 0], [-p.w / 2 - 0.75, 0]].map(([a, b]) => [p.x + a, p.y + b])
    .find(([x, y]) => conflict(0, cell(x, y), netId[p.net], RING2) === 0 && conflict(1, cell(x, y), netId[p.net], RING2) === 0 && vias.every(v => Math.hypot(v[0] - x, v[1] - y) > 0.9));
  if (spot) { vias.push(spot); taken.push([...spot, 1]); stubs.push(`M${n(p.x)} ${n(p.y)}L${n(spot[0])} ${n(spot[1])}`); }
}
// Stitching vias tie the ground pours together
for (let y = 1; y < H; y += 3) for (let x = 1; x < W; x += 3) { const edge = x < 2 || y < 2 || x > W - 2 || y > H - 2; if ((edge || (x * 7 + y * 3) % 5 < 2) && free(x, y)) vias.push([x, y]); }

const roundish = p => p.kind === "round" || p.kind === "test";
const padShape = (p, grow, cls) => roundish(p) ? `<circle class="${cls}" cx="${n(p.x)}" cy="${n(p.y)}" r="${n(p.w / 2 + grow)}"/>`
  : rect(p.x - p.w / 2 - grow, p.y - p.h / 2 - grow, p.w + 2 * grow, p.h + 2 * grow, cls, p.kind === "slot" ? p.w / 2 : p.kind === "square" ? 0 : 0.08 + grow / 2);
const finish = p => /round|square|slot|finger|test/.test(p.kind) ? "gold" : "tin";
const circles = (list, r, cls) => `<path class="${cls}" d="${list.map(([x, y]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`).join("")}"/>`;
const all = tracks.map(t => t.top).join("");

const svg = `<svg class="board" viewBox="-6 -12 812 718" role="img" aria-label="${LABEL}">
<defs>
<linearGradient id="b-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dcda"/><stop offset=".5" stop-color="#b9bebb"/><stop offset="1" stop-color="#989e9b"/></linearGradient>
<linearGradient id="b-chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#33383a"/><stop offset=".25" stop-color="#22262a"/><stop offset="1" stop-color="#17191b"/></linearGradient>
<linearGradient id="b-mask" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b7a50"/><stop offset="1" stop-color="#125f3d"/></linearGradient>
</defs>
<rect class="edge" width="800" height="700" rx="26"/>
<rect class="pour" x="5" y="5" width="790" height="690" rx="22"/>
<path class="gap" d="${all}"/>
${pads.filter(p => !/^gnd/.test(p.net)).map(p => padShape(p, 0.22, "cut")).join("")}
<path class="wire" d="${all}${stubs.join("")}"/>
${circles(vias, 0.32, "ring")}${circles(vias, 0.15, "drill")}
${tracks.map(t => { const [a, b] = t.name.split(":"); return b && !/^(\d|a|b|in|sw)$/.test(b) ? `<path class="net" data-from="${a}" data-to="${b}" d="${t.top}${t.bottom}"/>` : ""; }).join("\n")}
${pads.map(p => padShape(p, 0, finish(p))).join("")}
${pads.filter(p => p.kind === "round" || p.kind === "square").map(p => `<circle class="hole" cx="${n(p.x)}" cy="${n(p.y)}" r="5"/>`).join("")}
${holes.map(([x, y]) => `<circle class="gold" cx="${n(x)}" cy="${n(y)}" r="23"/><circle class="hole" cx="${n(x)}" cy="${n(y)}" r="16"/>`).join("")}
${[[9.5, 4], [53.8, 66.8]].map(([x, y]) => `<circle class="cut" cx="${n(x)}" cy="${n(y)}" r="10"/><circle class="tin" cx="${n(x)}" cy="${n(y)}" r="5"/>`).join("")}
<path class="silk" d="${silk.join("")}"/>
${over.join("\n")}
</svg>
`;
fs.writeFileSync(OUT, svg);
console.log(`${OUT}: ${Math.round(svg.length / 1024)} KB`);
