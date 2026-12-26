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

const project = (site, repos) => item => {
  const repo = repos[item.repo.toLowerCase()];
  const facts = repo && [repo.language, repo.stars && `${repo.stars} star${repo.stars === 1 ? "" : "s"}`, `Updated ${repo.updated}`].filter(Boolean);
  return html`
      <div>
        ${item.image && html`<img src="/images/${item.image}" alt="${item.alt}" width="4" height="3" loading="lazy">`}
        <h3><a href="${site.github}/${item.repo}">${item.name}</a></h3>
        <p>${item.text}${item.demo && html` <a href="${item.demo}" aria-label="Try ${item.name}">Try it</a>.`}</p>
        ${facts && html`<p class="facts">${facts.join(" / ")}</p>`}
      </div>`;
};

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
    <h2>Selected work</h2>
    <div>
      <p>${site.work.intro}</p>
      <div class="cards">
        ${site.work.items.map(item => html`<div><h3>${item.title}</h3><p>${item.text}</p></div>`)}
      </div>
    </div>
  </section>

  <section class="section" id="projects">
    <h2>GitHub projects</h2>
    <div class="cards">${site.projects.map(project(site, repos))}
    </div>
  </section>

  <section class="section" id="experience">
    <h2>Experience</h2>
    <ul class="rows">
      ${site.experience.map(job => html`<li><span>${job.dates}</span><span><strong>${job.role}</strong><br>${job.employer}</span></li>`)}
    </ul>
  </section>

  <section class="section" id="skills">
    <h2>Skills</h2>
    <div class="sheet-frame">
      <div class="circuits">
        ${circuits.map(({ title, svg }) => html`<div class="circuit"><h3>${title}</h3>${raw(svg)}</div>`)}
        <dl class="title-block" aria-hidden="true">
          <div><dt>Title</dt><dd>${site.name}, skills</dd></div>
          <div><dt>File</dt><dd>skills.kicad_sch</dd></div>
          <div><dt>Rev</dt><dd>1.0</dd></div>
          <div><dt>Sheet</dt><dd>1/1</dd></div>
        </dl>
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
