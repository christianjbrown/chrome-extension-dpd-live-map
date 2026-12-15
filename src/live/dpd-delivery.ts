// Puts one parcel's delivery together from DPD's answers about the parcel, the
// round it is on, and the map.
import type { Delivery, DeliverySource, OnItsWay, Place } from "./delivery";
import type { TrackingApi } from "./dpd-api";
import { numberAt, textAt } from "./json";
import type { ParcelFacts } from "./parcel-facts";

// How to read DPD's answers.
export interface Readers {
  facts(answer: unknown): ParcelFacts;
  van(imageAddress: string | undefined): Place | undefined;
}

export class DpdDelivery implements DeliverySource {
  constructor(
    private readonly api: TrackingApi,
    private readonly parcel: string,
    private readonly read: Readers,
  ) {}

  async current(): Promise<Delivery> {
    const facts = this.read.facts(await this.api.parcel(this.parcel));
    if (!facts.signedIn) return { kind: "signed-out" };
    if (facts.onAVan) return this.onItsWay(facts);
    const { sender, senderLogo, status, home } = facts;
    const photos = facts.photos.map((photo) => ({
      address: this.api.photoAddress(this.parcel, photo),
      caption: photo.caption,
    }));
    return { kind: "not-on-a-van", sender, senderLogo, status, home, photos };
  }

  private async onItsWay(facts: ParcelFacts): Promise<OnItsWay> {
    const [round, image] = await Promise.all([
      facts.route === undefined ? undefined : this.api.route(facts.route),
      this.api.mapImageAddress(this.parcel),
    ]);
    const { sender, senderLogo, slot, minutesAway, stopNumber, home } = facts;
    return {
      kind: "on-its-way",
      sender,
      senderLogo,
      driver: textAt(round, "data", "driverDisplayName"),
      slot,
      minutesAway,
      stopNumber,
      stopsDone: numberAt(round, "data", "completedDeliveryStops"),
      home,
      van: this.read.van(image),
    };
  }
}
