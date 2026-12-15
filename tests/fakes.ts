// Made-up deliveries and browser parts shared by the tests.
import type { Mock } from "vitest";
import type { Clock } from "../src/live/clock";
import type { OnItsWay } from "../src/live/delivery";
import {
  DeliveryWording,
  NotOnAVanWording,
  OnItsWayWording,
  SignedOutWording,
} from "../src/live/wording";

export const PARCEL = "15500000000001*20001";
export const HOME = { longitude: 0.0015, latitude: 51.4869 };
export const VAN = { longitude: -0.0105, latitude: 51.479 };
export const MAP_IMAGE =
  "https://maps.example/static/" +
  `url-${encodeURIComponent("https://api.example/map/markers/home?size=120")}(0.0015,51.4869),` +
  `url-${encodeURIComponent("https://api.example/map/markers/driver?size=120")}(-0.0105,51.479)` +
  "/auto/600x400?access_token=made-up";

export const LOGO = "https://logos.example/example-books.png";
export const PHOTO = {
  address: "https://api.example/photo.jpg",
  caption: "Front door",
};

export const ON_ITS_WAY: OnItsWay = {
  kind: "on-its-way",
  sender: "Example Books",
  senderLogo: LOGO,
  driver: "Sam Example",
  slot: { from: "14:00", to: "15:00" },
  minutesAway: 96,
  stopNumber: 23,
  stopsDone: 4,
  home: HOME,
  van: VAN,
};

export function parcelAnswer(
  change: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    data: {
      trackingStatusCurrent: "Your parcel is out for delivery",
      customerImageLogo: LOGO,
      shipperDetails: { customerDisplayName: "Example Books" },
      deliveryDetails: { address: { addressPoint: HOME } },
      outForDeliveryDetails: { mapAvailable: true },
      deliveryDepot: {
        route: {
          routeCode: "0001*1*1*3600",
          stop: {
            deliveryWindowFrom: "2030-01-31 14:00:00",
            deliveryWindowTo: "2030-01-31 15:00:00",
            stopNumber: 23,
            estimatedMinsToStop: 96,
          },
        },
      },
      ...change,
    },
  };
}

type Listener = (...args: unknown[]) => unknown;

export function fakeEvent(): {
  addListener: Mock;
  fire: (...args: unknown[]) => void;
} {
  const listeners: Listener[] = [];
  return {
    addListener: vi.fn((listener: Listener) => listeners.push(listener)),
    fire: (...args: unknown[]): void => {
      for (const listener of listeners) listener(...args);
    },
  };
}

export function wordingWith(clock: Clock): DeliveryWording {
  return new DeliveryWording({
    "signed-out": new SignedOutWording(),
    "not-on-a-van": new NotOnAVanWording(),
    "on-its-way": new OnItsWayWording(clock),
  });
}
