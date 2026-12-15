import manifestJson from "../static/manifest.json";
import { CONFIG } from "../src/config";

describe("manifest", () => {
  it("may reach DPD's page, its data and its map image, and nothing else", () => {
    expect(manifestJson.host_permissions).toEqual([
      `${CONFIG.trackingSite}/*`,
      `${new URL(CONFIG.trackingApi).origin}/*`,
      "https://api.mapbox.com/*",
    ]);
  });

  it("asks only to notice requests and remember switched tabs", () => {
    expect(manifestJson.permissions).toEqual(["storage", "webRequest"]);
  });

  it("runs a script only where the link in the email ends", () => {
    expect(manifestJson.content_scripts).toEqual([
      {
        matches: [`${CONFIG.trackingSite}/parcels/*/next`],
        js: ["content.js"],
        run_at: "document_start",
      },
    ]);
  });

  // The Chrome Web Store refuses a longer one.
  it("has a description short enough for the Web Store summary", () => {
    expect(manifestJson.description.length).toBeLessThanOrEqual(132);
  });
});
