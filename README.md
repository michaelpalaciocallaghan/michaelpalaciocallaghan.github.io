# Michael Palacio · Portfolio v24

## Publish on GitHub Pages

Copy the contents of `dist` to your existing Pages publishing folder, keeping `index.html` at its root. Commit and publish those files with your usual Pages workflow. If your workflow already publishes the dist directory, replace that directory. Keep the files and folders together and preserve your existing domain and workflow settings.

The counters are already hosted at https://alex-orbit-folio-8d754.esteemedreed8.chatgpt.site/api/counts. This build is configured for https://michaelpalaciocallaghan.github.io. Keep the hosted portfolio public for synchronization. For a different domain, add the correct origin to the hosted worker's allowlist. Changing the local copy of the worker alone has no effect on the hosted API.

## How counting works

- Each page load records a visit. Reloads and automated page loads can count. Building changes, themes and polling leave visits unchanged.
- Reactions are anonymous. Each deliberate tap adds one, even when the same person taps again. People can see totals without an account. These totals cannot identify individual visitors.
- The page refreshes the totals every five seconds while visible, on focus and when the connection returns. The same database serves both sites. Old browser totals were never combined into the new database.
- A failed action shows a pending state. Keep the tab open so it can retry. Each action has a random receipt, which prevents duplicate increments during retries. Unsent actions are retried for up to 12 hours in the tab session.

## Looks

There are three environments (Normal, Christmas and New Year), each with a light and a dark theme.

- `dist/environment.js` lists the six looks: artwork, selection glow and firework colours. New visitors start in Christmas; change the fallback there when the season ends.
- `dist/theme.css` holds every page colour as a token, with one block per look.
- `dist/halo.js` paints the glow from each building's outline, so it always fits the building.
- `dist/fireworks.js` runs the New Year sky, and `dist/outdoors.js` runs the lights, snow and foliage in one shared loop.
- `tools/bake-scenes.py` creates the images in `dist/night` and `dist/newyear` from the daytime artwork. Run it again only if you replace a `campus` image. It needs Python with Pillow, NumPy and OpenCV.

The Christmas greeting font contains only the letters in "Merry Christmas!". The New Year font contains the letters of its greeting and all digits, so the year can be changed in `dist/index.html`.

## Editing and tests

The page is in `dist/index.html`, the career data in `dist/journey.js` and the reaction controls in `dist/feedback.js`. After editing a script or stylesheet, raise the `?v=` number in `index.html`. There is no build step: `dist` is published as it is.

Use `npm run preview` to work locally. It uses temporary, in-memory counters, so reloads never add to the live totals. Opening `index.html` directly may reach the live counters.

The worker folder contains the counter handler and the drizzle folder contains its database migration. These are for reference and separate hosting. GitHub Pages only needs the contents of dist. Run `npm test` with Node 24 to check the counters in memory, plus the page scripts, links, icons and artwork. It leaves the live counters unchanged.

To check the published site, open both sites side by side. Add one reaction on one page and look for the matching count on the other within about five seconds. Each test tap on the live site is a real reaction.
