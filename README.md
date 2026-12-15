# Live Map for DPD 🚚

DPD knows exactly where your parcel is. It then shows you a tiny picture of a map you can't zoom, and a cartoon van on a progress bar. This Chrome extension swaps that page for a proper one.

![A big arrival time and the stops left on the left, and a map with the van and home pinned on the right](docs/screenshot.png)

## What you get ✨

- **A real map.** Drag it, zoom it, find out which street the van is actually on. 🗺️
- **The time, nice and big.** "Arriving around 14:31", plus how long that is from now.
- **Stops left.** "18 stops before you", counting down to "You're next". Put the kettle on.
- **Who it's from,** logo and all. 📦
- **It keeps itself fresh.** Every 30 seconds or so, and the moment you come back to the tab.
- **The time is in the tab title.** So you can get on with your day and glance up.
- **Light and dark,** following your screen. 🌙

## How to use it 👀

1. Click the tracking link in DPD's email or text.
2. That's it. The tab goes straight to the live map, already signed in.

Got there another way, like typing the parcel number into DPD's site? Enter your postcode if it asks, and the tab switches over once the parcel is on a van.

Need DPD's own page, to change the delivery or leave a note? Hit **Open DPD's page**, press Back, or click the toolbar button, which flips between the two. The tab won't drag you back to the map once you've left it.

Move the map yourself and it stops following the van. **Recentre map** starts it again.

## Install it 🔧

You need [Node.js](https://nodejs.org) 22 or newer, and Chrome 126 or newer.

1. Grab the code and build it:

   ```bash
   git clone https://github.com/christianjbrown/chrome-extension-dpd-live-map.git
   cd chrome-extension-dpd-live-map
   npm ci
   npm run build
   ```

   That makes a `dist` folder, which is the actual extension.

2. Open `chrome://extensions` in Chrome.
3. Flip on **Developer mode** (top right).
4. Click **Load unpacked** and pick the `dist` folder.

To update, run `git pull`, `npm ci` and `npm run build`, then hit the reload arrow on its card.

## Good to know 🤓

- **No van until it's on a van.** Before that, and after it's delivered, you get DPD's own sentence about where the parcel is.
- **DPD does the signing in.** The link in the email does it for you, and the extension never sees your postcode. It asks DPD the same questions DPD's page does, with the sign-in Chrome already has, and that lasts about a day.
- **The van moves when DPD says so.** If it sits still for a few minutes, that's as much as DPD knows too.
- **DPD could change its page any time.** This isn't made by DPD or approved by them. If the van vanishes one day, that's probably why.

## No tracking 🔒

(Apart from the parcel.) No analytics, no ads, no accounts. It talks to DPD, to Mapbox because that's who draws DPD's map picture, and to [OpenFreeMap](https://openfreemap.org) for the map itself, which sees the area you're looking at and nothing about the parcel. The sender's logo comes from wherever DPD keeps it.

## Development 🛠️

It's TypeScript, bundled with esbuild, tested with Vitest, with [MapLibre](https://maplibre.org) drawing the map.

```bash
npm test          # the unit tests
npm run ci        # everything CI checks: format, lint, types, unused code, 100% coverage, build
```

The clever bit, such as it is: DPD never sends the van's position as data. It sends a picture drawn by Mapbox, and the picture's address lists every pin on it, van included. So `live/van-position.ts` reads the address and ignores the picture.

How it fits together, all in `src`:

- **`config.ts`** holds every setting, and `parcel-pages.ts` turns addresses into parcels and back.
- **`worker.ts`** is the service worker. `background/email-link-watcher.ts` opens the live map when you follow DPD's link. `background/arrival-watcher.ts` catches tabs that got to DPD's page anyway. `background/toolbar-button.ts` flips between the two pages.
- **`content/main.ts`** runs on the page DPD's link ends at, in case Chrome was still waking the extension up when you clicked.
- **`live/main.ts`** builds the live map page.
  - **`dpd-api.ts`**, **`parcel-facts.ts`** and **`dpd-delivery.ts`** ask DPD and turn its answers into one delivery.
  - **`refresher.ts`** does that again and again, and tells the panel and the map.
  - **`wording.ts`** picks the words and **`panel.ts`** puts them on the page.
  - **`delivery-map.ts`** places the pins, and **`map-library.ts`** is the only file that knows about MapLibre. **`style-repair.ts`** tidies a map style that would otherwise fill the console with warnings.

## Licence 📄

MIT. See [LICENSE](LICENSE).
