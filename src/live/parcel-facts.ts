// Reads DPD's answer about a parcel into the few facts the page uses.
import type { Place, Slot } from "./delivery";
import { numberAt, textAt, valueAt } from "./json";

// What DPD says about a picture, which is enough to ask for it.
interface PhotoFacts {
  key: string;
  type: string;
  caption: string | undefined;
}

export interface ParcelFacts {
  // Without a sign-in DPD still answers, but leaves the delivery details out.
  signedIn: boolean;
  onAVan: boolean;
  status: string | undefined;
  sender: string | undefined;
  senderLogo: string | undefined;
  home: Place | undefined;
  route: string | undefined;
  slot: Slot | undefined;
  stopNumber: number | undefined;
  minutesAway: number | undefined;
  photos: PhotoFacts[];
}

// DPD writes a moment as 2030-01-31 14:05:00, in UK time.
const CLOCK_TIME = / (\d{2}:\d{2})/;
const SECURE = "https://";

function clockTime(moment: string | undefined): string | undefined {
  return CLOCK_TIME.exec(moment ?? "")?.[1];
}

function slotOf(stop: unknown): Slot | undefined {
  const from = clockTime(textAt(stop, "deliveryWindowFrom"));
  const to = clockTime(textAt(stop, "deliveryWindowTo"));
  return from === undefined || to === undefined ? undefined : { from, to };
}

function homeOf(details: unknown): Place | undefined {
  const point = valueAt(details, "address", "addressPoint");
  const longitude = numberAt(point, "longitude");
  const latitude = numberAt(point, "latitude");
  if (longitude === undefined || latitude === undefined) return undefined;
  return { longitude, latitude };
}

// Only a picture from a secure site, whatever DPD sends.
function logoOf(parcel: unknown): string | undefined {
  const address = textAt(parcel, "customerImageLogo");
  return address?.startsWith(SECURE) ? address : undefined;
}

// A picture DPD gives no key or type for cannot be asked for.
function photosOf(parcel: unknown): PhotoFacts[] {
  const pictures = valueAt(parcel, "image");
  if (!Array.isArray(pictures)) return [];
  return pictures.flatMap((picture: unknown) => {
    const key = textAt(picture, "key");
    const type = textAt(picture, "type");
    if (key === undefined || type === undefined) return [];
    return [{ key, type, caption: textAt(picture, "caption") }];
  });
}

export function parcelFacts(answer: unknown): ParcelFacts {
  const parcel = valueAt(answer, "data");
  const details = valueAt(parcel, "deliveryDetails");
  const stop = valueAt(parcel, "deliveryDepot", "route", "stop");
  return {
    signedIn: typeof details === "object" && details !== null,
    onAVan: valueAt(parcel, "outForDeliveryDetails", "mapAvailable") === true,
    status: textAt(parcel, "trackingStatusCurrent"),
    sender: textAt(parcel, "shipperDetails", "customerDisplayName"),
    senderLogo: logoOf(parcel),
    home: homeOf(details),
    route: textAt(parcel, "deliveryDepot", "route", "routeCode"),
    slot: slotOf(stop),
    stopNumber: numberAt(stop, "stopNumber"),
    minutesAway: numberAt(stop, "estimatedMinsToStop"),
    photos: photosOf(parcel),
  };
}
