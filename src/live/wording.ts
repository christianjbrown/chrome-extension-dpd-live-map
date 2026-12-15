// Turns a delivery into the words on the page.
import type { Clock } from "./clock";
import type { Delivery, NotOnAVan, OnItsWay } from "./delivery";

interface Progress {
  done: number;
  total: number;
}

export interface Words {
  // For the browser tab, so the time can be read without opening it.
  tab: string;
  label: string | undefined;
  headline: string;
  detail: string | undefined;
  stops: string | undefined;
  progress: Progress | undefined;
  facts: { name: string; value: string }[];
  needsSignIn: boolean;
}

export interface Wording {
  of(delivery: Delivery): Words;
}

const MINUTES_PER_HOUR = 60;
const TAB_NAME = "DPD live map";

const SIGNED_OUT: Words = {
  tab: `Sign in - ${TAB_NAME}`,
  label: undefined,
  headline: "Sign in to DPD first",
  detail:
    "DPD only shares the van once you have entered your postcode. This page fills itself in when you have.",
  stops: undefined,
  progress: undefined,
  facts: [],
  needsSignIn: true,
};

function duration(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${String(rest)} min`;
  return rest === 0
    ? `${String(hours)} hr`
    : `${String(hours)} hr ${String(rest)} min`;
}

// Finished stops do not include the one the driver is at now.
function stopsBefore(progress: Progress): string {
  const before = Math.max(0, progress.total - progress.done - 1);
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

function factsOf(
  named: Record<string, string | undefined>,
): { name: string; value: string }[] {
  return Object.entries(named).flatMap(([name, value]) =>
    value === undefined ? [] : [{ name, value }],
  );
}

export class DeliveryWording implements Wording {
  constructor(private readonly clock: Clock) {}

  of(delivery: Delivery): Words {
    switch (delivery.kind) {
      case "signed-out":
        return SIGNED_OUT;
      case "not-on-a-van":
        return this.notOnAVan(delivery);
      case "on-its-way":
        return this.onItsWay(delivery);
    }
  }

  private notOnAVan(delivery: NotOnAVan): Words {
    return {
      tab: TAB_NAME,
      label: undefined,
      headline: delivery.status ?? "Not on a van right now",
      detail: undefined,
      stops: undefined,
      progress: undefined,
      facts: factsOf({ From: delivery.sender }),
      needsSignIn: false,
    };
  }

  private onItsWay(delivery: OnItsWay): Words {
    const { minutesAway, slot, driver, sender, van } = delivery;
    const progress = progressOf(delivery);
    const stops = progress && stopsBefore(progress);
    const arrival =
      minutesAway === undefined ? undefined : this.clock.timeIn(minutesAway);
    return {
      tab: [arrival, stops, TAB_NAME].filter(Boolean).join(" - "),
      label: arrival && "Arriving around",
      headline: arrival ?? "On its way",
      detail:
        minutesAway === undefined ? undefined : `in ${duration(minutesAway)}`,
      stops,
      progress,
      facts: factsOf({
        Slot: slot && `${slot.from} to ${slot.to}`,
        Driver: driver,
        From: sender,
        Van: van === undefined ? "DPD isn't sharing it right now" : undefined,
      }),
      needsSignIn: false,
    };
  }
}
