// The live map page: builds every part and starts looking at the delivery.
import { CONFIG } from "../config";
import { DpdPages, LivePages } from "../parcel-pages";
import { clockFormat, FormattedClock } from "./clock";
import type { Clock } from "./clock";
import type { DeliverySource } from "./delivery";
import { DeliveryMap } from "./delivery-map";
import type { MapCanvas } from "./delivery-map";
import { DpdApi } from "./dpd-api";
import { DpdDelivery } from "./dpd-delivery";
import { drawMap, drawPin } from "./map-library";
import { Panel } from "./panel";
import { parcelFacts } from "./parcel-facts";
import { Refresher } from "./refresher";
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

function buildMap(): DeliveryMap {
  const canvas = drawMap(
    MAP_ID,
    chrome.runtime.getURL(CONFIG.mapWorker),
    CONFIG.mapStyles,
    matchMedia(DARK_SCREEN),
  );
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
  const panel = buildPanel(
    new FormattedClock(
      () => Date.now(),
      clockFormat(CONFIG.locale, CONFIG.timeZone),
    ),
  );
  const refresher = new Refresher(
    buildSource(parcel),
    [panel, buildMap()],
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
