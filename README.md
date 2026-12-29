# כיף נס - המשחק!

A private family quiz web app (Hebrew, mobile-first). Static site served by GitHub Pages.

- All content (`data/bundle.bin`, `m/*.bin`) is AES-GCM encrypted. The key is only in the private link's `#k=` fragment, which browsers never send to the server.
- `backend/Code.gs`: optional Google Apps Script web app for the shared leaderboard and family-added questions.
- No build step: `index.html`, `app.js`, `puzzle.js`, `fx.js`, `tornado.js`, `app.css`.
- `agent.js`, `agent.css`: the secret agent dinner game. Its evening is an event log sent through the same backend (score rows with `m = 'agent'`).
- `esc/`: the escape rooms, loaded only when opened. `room-*.js` build the 3D rooms, `world.js` renders them, `puzzles.js` holds the riddles, `escape.js` runs the game. Texts, quotes and answers are in the encrypted bundle (`esc`).
