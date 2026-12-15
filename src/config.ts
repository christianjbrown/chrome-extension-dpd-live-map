// Every setting the extension has. Only the two entry points read it, and they
// hand each value to the part that needs it. The hosts here also have to be in
// static/manifest.json, which tests/manifest.test.ts checks.
export interface Config {
  // Where DPD shows a parcel to the person waiting for it.
  trackingSite: string;
  // Where that page gets its data.
  trackingApi: string;
  // The extension's own page, relative to the extension.
  livePage: string;
  // The script the map library runs off the main thread.
  mapWorker: string;
  // Map drawings for a light and a dark screen.
  mapStyles: { light: string; dark: string };
  // How long to wait between looks at DPD, which allows 50 a minute.
  refreshEveryMs: number;
  // The image DPD is asked to draw, whose address holds the van's position.
  mapImageSize: string;
  // Room left around the van and home, and how close the map may go in.
  mapPaddingPx: number;
  mapMaxZoom: number;
  // DPD's times are UK times, wherever the computer is.
  timeZone: string;
  locale: string;
}

export const CONFIG: Config = {
  trackingSite: "https://track.dpd.co.uk",
  trackingApi: "https://apis.track.dpd.co.uk/v1",
  livePage: "live/live.html",
  mapWorker: "maplibre-worker.js",
  mapStyles: {
    light: "https://tiles.openfreemap.org/styles/bright",
    dark: "https://tiles.openfreemap.org/styles/fiord",
  },
  refreshEveryMs: 30_000,
  mapImageSize: "600*400",
  mapPaddingPx: 90,
  mapMaxZoom: 16,
  timeZone: "Europe/London",
  locale: "en-GB",
};
