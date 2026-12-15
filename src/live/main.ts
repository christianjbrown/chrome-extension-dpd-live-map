// The live map page: builds every part and starts looking at the delivery.
import type { Map as LibreMap } from "maplibre-gl";
import { CONFIG } from "../config";
import { DpdPages, LivePages } from "../parcel-pages";
import { clockFormat, FormattedClock } from "./clock";
import type { Clock } from "./clock";
import type { DeliverySource } from "./delivery";
import { DeliveryMap } from "./delivery-map";
import type { MapCanvas } from "./delivery-map";
import { DpdApi } from "./dpd-api";
import { DpdDelivery } from "./dpd-delivery";
import { KeyedLine } from "./line-key";
import { GuessView, TrailView } from "./line-views";
import type { Line } from "./line-views";
import { drawMap, drawPin } from "./map-library";
import { MapLine } from "./map-line";
import type { LineLook } from "./map-line";
import { Panel } from "./panel";
import { parcelFacts } from "./parcel-facts";
import { Refresher } from "./refresher";
import type { DeliveryView } from "./refresher";
import { QuickestDrive } from "./route-guess";
import { StoredTrail } from "./trail";
import { vanIn } from "./van-position";
import {
  DeliveryWording,
  NotOnAVanWording,
  OnItsWayWording,
  SignedOutWording,
} from "./wording";

// Names shared with static/live/live.html and live.css.
const MAP_ID = "map";
const FRAMED = "data-framed";
const FOLLOW_BUTTON = "#follow";
const DPD_LINKS = "a.dpd";
const PIN_CLASS = "pin";
const HOME_PIN = { file: "home.svg", name: "Home" };
const VAN_PIN = { file: "van.svg", name: "DPD van" };

// The lines, named after the parts of live.html that explain them.
const TRAIL_ID = "trail";
const GUESS_ID = "guess";
const TRAIL_WIDTH_PX = 5;
const GUESS_WIDTH_PX = 5;
// No line and then a space: with round ends, that is a dot.
const DOT_SPACING = 2;
const DOTS: [number, number] = [0, DOT_SPACING];

const DARK_SCREEN = "(prefers-color-scheme: dark)";
const VISIBLE: DocumentVisibilityState = "visible";

function pinPicture(pin: { file: string; name: string }): HTMLImageElement {
  const picture = document.createElement("img");
  picture.src = pin.file;
  picture.alt = pin.name;
  picture.className = PIN_CLASS;
  return picture;
}

// live.css hides the map until it is marked as framed.
function shownOnceFramed(canvas: MapCanvas): MapCanvas {
  return {
    fitBounds: (corners, options) => {
      canvas.fitBounds(corners, options);
      document.getElementById(MAP_ID)?.toggleAttribute(FRAMED, true);
    },
  };
}

// A line and its key share a colour, which live.css picks.
function buildLine(
  canvas: LibreMap,
  id: string,
  look: Omit<LineLook, "colour">,
): Line {
  const key = document.getElementById(id);
  if (key === null) throw new Error(`The page has no #${id}`);
  const colour = (): string => getComputedStyle(key).borderLeftColor;
  return new KeyedLine(new MapLine(canvas, id, { ...look, colour }), key);
}

function buildLines(canvas: LibreMap, parcel: string): DeliveryView[] {
  const guess = new GuessView(
    new QuickestDrive(
      (url, options) => fetch(url, options),
      CONFIG.routeService,
      CONFIG.routeHomeDecimals,
    ),
    buildLine(canvas, GUESS_ID, {
      widthPx: GUESS_WIDTH_PX,
      dashes: DOTS,
      credit: CONFIG.routeCredit,
    }),
  );
  const trail = new TrailView(
    new StoredTrail(
      chrome.storage.session,
      parcel,
      () => Date.now(),
      CONFIG.trailLongestGapMs,
    ),
    buildLine(canvas, TRAIL_ID, { widthPx: TRAIL_WIDTH_PX }),
  );
  return [guess, trail];
}

function buildMap(canvas: LibreMap): DeliveryMap {
  const map = new DeliveryMap(
    shownOnceFramed(canvas),
    drawPin(canvas, pinPicture(HOME_PIN)),
    drawPin(canvas, pinPicture(VAN_PIN)),
    {
      padding: CONFIG.mapPaddingPx,
      maxZoom: CONFIG.mapMaxZoom,
      animate: false,
    },
  );
  // Only a move made by hand comes with the mouse or touch event behind it.
  canvas.on("movestart", (move) => {
    if (move.originalEvent) map.stopFollowing();
  });
  canvas.on("resize", () => {
    map.keepInSight();
  });
  document.querySelector(FOLLOW_BUTTON)?.addEventListener("click", () => {
    map.follow();
  });
  return map;
}

function buildPanel(clock: Clock): Panel {
  const wording = new DeliveryWording({
    "signed-out": new SignedOutWording(),
    "not-on-a-van": new NotOnAVanWording(),
    "on-its-way": new OnItsWayWording(clock),
  });
  return new Panel(document, wording, clock);
}

function buildSource(parcel: string): DeliverySource {
  const api = new DpdApi(
    (url, options) => fetch(url, options),
    CONFIG.trackingApi,
    CONFIG.mapImageSize,
  );
  return new DpdDelivery(api, parcel, { facts: parcelFacts, van: vanIn });
}

function start(parcel: string): void {
  const dpdPage = new DpdPages(CONFIG.trackingSite).addressOf(parcel);
  for (const link of document.querySelectorAll<HTMLAnchorElement>(DPD_LINKS)) {
    link.href = dpdPage;
  }
  const canvas = drawMap(
    MAP_ID,
    chrome.runtime.getURL(CONFIG.mapWorker),
    CONFIG.mapStyles,
    matchMedia(DARK_SCREEN),
  );
  const panel = buildPanel(
    new FormattedClock(
      () => Date.now(),
      clockFormat(CONFIG.locale, CONFIG.timeZone),
    ),
  );
  const refresher = new Refresher(
    buildSource(parcel),
    [panel, buildMap(canvas), ...buildLines(canvas, parcel)],
    [panel],
    { timers: window, everyMs: CONFIG.refreshEveryMs },
  );
  // Chrome slows timers down in a tab you cannot see, so catch up on return.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === VISIBLE) void refresher.look();
  });
  void refresher.look();
}

const pages = new LivePages(chrome.runtime.getURL(CONFIG.livePage));
const parcel = pages.parcelAt(location.href);
if (parcel !== undefined) start(parcel);
