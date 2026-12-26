// Builds the site into _site. Needs Node 18 or later and no packages.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import site from "./content.js";
import { home, notFound } from "./src/page.js";

const OUT = "_site";
const read = file => readFile(`src/${file}`, "utf8");

// Repo details keyed by lowercase name. If GitHub can't be reached, the site still builds without them.
async function repos() {
  if (process.argv.includes("--offline")) return {};
  try {
    const user = new URL(site.github).pathname.slice(1);
    const response = await fetch(`https://api.github.com/users/${user}/repos?per_page=100`, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    return Object.fromEntries((await response.json()).map(repo => [repo.name.toLowerCase(), {
      stars: repo.stargazers_count,
      language: repo.language,
      updated: new Date(repo.pushed_at).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    }]));
  } catch (error) {
    console.warn("GitHub details left out:", error.message);
    return {};
  }
}

const [css, theme, board, wide, tall, details] = await Promise.all([
  read("style.css"), read("theme.js"), read("board.js"), read("board-wide.svg"), read("board-tall.svg"), repos()
]);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT);
await Promise.all([
  cp("static", OUT, { recursive: true }),
  writeFile(`${OUT}/index.html`, home({ site, repos: details, boards: [wide, tall], css, js: theme + board })),
  writeFile(`${OUT}/404.html`, notFound({ site, css, js: theme }))
]);
console.log(`Built ${OUT}`);
