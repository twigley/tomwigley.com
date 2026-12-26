import { circuits } from "./skills.js";

// The HTML. Text goes through html``, which escapes it. Use raw() for markup that is already safe.
class Raw { constructor(text) { this.text = text; } }
export const raw = text => new Raw(text);

const escape = value => String(value).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const show = value => Array.isArray(value) ? value.map(show).join("")
  : value instanceof Raw ? value.text
  : value === undefined || value === null || value === false ? "" : escape(value);
const html = (parts, ...values) => raw(parts.reduce((out, part, i) => out + show(values[i - 1]) + part));

function layout({ site, css, js, title, path, main }) {
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${site.description}">
${path && html`<link rel="canonical" href="${site.url}${path}">`}
<meta property="og:title" content="${title}">
<meta property="og:description" content="${site.description}">
<meta property="og:type" content="website">
<meta property="og:url" content="${site.url}/">
<meta property="og:image" content="${site.url}/images/social.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d3b2c">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
${path && html`<link rel="preload" href="/fonts/vt323.woff2" as="font" type="font/woff2" crossorigin>`}
<style>${raw(css)}</style>
<script>document.documentElement.classList.add("js")</script>
</head>
<body>
<main>
${main}
</main>
<footer class="foot">
  <span>© ${site.name}</span>
  <a href="mailto:${site.email}">${site.email}</a>
  <a href="${site.instagram}">Instagram</a>
  <a href="${site.github}">GitHub</a>
</footer>
${js && html`<script>${raw(js)}</script>`}
</body>
</html>
`.text;
}

/* ---------- Work, as a datasheet ---------- */

// The lead project's block diagram. What goes in is on the left and what uses it is on the right
const box = (x, y, w, h, lines, cls = "") => html`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}"/>${lines.map((line, i) =>
  html`<text x="${x + w / 2}" y="${y + h / 2 + 4 + (i - (lines.length - 1) / 2) * 15}">${line}</text>`)}`;

const memoryDiagram = html`<svg viewBox="0 0 400 232" role="img" aria-label="Decisions, incidents, work and code go into the shared memory, which AI tools read. The memory holds PostgreSQL, pgvector and an in-memory graph.">
  <defs><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="tip" d="M0 0l8 4l-8 4z"/></marker></defs>
  ${box(1, 32, 92, 32, ["Decisions"])}${box(1, 78, 92, 32, ["Incidents"])}${box(1, 124, 92, 32, ["Work"])}${box(1, 170, 92, 32, ["Code"])}
  <path marker-end="url(#arrow)" d="M93 48h43"/><path marker-end="url(#arrow)" d="M93 94h43"/><path marker-end="url(#arrow)" d="M93 140h43"/><path marker-end="url(#arrow)" d="M93 186h43"/>
  <rect class="shell" x="136" y="6" width="140" height="220"/><text class="heading" x="206" y="26">Shared memory</text>
  ${box(150, 40, 112, 48, ["PostgreSQL"], "block")}${box(150, 100, 112, 48, ["pgvector"], "block")}${box(150, 160, 112, 48, ["In-memory", "graph"], "block")}
  <path marker-end="url(#arrow)" d="M276 117h38"/>
  ${box(314, 92, 85, 50, ["AI tools", "and agents"])}
</svg>`;

const datasheet = (item, i) => html`
        <article class="${i ? "device" : "device device--lead"}">
          <header><h3>${item.title}</h3><span class="device__number">TW${String(i + 1).padStart(2, "0")}</span></header>
          <div class="device__body">
            <p>${item.text}</p>
            <h4>Key features</h4>
            <ul>${item.features.map(feature => html`<li>${feature}</li>`)}</ul>
            <table>${Object.entries(item.specs).map(([name, value]) => html`<tr><th scope="row">${name}</th><td>${value}</td></tr>`)}</table>
          </div>
          ${!i && html`<figure>${memoryDiagram}<figcaption>Figure 1. Block diagram</figcaption></figure>`}
        </article>`;

/* ---------- Experience, as a board drawing with a revision history ---------- */

const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
const months = text => {   // since year 0
  if (text === "now") return new Date().getUTCFullYear() * 12 + new Date().getUTCMonth();
  const [month, year] = text.split(" ");
  return year * 12 + MONTHS.indexOf(month) / 3;
};
const revision = (jobs, i) => String.fromCharCode(64 + jobs.length - i);   // the first job is A

// One part for each job, as wide as the time spent there
const timeline = jobs => jobs.map((job, i) => {
  const [from, to] = job.dates.split(" to ");
  const start = months(from), end = i ? months(jobs[i - 1].dates.split(" to ")[0]) : months(to) + 1;
  return html`<li style="flex-grow:${end - start}"><span class="span">${to === "now" ? "now" : html`${((months(to) - start) / 12).toFixed(1)}<i> yr</i>`}</span><b>${revision(jobs, i)}</b><span class="year">${from.split(" ")[1]}</span></li>`;
}).reverse();

/* ---------- Projects, as folders on a memory card ---------- */

const folder = (site, repos) => (item, i) => {
  const repo = repos[item.repo.toLowerCase()];
  return html`
        <details name="folder"${raw(i ? "" : " open")}>
          <summary>
            <h3>${item.name}</h3>
            ${repo && html`<span class="folder__language">${repo.language}</span>
            <span class="folder__stars">${repo.stars > 0 && html`${repo.stars}<span class="unit"> star${repo.stars > 1 && "s"}</span>`}</span>
            <span class="folder__updated"><span class="unit">Updated </span>${repo.updated}</span>`}
          </summary>
          <div class="folder__inside">
            ${item.image && html`<img src="/images/${item.image}" alt="${item.alt}" width="4" height="3" loading="lazy">`}
            <p>${item.text}</p>
            <p class="folder__links"><a href="${site.github}/${item.repo}" aria-label="${item.name} on GitHub">View on GitHub</a>${item.demo && html`<a href="${item.demo}" aria-label="Try ${item.name}">Try it</a>`}</p>
          </div>
        </details>`;
};

const titleBlock = (site, section, file, rev) => html`<dl class="title-block" aria-hidden="true">
          <div><dt>Title</dt><dd>${site.name}, ${section}</dd></div>
          <div><dt>File</dt><dd>${file}</dd></div>
          <div><dt>Rev</dt><dd>${rev}</dd></div>
          <div><dt>Sheet</dt><dd>1/1</dd></div>
        </dl>`;

export function home({ site, repos, boards, ...assets }) {
  return layout({ site, ...assets, title: site.title, path: "/", main: html`
<h1 class="unseen">${site.name}</h1>

<div class="desk">
  <svg class="board__defs" aria-hidden="true">
    <defs>
      <linearGradient id="b-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dcda"/><stop offset=".5" stop-color="#b9bebb"/><stop offset="1" stop-color="#989e9b"/></linearGradient>
      <linearGradient id="b-chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#33383a"/><stop offset=".25" stop-color="#22262a"/><stop offset="1" stop-color="#17191b"/></linearGradient>
      <radialGradient id="b-led-blue"><stop offset="0" stop-color="#eaf6ff"/><stop offset=".4" stop-color="#6bb8ff"/><stop offset="1" stop-color="#0a62ff"/></radialGradient>
      <radialGradient id="b-led-amber"><stop offset="0" stop-color="#fffbe6"/><stop offset=".4" stop-color="#ffe27a"/><stop offset="1" stop-color="#ffa200"/></radialGradient>
      <radialGradient id="b-led-red"><stop offset="0" stop-color="#ffeae6"/><stop offset=".4" stop-color="#ff7a66"/><stop offset="1" stop-color="#f01818"/></radialGradient>
      <radialGradient id="b-led-violet"><stop offset="0" stop-color="#f9ecff"/><stop offset=".4" stop-color="#cf86ff"/><stop offset="1" stop-color="#8a1cf0"/></radialGradient>
      <linearGradient id="b-mask" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b7a50"/><stop offset="1" stop-color="#125f3d"/></linearGradient>
    </defs>
  </svg>
  <div class="desk__board">
    ${boards.map(raw)}
    <div class="screen">
      <p class="screen__lead">${site.lead}</p>
      <p class="screen__hint">Select a part with a bright LED</p>
    </div>
  </div>
  <div class="peek" aria-hidden="true" hidden></div>
</div>

<div class="sections">
  <section class="section" id="work">
    <div class="datasheet__top">
      <h2>Selected work</h2>
      <p>${site.work.intro}</p>
    </div>
    <div class="devices">${site.work.items.map(datasheet)}
    </div>
  </section>

  <section class="section" id="projects">
    <h2>GitHub projects</h2>
    <div class="window">
      <p class="window__path" aria-hidden="true">Memory card<span>projects</span></p>
      <div class="folders">
        ${Object.keys(repos).length > 0 && html`<p class="folders__head" aria-hidden="true"><span>Name</span><span>Language</span><span>Stars</span><span>Updated</span></p>`}${site.projects.map(folder(site, repos))}
      </div>
      <p class="window__status"><span>${site.projects.length} folders</span><a href="${site.github}?tab=repositories">All repositories</a></p>
    </div>
  </section>

  <section class="section" id="experience">
    <h2>Experience</h2>
    <div class="sheet-frame drawing">
      <ol class="timeline" aria-hidden="true">${timeline(site.experience)}</ol>
      <table class="revisions">
        <caption>Revision history</caption>
        <thead><tr><th scope="col">Rev</th><th scope="col">Date</th><th scope="col">Description</th></tr></thead>
        <tbody>
          ${site.experience.map((job, i) => html`<tr><td>${revision(site.experience, i)}</td><td>${job.dates.replace(/ (?!to )/g, "\u00a0")}</td><td><strong>${job.role}</strong><br>${job.employer}</td></tr>`)}
        </tbody>
      </table>
      ${titleBlock(site, "experience", "experience.kicad_pcb", revision(site.experience, 0))}
    </div>
  </section>

  <section class="section" id="skills">
    <h2>Skills</h2>
    <div class="sheet-frame">
      <div class="circuits">
        ${circuits.map(({ title, svg }) => html`<div class="circuit"><h3>${title}</h3>${raw(svg)}</div>`)}
        ${titleBlock(site, "skills", "skills.kicad_sch", "1.0")}
      </div>
    </div>
  </section>
</div>

<dialog class="sheet">
  <div class="sheet__bar"><button class="sheet__close" type="button">Close</button></div>
</dialog>` });
}

export function notFound({ site, ...assets }) {
  return layout({ site, ...assets, title: "Page not found", main: html`
<div class="lost">
  <h1>Page not found</h1>
  <p>There's nothing at this address. Go to the <a href="/">home page</a>.</p>
</div>` });
}
