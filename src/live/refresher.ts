// Looks at the delivery again and again, and tells the page what it found. The
// next look is booked once the last one is over, so a slow answer never piles up.
import type { Delivery, DeliverySource } from "./delivery";

export interface DeliveryView {
  show(delivery: Delivery): void;
}

export interface OutageView {
  // DPD could not be reached, so what is on the page is the last known.
  lostTouch(): void;
}

export interface Timers {
  setTimeout(callback: () => void, delayMs: number): number;
  clearTimeout(timer: number | undefined): void;
}

export class Refresher {
  private looking = false;
  private next: number | undefined;

  constructor(
    private readonly source: DeliverySource,
    private readonly views: DeliveryView[],
    private readonly outages: OutageView[],
    private readonly timing: { timers: Timers; everyMs: number },
  ) {}

  async look(): Promise<void> {
    if (this.looking) return;
    this.looking = true;
    this.timing.timers.clearTimeout(this.next);
    try {
      await this.tellViews();
    } finally {
      this.looking = false;
      this.next = this.timing.timers.setTimeout(() => {
        void this.look();
      }, this.timing.everyMs);
    }
  }

  private async tellViews(): Promise<void> {
    let delivery: Delivery;
    try {
      delivery = await this.source.current();
    } catch {
      for (const view of this.outages) view.lostTouch();
      return;
    }
    for (const view of this.views) view.show(delivery);
  }
}
