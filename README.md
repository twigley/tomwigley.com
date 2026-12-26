# tomwigley.com

Personal site, built with [Eleventy](https://www.11ty.dev/) and deployed by Cloudflare Pages. It is based on the [Halide](https://github.com/danurbanowicz/halide) template by Dan Urbanowicz (MIT licence).

## Run it locally

```
npm install
npm run serve
```

The first build is slow because it converts every photo. Later builds reuse the converted files in `.cache/images`, including on Cloudflare Pages while its build cache is on.

## Where things are

- `home.njk`: home page layout
- `_data/profile.yaml`: home page text, including the list of GitHub projects
- `scripts/board.js`: draws the circuit board that is the home page, in a wide and a tall version. Each large part opens a section. Run `npm run board` after changing it
- `_data/github.js`: fetches stars and last-updated dates from GitHub at build time
- `photos.njk`: Photos page, which lists every gallery
- `projects/*.md`: one file per photo gallery
- `assets/uploads/`: source images
- `_data/settings.yaml`: site details, theme and image settings
