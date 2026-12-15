// What the page knows about a delivery at one moment.
export interface Place {
  longitude: number;
  latitude: number;
}

// The hour DPD promised, as clock times such as 14:05.
export interface Slot {
  from: string;
  to: string;
}

export interface OnItsWay {
  kind: "on-its-way";
  sender: string | undefined;
  senderLogo: string | undefined;
  driver: string | undefined;
  slot: Slot | undefined;
  minutesAway: number | undefined;
  stopNumber: number | undefined;
  stopsDone: number | undefined;
  home: Place | undefined;
  van: Place | undefined;
}

// A picture the driver took of where the parcel was left.
interface Photo {
  address: string;
  caption: string | undefined;
}

// Not on a van: still in a depot, or already delivered. DPD's own sentence says
// which.
export interface NotOnAVan {
  kind: "not-on-a-van";
  sender: string | undefined;
  senderLogo: string | undefined;
  status: string | undefined;
  home: Place | undefined;
  photos: readonly Photo[];
}

export interface SignedOut {
  kind: "signed-out";
}

export type Delivery = OnItsWay | NotOnAVan | SignedOut;

export interface DeliverySource {
  current(): Promise<Delivery>;
}
