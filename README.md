# The History of Recording

An immersive, scrolling history of recorded sound—from the phonautograph's soot traces to streaming and generative audio. The page combines archival photography, editorial graphics, scroll-based storytelling, and original interactive sound demonstrations made with the Web Audio API.

## What is included

- A responsive, museum-style timeline spanning 1857 to the present
- Archival images of the phonograph, early disc, reel-to-reel tape, cassette, Walkman, and compact disc
- Nine playable sound demonstrations that recreate the broad sonic character of major recording media without using copyrighted samples
- Accessible navigation, captions, focus states, reduced-motion support, and descriptive image text
- A bespoke social-sharing preview and full source/credit section

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

For a production build:

```bash
npm run build
```

For the GitHub Pages static export:

```bash
npm run build:pages
```

The export is written to `pages-dist` with all links and assets adjusted for the `/HistoryofRecording/` project path.

## GitHub Pages

The repository includes a GitHub Actions workflow that builds and deploys the static export whenever `main` changes. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. The published address is:

`https://ebbanflo.github.io/HistoryofRecording/`

## How the audio works

The listening examples are synthesized in the browser when a visitor presses play. Oscillators, filters, controlled noise, saturation, wow/flutter, and compression demonstrate how cylinders, discs, tape, cassettes, digital audio, and streams can shape the same six-note phrase. No third-party audio files or copyrighted recordings are included.

## Research and media credits

Historical framing draws primarily from the [Library of Congress recorded-sound timeline](https://www.loc.gov/programs/national-recording-preservation-plan/tools-and-resources/historical-background/timeline/) and the Smithsonian National Museum of American History's [Hear My Voice](https://americanhistory.si.edu/explore/exhibitions/hear-my-voice/online) exhibition.

Archival media is stored locally in `public/media` and credited on-page:

- Thomas Edison and phonograph — Library of Congress, public domain
- 1897 Berliner disc — Wikimedia Commons, GFDL
- c. 1960 tape recorder — Daderot/Wisconsin Historical Museum, public domain
- Compact cassette — Shams948, CC0
- Sony Walkman WM-2 — Esa Sorjonen, attribution license
- Compact disc — Sarahginny, public domain

## Project structure

- `app/page.tsx` — narrative, interactions, and audio synthesis
- `app/globals.css` — responsive editorial design and motion
- `app/layout.tsx` — document title, description, icons, and social metadata
- `public/media` — credited archival imagery
- `public/og.png` — generated social-preview artwork
- `scripts/build-pages.mjs` — creates the server-free GitHub Pages edition
- `.github/workflows/deploy-pages.yml` — builds and publishes GitHub Pages

Built as an educational, non-commercial history of recorded music and sound.
