# tomwigley.com

Personal site. The home page is a circuit board, and each large part opens a section. There is no framework and nothing to install: `build.js` writes plain HTML using only Node 18 or later. Cloudflare Pages runs `npm run build` and publishes `_site`.

```
npm run serve   # preview at http://localhost:8080, refresh to see changes
npm run build   # write the site to _site
npm run board   # redraw the circuit board, takes about a minute
```

## Where things are

- `content.js`: the text, including work, projects and experience
- `src/skills.js`: the skills, drawn as a circuit diagram
- `src/page.js`: the HTML, including the datasheet, timeline and folders
- `src/style.css`: colours and layout
- `src/board.js` and `src/screen.js`: the scripts that run in the browser, for the parts and for the display
- `src/board-wide.svg` and `src/board-tall.svg`: the board for wide screens and phones, both drawn by `scripts/board.js`
- `static/`: files copied as they are, such as images, fonts, icons and redirects
- `photos/`: photo galleries, which aren't on the site at the moment

The fonts are Hanken Grotesk, Martian Mono and VT323, under the SIL Open Font License in `static/fonts/LICENSE.txt`.
