# Sunset Policy

The website: [sunset-policy.github.io](https://sunset-policy.github.io/). Plain HTML, CSS and a little JavaScript. No cookies.

- **Add a song:** a new entry at the top of `src/songs.mjs`, a 1280 × 720 still in `img/<slug>.jpg`, and its rose in `rose.js`.
- **Add a post:** a new entry at the top of `src/posts.mjs`, and the text in `src/posts/<slug>.html`.
- **Then:** `node build.mjs` writes the pages, and `node --test` checks them. Commit both.
- **Look at it:** `python3 -m http.server 8070 --bind 127.0.0.1`, then open http://localhost:8070/.

`vendor/three.js` holds only the parts of [three.js](https://threejs.org/) 0.188.0 that `dawn.js` uses, bundled with esbuild 0.28.2: `esbuild entry.js --bundle --minify --format=esm --legal-comments=eof`, where `entry.js` re-exports those names from `three`.

This repo is public. Only released songs and approved texts go in.

Made with AI.
