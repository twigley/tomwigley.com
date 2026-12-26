const fs = require("fs");
const yaml = require("js-yaml");
const EleventyFetch = require("@11ty/eleventy-fetch");

// Public repo details keyed by lowercase name. If GitHub can't be reached,
// the site still builds and the cards leave these details out.
module.exports = async function() {
  const { github_user } = yaml.load(fs.readFileSync("_data/profile.yaml", "utf8"));

  try {
    const repos = await EleventyFetch(`https://api.github.com/users/${github_user}/repos?per_page=100`, {
      duration: "1h",
      type: "json"
    });

    return Object.fromEntries(repos.map(repo => [repo.name.toLowerCase(), {
      stars: repo.stargazers_count,
      language: repo.language,
      updated: new Date(repo.pushed_at).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    }]));
  } catch (error) {
    console.warn("GitHub details left out:", error.message);
    return {};
  }
};
