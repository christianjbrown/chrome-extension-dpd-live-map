// The key beside the map that says what a line means. It is only there while the
// line is.
import type { Line } from "./line-views";
import type { Stretch } from "./trail";

export class KeyedLine implements Line {
  constructor(
    private readonly line: Line,
    private readonly key: HTMLElement,
  ) {}

  draw(stretches: Stretch[]): void {
    this.line.draw(stretches);
    this.key.hidden = !stretches.some((stretch) => stretch.length > 1);
  }
}
