# כיף נס - המשחק!

A private family quiz web app (Hebrew, mobile-first). Static site served by GitHub Pages.

- All content (`data/bundle.bin`, `m/*.bin`) is AES-GCM encrypted. The key is only in the private link's `#k=` fragment, which browsers never send to the server.
- `backend/Code.gs`: optional Google Apps Script web app for the shared leaderboard and family-added questions.
- No build step: `index.html`, `app.js`, `puzzle.js`, `fx.js`, `tornado.js`, `app.css`.
