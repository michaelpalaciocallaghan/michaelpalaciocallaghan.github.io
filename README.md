# Michael Palacio • Career portfolio

Extract the ZIP and open `dist/index.html` in a current browser. Keep the assets and folders together. The site uses plain HTML, CSS and JavaScript, with no installation or build step required.

To preview over HTTP with Python installed, open a terminal in the extracted folder and run the following command.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit http://127.0.0.1:8000/ and press Ctrl+C in the terminal when finished. On Windows, use `py` if needed. To publish independently, serve the contents of `dist` at the root of a static site. The included résumé is downloadable by anyone who can view that site.

## Editing

- `dist/journey.js` contains the five career stops followed by the Austin home. Edit role descriptions, dates and company links here.
- `dist/index.html` contains the navigation and bio. Replace `dist/resume.pdf` to update the résumé.
- `dist/main.css` styles both themes. The light mode background uses `dist/daylight.webp`.
- `dist/ui.js` handles selection, dragging, the timeline and dialogs.
- `dist/outdoors.js` draws seasonal motion above the fixed illustrations. Tree positions use a 1536 × 1024 coordinate system. Adjust the crown positions in `groves` if replacing a building. The two flags use the poles in `campus1.webp`.
- `dist/campus0.webp` through `dist/campus5.webp` are the full illustrations. The corresponding previews live in `dist/thumbs`. Keep the 3:2 aspect ratio and transparent edges. See `dist/credits.html` and `dist/OFL.txt` for credits and font terms.

## Quick checks

Run `npm run build` with Node.js installed for optional JavaScript syntax checks. The command requires no dependencies. Use the arrow keys or timeline to change locations. Champlain has autumn leaves, Vermont has snow and waving flags, and the other scenes have summer foliage. The pause button controls the outdoor effects. Reduced motion starts with effects off. Clicking the building opens personal experience and the round information button opens the organization overview.
"# Michael-Palacio-Portfolio" 
