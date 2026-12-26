// The skills, drawn as the sheets of a circuit diagram. Each block below is one small circuit,
// 360 wide and 220 high, and the parts are named after skills. To add a skill, add a part.
// Everything is drawn from the top left. Where a part takes a position, it is the part's centre.

const W = 360, H = 220;
const escape = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

let marks, names;
const counts = {};
const add = markup => { marks.push(markup); };
const draw = (cls, d) => add(`<path class="${cls}" d="${d}"/>`);
const note = (cls, text, x, y, anchor) => add(`<text class="${cls}" x="${x}" y="${y}"${anchor ? ` text-anchor="${anchor}"` : ""}>${escape(text)}</text>`);
const ref = (letter, x, y, anchor = "middle") => note("ref", letter + (counts[letter] = (counts[letter] || 0) + 1), x, y, anchor);
const skill = (text, x, y, anchor = "middle") => { names.push(text); note("name", text, x, y, anchor); };

/* ---------- Wires ---------- */

const wire = (...points) => draw("wire", points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(""));
const dot = (x, y) => add(`<circle class="dot" cx="${x}" cy="${y}" r="3"/>`);
const ground = (x, y) => draw("part", `M${x} ${y}v6M${x - 9} ${y + 6}h18M${x - 5.5} ${y + 10}h11M${x - 2} ${y + 14}h4`);
const supply = (x, y, volts) => { draw("part", `M${x} ${y}v-8M${x - 7} ${y - 8}h14`); note("ref", volts, x, y - 12, "middle"); };

// A net's name in a flag. It points right by default and its wire starts at the tip
const wide = text => text.length * 7.75;
function flag(text, x, y, left = false, quiet = false) {
  const d = left ? -1 : 1, w = wide(text) + 12;
  draw("flag", `M${x} ${y}l${-8 * d} -9h${-w * d}v18h${w * d}z`);
  if (!quiet) names.push(text);
  note("flag-name", text, x - d * (8 + w / 2), y + 4, "middle");
}

/* ---------- Parts ---------- */

// Chip, given its left, right, top and bottom edges
function chip(text, l, r, t, b) {
  add(`<rect class="body" x="${l}" y="${t}" width="${r - l}" height="${b - t}"/>`);
  ref("U", l, t - 5, "start");
  skill(text, (l + r) / 2, (t + b) / 2 + 4);
}

const PARTS = {
  resistor: ["R", "M-20 0h6M14 0h6", "M-14 -5h28v10h-28z"],
  fuse: ["F", "M-20 0h40", "M-14 -5h28v10h-28z", "M-14 0h28"],
  inductor: ["L", "M-24 0h4a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0h4"],
  diode: ["D", "M-20 0h40M8 -8v16", "M-8 -8v16l16 -8z"],
  led: ["D", "M-20 0h40M8 -8v16M-1 -11l5 -8m-4 1.5l4 -1.5l.5 4M7 -11l5 -8m-4 1.5l4 -1.5l.5 4", "M-8 -8v16l16 -8z"],
  capacitor: ["C", "M-20 0h17M3 0h17M-3 -9v18M3 -9v18"],
  crystal: ["Y", "M-20 0h11M9 0h11M-9 -8v16M9 -8v16", "M-5 -10h10v20h-10z"],
  battery: ["BT", "M-20 0h13M7 0h13M-7 -10v20M-2 -5v10M2.5 -10v20M7 -5v10"],
  opened: ["SW", "M-20 0h8M12 0h8M-10 -2l21 -10", "M-12 -2.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0 -5zM12 -2.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0 -5z"],
  button: ["SW", "M-20 0h8M12 0h8M-13 -8h26M0 -8v-7M-5 -15h10", "M-12 -2.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0 -5zM12 -2.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0 -5z"]
};

// Two-ended part, 40 long (48 for an inductor). Turned parts run downwards, with the text on the right
function part(kind, text, x, y, turned = false) {
  const [letter, lines, body, over] = PARTS[kind];
  add(`<g transform="translate(${x} ${y})${turned ? " rotate(90)" : ""}">${body ? `<path class="body" d="${body}"/>` : ""}<path class="part" d="${lines}${over || ""}"/></g>`);
  if (turned) { ref(letter, x + 15, y - 3, "start"); if (text) skill(text, x + 15, y + 10, "start"); return; }
  ref(letter, x, y - (/led|button/.test(kind) ? 23 : 14));
  if (text) skill(text, x, y + 22);
}

// Amplifier pointing right. Inputs are at x - 40 and y -/+ 15, the output at x + 40
function amplifier(text, x, y) {
  draw("body", `M${x - 30} ${y - 34}v68l64 -34z`);
  draw("part", `M${x - 40} ${y - 15}h10M${x - 40} ${y + 15}h10M${x + 34} ${y}h6M${x - 26} ${y - 15}h7M${x - 26} ${y + 15}h7M${x - 22.5} ${y + 11.5}v7`);
  ref("U", x + 8, y - 24, "start");
  skill(text, x + 4, y + 48);
}

const buffer = (text, x, y) => {
  draw("body", `M${x - 12} ${y - 12}v24l24 -12z`);
  ref("U", x + 2, y - 11, "start");
  skill(text, x + 28, y + 4, "start");
};

const circle = (x, y, r) => add(`<circle class="body" cx="${x}" cy="${y}" r="${r}"/>`);
const point = (text, x, y) => { draw("part", `M${x} ${y}v-8`); add(`<circle class="part" cx="${x}" cy="${y - 12}" r="4"/>`); ref("TP", x, y - 21); skill(text, x, y + 19); };
const aerial = (text, x, y) => { draw("part", `M${x} ${y}v-26M${x - 11} ${y - 26}l11 13l11 -13z`); ref("AE", x + 16, y - 18, "start"); skill(text, x + 16, y - 5, "start"); };

/* ---------- Circuits ---------- */

const CIRCUITS = {
  "Cloud and platforms": () => {
    part("battery", "", 30, 110, true); wire([30, 90], [30, 75], [62, 75]); wire([30, 130], [30, 138]); ground(30, 138);
    skill("Physical servers", 14, 174, "start");
    chip("Linux", 62, 118, 55, 95); wire([118, 75], [142, 75]);
    chip("Docker", 142, 204, 55, 95); wire([204, 75], [228, 75]);
    chip("Kubernetes", 228, 322, 55, 95); wire([322, 75], [343, 75], [343, 195], [300, 195]);
    wire([260, 95], [260, 116]); part("resistor", "Rancher", 260, 136, true); wire([260, 156], [260, 158]); ground(260, 158);
    wire([175, 95], [175, 123], [158, 123]); flag("GCP", 158, 123); wire([190, 95], [190, 148], [158, 148]); flag("AWS", 158, 148);
    flag("OpenStack", 300, 195);
  },

  "Infrastructure as code": () => {
    flag("YAML", 56, 85); wire([56, 85], [72, 85]); part("resistor", "Terragrunt", 92, 85); wire([112, 85], [140, 85]); dot(126, 85);
    amplifier("Terraform", 180, 100); wire([140, 115], [132, 115], [132, 128]); ground(132, 128);
    wire([126, 85], [126, 52], [160, 52]); part("resistor", "", 180, 52); skill("Packer", 208, 44, "start"); wire([200, 52], [232, 52], [232, 100]); dot(232, 100);
    wire([220, 100], [270, 100]); chip("Ansible", 270, 344, 80, 120);
    dot(250, 100); wire([250, 100], [250, 155], [290, 155]); chip("Chef", 290, 344, 137, 173);
    flag("Developer platforms", 190, 196); wire([190, 196], [318, 196], [318, 173]);
  },

  "AI agents": () => {
    chip("LLMs", 14, 66, 84, 120); wire([66, 102], [88, 102]); dot(88, 102);
    wire([88, 102], [88, 70], [108, 70]); chip("Claude Code", 108, 214, 53, 87);
    wire([88, 102], [88, 134], [108, 134]); chip("OpenAI Codex", 108, 214, 117, 151);
    wire([214, 70], [228, 70], [228, 92], [246, 92]); wire([214, 134], [228, 134], [228, 112], [246, 112]);
    draw("body", "M246 80h22a22 22 0 0 1 0 44h-22z"); ref("U", 268, 74);
    wire([290, 102], [304, 102]); chip("MCP", 304, 344, 84, 120); wire([324, 120], [324, 182], [200, 182]); part("resistor", "Agent code reviews", 180, 182); wire([160, 182], [40, 182], [40, 120]);
  },

  "AI platforms": () => {
    wire([14, 66], [48, 66]); part("fuse", "AI security", 68, 66); wire([88, 66], [122, 66]);
    chip("Local LLMs", 122, 212, 49, 83); wire([212, 66], [238, 66]);
    draw("part", "M238 52v28M244 48v10M244 61v10M244 74v10M244 53h20v-17M244 66h20v26M244 79h20"); draw("part solid", "M245 66l8 -4v8z"); ref("Q", 276, 54, "start"); skill("CUDA", 276, 70, "start");
    supply(264, 38, "+12V"); wire([264, 92], [264, 110]);
    chip("AI hosting", 226, 316, 110, 140); wire([226, 125], [204, 125]); chip("Hugging Face", 96, 204, 110, 140);
    wire([96, 125], [14, 125], [14, 66]); dot(36, 125); wire([36, 125], [36, 162]);
    chip("RAG", 14, 58, 162, 194); wire([58, 178], [108, 178]); part("capacitor", "Long-term memory", 128, 178); wire([148, 178], [246, 178]);
    part("inductor", "Machine learning", 270, 178); wire([294, 178], [342, 178], [342, 125], [316, 125]);
  },

  "Build and release": () => {
    flag("Jenkins", 90, 60); wire([90, 60], [150, 60], [150, 80], [166, 80]);
    flag("GitHub Actions", 138, 95); wire([138, 95], [170, 95]);
    flag("GitLab CI", 106, 130); wire([106, 130], [150, 130], [150, 110], [166, 110]);
    draw("body", "M160 70q14 25 0 50h14q26 -2 40 -25q-14 -23 -40 -25z"); ref("U", 190, 66);
    wire([214, 95], [242, 95]); chip("Artifactory", 242, 344, 75, 115);
    circle(40, 180, 16); draw("part", "M30 185h6v-10h8v10h6"); ref("CLK", 40, 158); skill("Git", 64, 172, "start");
    wire([56, 180], [150, 180]); part("resistor", "Container builds", 170, 180); wire([190, 180], [293, 180], [293, 115]);
  },

  Languages: () => {
    const l = 95, r = 265, left = ["Python", "Bash", "Ruby", "PowerShell"], right = ["JavaScript", "HTML", "CSS", "SQL"];
    add(`<rect class="body" x="${l}" y="50" width="${r - l}" height="120"/>`); ref("U", l, 45, "start");
    draw("part", left.map((_, i) => `M${l} ${72 + i * 26}h-18M${r} ${72 + i * 26}h18`).join(""));
    left.forEach((text, i) => { skill(text, l + 7, 72 + i * 26 + 4, "start"); note("ref", String(i + 1), l - 9, 69 + i * 26, "middle"); });
    right.forEach((text, i) => { skill(text, r - 7, 72 + i * 26 + 4, "end"); note("ref", String(8 - i), r + 9, 69 + i * 26, "middle"); });
  },

  "Data pipelines": () => {
    part("crystal", "Airflow", 50, 75); wire([30, 75], [14, 75], [14, 165], [90, 165]); wire([70, 75], [100, 75]);
    chip("Kafka", 100, 160, 57, 93); wire([160, 75], [240, 75]); chip("Hadoop", 240, 310, 57, 93);
    wire([130, 93], [130, 147]); chip("RabbitMQ", 90, 170, 147, 183); wire([170, 165], [206, 165]);
    part("inductor", "Big data", 230, 165); wire([254, 165], [275, 165], [275, 93]);
  },

  Databases: () => {
    const store = (text, x, y) => {
      draw("part", `M${x} ${y}v17M${x} ${y + 23}v17M${x - 9} ${y + 17}h18M${x - 9} ${y + 23}h18`); ground(x, y + 40);
      ref("C", x + 14, y + 24, "start"); skill(text, x, y + 68);
    };
    // The top wire runs down the right to the two on the bottom row that also speak SQL
    wire([46, 48], [344, 48], [344, 138], [208, 138]); note("flag-name", "SQL", 300, 43, "start");
    store("PostgreSQL", 46, 48); store("pgvector", 128, 48); store("MariaDB", 202, 48); store("MySQL", 270, 48);
    dot(128, 48); dot(202, 48); dot(270, 48);
    store("ClickHouse", 208, 138); store("Snowflake", 302, 138); dot(302, 138);
    wire([40, 138], [122, 138]); note("flag-name", "NoSQL", 62, 133, "start");
    store("MongoDB", 40, 138); store("Redis", 122, 138);
  },

  "Networking and web": () => {
    aerial("Cloudflare", 26, 66); aerial("Akamai", 26, 116);
    wire([26, 66], [26, 74], [150, 74]); wire([26, 116], [26, 122], [130, 122], [130, 98], [150, 98]);
    chip("F5", 150, 190, 60, 126);
    wire([190, 72], [225, 72], [225, 60], [238, 60]); wire([190, 93], [238, 93]); wire([190, 114], [225, 114], [225, 126], [238, 126]);
    [["Nginx", 60], ["Apache", 93], ["Traefik", 126]].forEach(([text, y]) => { buffer(text, 250, y); wire([262, y], [274, y]); });
    wire([170, 126], [170, 140]); part("capacitor", "Squid", 170, 160, true); wire([170, 180], [170, 188]); ground(170, 188);
    chip("Consul", 14, 74, 158, 192); wire([74, 175], [92, 175], [92, 140], [170, 140]); dot(170, 140);
    wire([170, 140], [250, 140], [250, 175], [264, 175]); part("inductor", "Networking", 288, 175); wire([312, 175], [340, 175], [340, 180]); ground(340, 180);
  },

  Monitoring: () => {
    chip("Prometheus", 14, 108, 45, 79); wire([108, 62], [140, 62]); circle(156, 62, 16); draw("part", "M146 62q5 -14 10 0t10 0"); ref("M", 182, 53, "start"); skill("Grafana", 182, 66, "start");
    wire([156, 78], [156, 88], [246, 88], [246, 62], [268, 62]); part("led", "Alerting", 288, 62); wire([308, 62], [336, 62], [336, 70]); ground(336, 70);
    wire([61, 79], [61, 108]);
    chip("Logstash", 14, 88, 108, 138); wire([88, 123], [112, 123]); chip("Elasticsearch", 112, 226, 108, 138); wire([226, 123], [250, 123]); chip("Graylog", 250, 318, 108, 138);
    wire([318, 123], [338, 123], [338, 185], [30, 185]);
    [["Nagios", 40], ["Zabbix", 106], ["New Relic", 183], ["AppDynamics", 282]].forEach(([text, x]) => { point(text, x, 185); dot(x, 185); });
  },

  "Security and compliance": () => {
    flag("OIDC", 56, 62); wire([56, 62], [64, 62]); part("diode", "Snyk", 84, 62); wire([104, 62], [130, 62]); part("diode", "Checkov", 150, 62); wire([170, 62], [194, 62]); chip("Wiz", 194, 234, 44, 80); wire([234, 62], [262, 62]);
    chip("Vault", 262, 322, 44, 80); wire([292, 80], [292, 122], [280, 122]);
    part("fuse", "Data loss prevention", 260, 122); wire([240, 122], [110, 122]); part("opened", "Privileged access", 90, 122); wire([70, 122], [14, 122], [14, 180], [26, 180]);
    part("battery", "Backups", 46, 180); wire([66, 180], [122, 180]); flag("SOX", 122, 180, true);
    flag("Gaming compliance", 344, 180); wire([344, 180], [352, 180], [352, 62], [322, 62]);
  },

  Leadership: () => {
    circle(40, 110, 16); draw("part", "M30 110q5 -14 10 0t10 0"); ref("V", 62, 106, "start");
    skill("Technical leadership", 14, 48, "start"); wire([40, 94], [40, 62], [164, 62], [164, 76]);
    draw("part", "M164 76a7 7 0 0 1 0 14a7 7 0 0 1 0 14a7 7 0 0 1 0 14a7 7 0 0 1 0 14M196 76a7 7 0 0 0 0 14a7 7 0 0 0 0 14a7 7 0 0 0 0 14a7 7 0 0 0 0 14M177 74v60M183 74v60"); ref("T", 180, 68);
    wire([164, 132], [164, 152], [124, 152]); part("resistor", "Mentoring", 104, 152); wire([84, 152], [40, 152], [40, 126]);
    wire([196, 76], [196, 62], [213, 62], [213, 84]); part("resistor", "Solution design", 213, 104, true);
    wire([196, 132], [196, 152], [213, 152], [213, 124]);
    skill("Stakeholder communication", 180, 198);
  },

  "Planning and delivery": () => {
    flag("Kanban", 84, 62); wire([84, 62], [128, 62]); flag("Agile", 84, 92); wire([84, 92], [128, 92]);
    amplifier("Options analysis", 168, 77); wire([208, 77], [250, 77]);
    part("resistor", "Cost control", 270, 77); wire([290, 77], [326, 77], [326, 120]);
    part("crystal", "", 326, 140, true); skill("Estimating", 308, 144, "end"); wire([326, 160], [326, 178], [244, 178]);
    supply(16, 170, "+5V"); wire([16, 170], [16, 178], [56, 178]); part("button", "Incident response", 76, 178);
    wire([96, 178], [204, 178]); part("opened", "Risk and rollback", 224, 178);
  },

  "Electronics and making": () => {
    flag("Music theory", 122, 84); part("capacitor", "", 142, 84); wire([162, 84], [174, 84]);
    circle(196, 84, 22); draw("part", "M174 84h6m4 0h6m4 0h6m4 0h6M186 70h20M196 70v-12M186 98q10 -9 20 0v8M186 98v4"); ref("V", 224, 76, "start"); skill("Valve amps", 224, 108, "start");
    supply(196, 48, "+250V"); wire([196, 48], [196, 58]); wire([206, 106], [206, 112]); ground(206, 112);
    wire([196, 54], [292, 54], [292, 62], [300, 62]); draw("body", "M300 56h10v20h-10zM310 56l14 -11v42l-14 -11z"); ref("LS", 330, 60, "start"); skill("Acoustics", 344, 40, "end"); wire([300, 72], [290, 72], [290, 80]); ground(290, 80);
    chip("PCB design", 14, 106, 152, 188); wire([106, 170], [128, 170]); chip("CAD", 128, 176, 152, 188); wire([176, 170], [198, 170]); chip("3D printing", 198, 300, 152, 188); wire([300, 170], [322, 170], [322, 182]); ground(322, 182);
  }
};

export const circuits = Object.entries(CIRCUITS).map(([title, circuit]) => {
  marks = []; names = [];
  circuit();
  return { title, svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escape(names.join(", "))}">${marks.join("")}</svg>` };
});
