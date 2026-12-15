// The two lines on the map: where the van has been, and a guess at where it will
// go. Both take a moment to work out, so each checks it is still wanted before
// it draws.
import type { Delivery, OnItsWay, Place } from "./delivery";
import type { DeliveryView } from "./refresher";
import type { RouteGuess } from "./route-guess";
import type { Stretch, Trail } from "./trail";

export interface Line {
  draw(stretches: Stretch[]): void;
}

function endsOf(delivery: Delivery): Partial<Pick<OnItsWay, "van" | "home">> {
  return delivery.kind === "on-its-way" ? delivery : {};
}

export class TrailView implements DeliveryView {
  constructor(
    private readonly trail: Trail,
    private readonly line: Line,
  ) {}

  show(delivery: Delivery): void {
    void this.update(endsOf(delivery).van);
  }

  private async update(van: Place | undefined): Promise<void> {
    this.line.draw(await (van ? this.trail.add(van) : this.trail.soFar()));
  }
}

export class GuessView implements DeliveryView {
  private guessedFrom: string | undefined;

  constructor(
    private readonly guess: RouteGuess,
    private readonly line: Line,
  ) {}

  show(delivery: Delivery): void {
    const { van, home } = endsOf(delivery);
    if (van === undefined || home === undefined) {
      this.guessedFrom = undefined;
      this.line.draw([]);
      return;
    }
    void this.update(van, home);
  }

  // A van that has not moved has the same way to go, so nobody is asked again.
  private async update(van: Place, home: Place): Promise<void> {
    const from = JSON.stringify([van, home]);
    if (from === this.guessedFrom) return;
    this.guessedFrom = from;
    let stretches: Stretch[] = [];
    try {
      stretches = [await this.guess.between(van, home)];
    } catch {
      // No guess is better than an old one. The next look tries again.
    }
    if (this.guessedFrom !== from) return;
    if (stretches.length === 0) this.guessedFrom = undefined;
    this.line.draw(stretches);
  }
}
