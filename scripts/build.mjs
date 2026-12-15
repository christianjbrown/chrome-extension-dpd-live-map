// Bundles the live map page, the script on DPD's page and the service worker, and copies the static files
// into dist/, which is the folder Chrome loads with "Load unpacked".
import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

const outdir = "dist";
const mapLibrary = "node_modules/maplibre-gl/dist";

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
await build({
  entryPoints: {
    live: "src/live/main.ts",
    content: "src/content/main.ts",
    background: "src/worker.ts",
  },
  outdir,
  bundle: true,
  format: "esm",
  target: "chrome126",
  minify: false,
  sourcemap: false,
  legalComments: "inline",
  logLevel: "info",
});
await cp("static", outdir, { recursive: true });
// The map library's own worker and styles, which the page loads as files.
await cp(
  `${mapLibrary}/maplibre-gl-worker.mjs`,
  `${outdir}/maplibre-worker.js`,
);
await cp(`${mapLibrary}/maplibre-gl.css`, `${outdir}/maplibre-gl.css`);
// Its licence has to travel with it.
await cp(`${mapLibrary}/../LICENSE.txt`, `${outdir}/maplibre-license.txt`);
