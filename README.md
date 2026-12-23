# Michael Palacio · Portfolio v23

## Publish on GitHub Pages

Copy the contents of `dist` to your existing Pages publishing folder, keeping `index.html` at its root. Commit and publish those files with your usual Pages workflow. If your workflow already publishes the dist directory, replace that directory. Keep the files and folders together and preserve your existing domain and workflow settings.

The counters are already hosted at https://alex-orbit-folio-8d754.esteemedreed8.chatgpt.site/api/counts. This build is configured for https://michaelpalaciocallaghan.github.io. Keep the hosted portfolio public for synchronization. For a different domain, add the correct origin to the hosted worker's allowlist. Changing the local copy of the worker alone has no effect on the hosted API.

## How counting works

- Each page load records a visit. Reloads and automated page loads can count. Building changes, themes and polling leave visits unchanged.
- Reactions are anonymous. Each deliberate tap adds one, even when the same person taps again. People can see totals without an account. These totals cannot identify individual visitors.
- The page refreshes the totals every five seconds while visible, on focus and when the connection returns. The same database serves both sites. Old browser totals were never combined into the new database.
- A failed action shows a pending state. Keep the tab open so it can retry. Each action has a random receipt, which prevents duplicate increments during retries. Unsent actions are retried for up to 12 hours in the tab session.

## Editing and tests

The main controls live in `dist/index.html`, the career data in `dist/journey.js` and the reaction controls in `dist/feedback.js`. The greeting uses Caveat Bold with a light sweep and small stars. The Pause button and reduced motion preferences control the effect. Edit the lettering in `dist/extras.css`.

The worker folder contains the counter handler and the drizzle folder contains its database migration. These are for reference and separate hosting. GitHub Pages only needs the contents of dist. Run `npm test` with Node 24 for local, in-memory checks that leave the live counters unchanged.

To check the published site, open both sites side by side. Add one reaction on one page and look for the matching count on the other within about five seconds. Each test tap on the live site is a real reaction.
