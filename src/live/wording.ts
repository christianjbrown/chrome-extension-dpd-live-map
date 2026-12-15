// Turns a delivery into the words on the page. Each state a delivery can be in
// has its own wording, and a new state is a new class and a line in the list.
import type { Clock } from "./clock";
import type { Delivery, NotOnAVan, OnItsWay, SignedOut } from "./delivery";

interface Progress {
  done: number;
  total: number;
}

interface Fact {
  name: string;
  value: string;
}

export interface Picture {
  address: string;
  // For anyone who cannot see it.
  description: string;
}

export interface Words {
  // For the browser tab, so the time can be read without opening it.
  tab: string;
  label?: string | undefined;
  headline: string;
  detail?: string | undefined;
  stops?: string | undefined;
  progress?: Progress | undefined;
  facts: Fact[];
  // Where the sender's logo is.
  logo?: string | undefined;
  // What the driver photographed when leaving the parcel.
  photos?: Picture[] | undefined;
  needsSignIn: boolean;
}

export interface Wording<State extends Delivery = Delivery> {
  of(delivery: State): Words;
}

type WordingByState = {
  [Kind in Delivery["kind"]]: Wording<Extract<Delivery, { kind: Kind }>>;
};

const MINUTES_PER_HOUR = 60;
// Finished stops do not include the one the driver is at now.
const STOP_UNDER_WAY = 1;
const TAB_NAME = "DPD live map";
const TAB_SEPARATOR = " - ";
const PHOTO = "Photo of the delivery";

function duration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${String(rest)} min`;
  return rest === 0
    ? `${String(hours)} hr`
    : `${String(hours)} hr ${String(rest)} min`;
}

function stopsBefore({ done, total }: Progress): string {
  const before = Math.max(0, total - done - STOP_UNDER_WAY);
  if (before === 0) return "You're next";
  return before === 1
    ? "1 stop before you"
    : `${String(before)} stops before you`;
}

function progressOf(delivery: OnItsWay): Progress | undefined {
  const { stopNumber: total, stopsDone: done } = delivery;
  return total === undefined || done === undefined
    ? undefined
    : { done: Math.min(done, total), total };
}

function factsOf(named: Record<string, string | undefined>): Fact[] {
  return Object.entries(named).flatMap(([name, value]) =>
    value === undefined ? [] : [{ name, value }],
  );
}

export class SignedOutWording implements Wording<SignedOut> {
  of(): Words {
    return {
      tab: ["Sign in", TAB_NAME].join(TAB_SEPARATOR),
      headline: "Sign in to DPD first",
      detail:
        "Follow the link in DPD's email again, or enter your postcode on their page. This page fills itself in when you have.",
      facts: [],
      needsSignIn: true,
    };
  }
}

export class NotOnAVanWording implements Wording<NotOnAVan> {
  of(delivery: NotOnAVan): Words {
    return {
      tab: TAB_NAME,
      headline: delivery.status ?? "Not on a van right now",
      facts: factsOf({ From: delivery.sender }),
      logo: delivery.senderLogo,
      photos: delivery.photos.map(({ address, caption }) => ({
        address,
        description: caption === undefined ? PHOTO : `${PHOTO}: ${caption}`,
      })),
      needsSignIn: false,
    };
  }
}

export class OnItsWayWording implements Wording<OnItsWay> {
  constructor(private readonly clock: Clock) {}

  of(delivery: OnItsWay): Words {
    const { slot, driver, sender, van } = delivery;
    const progress = progressOf(delivery);
    const stops = progress && stopsBefore(progress);
    const arrival = this.arrivalOf(delivery.minutesAway);
    return {
      ...arrival,
      tab: [arrival.label && arrival.headline, stops, TAB_NAME]
        .filter(Boolean)
        .join(TAB_SEPARATOR),
      stops,
      progress,
      facts: factsOf({
        Slot: slot && `${slot.from} to ${slot.to}`,
        Driver: driver,
        From: sender,
        Van: van === undefined ? "DPD isn't sharing it right now" : undefined,
      }),
      logo: delivery.senderLogo,
      needsSignIn: false,
    };
  }

  private arrivalOf(
    minutesAway: number | undefined,
  ): Pick<Words, "label" | "headline" | "detail"> {
    if (minutesAway === undefined) return { headline: "On its way" };
    return {
      label: "Arriving around",
      headline: this.clock.timeIn(minutesAway),
      detail: `in ${duration(minutesAway)}`,
    };
  }
}

export class DeliveryWording implements Wording {
  constructor(private readonly wordings: WordingByState) {}

  of(delivery: Delivery): Words {
    // The list has the right wording under every kind, which is more than the
    // compiler can follow through a lookup.
    return (this.wordings[delivery.kind] as Wording).of(delivery);
  }
}
