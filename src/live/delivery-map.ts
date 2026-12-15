// The map: a pin for home, a pin for the van, and a view that keeps both in
// sight until you move the map yourself.
import type { Delivery, Place } from "./delivery";
import type { DeliveryView } from "./refresher";

type Point = [longitude: number, latitude: number];

export interface FitOptions {
  padding: number;
  maxZoom: number;
}

export interface MapCanvas {
  fitBounds(corners: [Point, Point], options: FitOptions): unknown;
}

export interface Pin {
  place(point: Point): void;
  remove(): void;
}

export class DeliveryMap implements DeliveryView {
  private places: Place[] = [];
  private following = true;

  constructor(
    private readonly map: MapCanvas,
    private readonly home: Pin,
    private readonly van: Pin,
    private readonly fit: FitOptions,
  ) {}

  show(delivery: Delivery): void {
    const home = delivery.kind === "signed-out" ? undefined : delivery.home;
    const van = delivery.kind === "on-its-way" ? delivery.van : undefined;
    this.move(this.home, home);
    this.move(this.van, van);
    this.places = [home, van].filter((place) => place !== undefined);
    this.keepInSight();
  }

  // The pins stay where they were last seen, and the panel says so.
  lostTouch(): void {
    // Nothing on the map changes.
  }

  // You dragged or zoomed the map, so it stops moving by itself.
  stopFollowing(): void {
    this.following = false;
  }

  follow(): void {
    this.following = true;
    this.frame();
  }

  // For when the map changes size, or the pins move.
  keepInSight(): void {
    if (this.following) this.frame();
  }

  private move(pin: Pin, place: Place | undefined): void {
    if (place === undefined) pin.remove();
    else pin.place([place.longitude, place.latitude]);
  }

  private frame(): void {
    if (this.places.length === 0) return;
    const longitudes = this.places.map((place) => place.longitude);
    const latitudes = this.places.map((place) => place.latitude);
    this.map.fitBounds(
      [
        [Math.min(...longitudes), Math.min(...latitudes)],
        [Math.max(...longitudes), Math.max(...latitudes)],
      ],
      this.fit,
    );
  }
}
