# HealMent website

Landing page for the HealMent app. Live at https://healment.cend.in/

Static site (no build step, hosted on GitHub Pages). Open `index.html` through any local web server to preview.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home page (hero, breathing demo, gallery, nutrition, atlas, download) |
| `privacy_policy.html` | Privacy Policy |
| `terms_of_service.html` | Terms of Service |
| `contact.html` | Contact |
| `404.html` | Shown when a page is not found |

Every page loads the same `styles.css` (colours, fonts, header, footer, buttons). The home page adds `motion.css`,
`app.js`, `motion.js`, `breath.js` (the interactive breathing scene), `atlas.js` (the 3D Emotional Atlas), `train.js` (the footer train) and `cube.js` (the store button flip). The secondary pages add only `pages.css` (page body styles) and `pages.js` (the colour
mood switcher). `404.html` uses root-relative paths because it can be served from any address.

The visitor's chosen colour mood (Dawn, Forest, Dusk or Midnight) is saved in the browser under `healment_atmosphere`
and applied on every page.

## How the home page stays fast

- Nothing blocks the first paint. All scripts are `defer`; `app.js` and `motion.js` start after the first frame.
- The hero text, buttons and phone animate in with plain CSS (`motion.css`), so the real content is visible immediately.
- Fonts are hosted in `assets/fonts/` (latin subset). The three used above the fold are preloaded.
- Draggable (used only by the 3D gallery) is fetched shortly before the gallery scrolls into view.
- Gallery screenshots ship in two sizes (`name.webp` 600 px and `name-450.webp`) chosen with `srcset`.
- Endless background animations pause while their section is off screen, and stop entirely for visitors who
  prefer reduced motion.
- On phones the heaviest paint effects (backdrop blur, SVG glow, one background orb) are switched off in `motion.css`.
- Pressing Begin in the breathing section opens the scene full screen (`breath.js`, styles at the end of `styles.css`).
  Esc, the close button or End session leaves it.
- The App Store and Google Play buttons flip like a cube on hover (`cube.js`): a spring-driven 3D turn that is built
  only while it moves and flattened again once it settles. Touch screens and reduced-motion visitors keep the plain button.
- The steam train along the bottom edge of the footer is the `<realistic-train>` component in `train.js`. It is only
  defined when the footer is about to scroll into view, only animates while it is on screen, stays still for visitors
  who prefer reduced motion, and its time of day follows the chosen colour mood.
- The page uses the normal system cursor. There are no custom cursor effects.

## Scripts

`npm run build` regenerates `sitemap.xml` (dates come from `scripts/sitemap.state.json`). Commit both files.

## Updating the app screenshots

The gallery uses the files in `assets/screenshots/ios/` (600 px wide WebP). For each screenshot also create the
450 px wide copy named `<name>-450.webp`, and keep the same file names. The lightbox lists them in `app.js`
(`ALL_IOS_SHOTS`).

## Reusing this for other app landing pages

Every mobile app landing page uses the same footer and the same three extra pages:

- Footer: logo, copyright line, links, then "App & website designed and developed by Srikanth Nandiraju" and
  "Talk to the digital twin of Srikanth Nandiraju".
- Pages: `privacy_policy.html`, `terms_of_service.html`, `contact.html` (same file names on every site).

To start a new site, copy this folder, then change the app name, store links, screenshots and the web address
(`healment.cend.in` appears in every page, `sitemap.xml`, `robots.txt`, `llms.txt` and `CNAME`), and re-read the
privacy and terms text so it matches the new app.

## Icons and art

- `assets/icons/`: colourful UI icons from the UI8 "150 Mental Health Icons" pack (Flat style).
- `assets/images/logo-healment.svg`, `og-image.jpg` (1200 x 630 link preview) and `apple-touch-icon.png` use the
  midnight look.
- `assets/svg/` and `assets/svg-library.js`: the line-art library used across the home page.
