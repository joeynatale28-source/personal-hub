# Life Hub

Joey's personal dashboard. UI only: plain static HTML, CSS and JS, no build step, no backend. Settings and checkmarks save in the browser (localStorage).

- Live site: https://joeynatale28-source.github.io/personal-hub/
- Sections: Home, School, Study, Swim, Calendar, Apps, AI Dashboard (Muse), Admin (owner). Settings opens as a modal from the profile at the bottom of the sidebar.
- Built-in real data lives in `js/data.js`. Assignments and briefing history are sample data and are labelled "Sample" in the UI.
- Weather: Open-Meteo (no key) for Glen Allen, VA, with a retry fallback.

## Muse demo login
The AI account (`muse@lifehub.app`) is checked in the browser against a salted SHA-256 hash in `js/data.js`. The plaintext password is not in this public repo. This is demo auth only; real auth comes later.

## Run locally
Any static server, for example `python3 -m http.server` in this folder, then open http://localhost:8000.
