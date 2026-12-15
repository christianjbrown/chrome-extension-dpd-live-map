// The live map page: builds every part and starts looking at the delivery.
import { CONFIG } from "../config";
import { DpdPages, LivePages } from "../parcel-pages";
import { UkClock } from "./clock";
import { DeliveryMap } from "./delivery-map";
import { DpdApi } from "./dpd-api";
import { DpdDelivery } from "./dpd-delivery";
import { drawMap, MapPin } from "./map-library";
import { Panel } from "./panel";
import { Refresher } from "./refresher";
import { DeliveryWording } from "./wording";

const VISIBLE = "visible";
const MAP_ELEMENT = "map";

function pinPicture(file: string, name: string): HTMLImageElement {
  const picture = document.createElement("img");
  picture.src = file;
  picture.alt = name;
  picture.className = "pin";
  return picture;
}

function buildMap(): DeliveryMap {
  const canvas = drawMap(
    MAP_ELEMENT,
    chrome.runtime.getURL(CONFIG.mapWorker),
    CONFIG.mapStyles,
    matchMedia("(prefers-color-scheme: dark)"),
  );
  const map = new DeliveryMap(
    canvas,
    new MapPin(canvas, pinPicture("home.svg", "Home")),
    new MapPin(canvas, pinPicture("van.svg", "DPD van")),
    { padding: CONFIG.mapPaddingPx, maxZoom: CONFIG.mapMaxZoom },
  );
  // Only a move made by hand comes with the mouse or touch event behind it.
  canvas.on("movestart", (move) => {
    if (move.originalEvent) map.stopFollowing();
  });
  canvas.on("resize", () => {
    map.keepInSight();
  });
  document.querySelector("#follow")?.addEventListener("click", () => {
    map.follow();
  });
  return map;
}

function start(parcel: string): void {
  const dpdPage = new DpdPages(CONFIG.trackingSite).addressOf(parcel);
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a.dpd")) {
    link.href = dpdPage;
  }
  const clock = new UkClock(() => Date.now(), CONFIG.locale, CONFIG.timeZone);
  const api = new DpdApi(
    (url, options) => fetch(url, options),
    CONFIG.trackingApi,
    CONFIG.mapImageSize,
  );
  const refresher = new Refresher(
    new DpdDelivery(api, parcel),
    [new Panel(document, new DeliveryWording(clock), clock), buildMap()],
    window,
    CONFIG.refreshEveryMs,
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
