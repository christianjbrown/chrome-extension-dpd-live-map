// The words beside the map.
import type { Clock } from "./clock";
import type { Delivery } from "./delivery";
import type { DeliveryView } from "./refresher";
import type { Wording, Words } from "./wording";

export class Panel implements DeliveryView {
  private lastSeen: string | undefined;

  constructor(
    private readonly page: Document,
    private readonly wording: Wording,
    private readonly clock: Clock,
  ) {}

  show(delivery: Delivery): void {
    const words = this.wording.of(delivery);
    this.page.title = words.tab;
    this.write("label", words.label);
    this.write("headline", words.headline);
    this.write("detail", words.detail);
    this.write("stops", words.stops);
    this.drawProgress(words);
    this.listFacts(words);
    this.part("sign-in").hidden = !words.needsSignIn;
    this.lastSeen = this.clock.timeIn(0);
    this.write("updated", `Updated at ${this.lastSeen}`);
  }

  lostTouch(): void {
    this.write(
      "updated",
      this.lastSeen === undefined
        ? "Can't reach DPD. Trying again shortly."
        : `Can't reach DPD. This is from ${this.lastSeen}.`,
    );
  }

  private drawProgress(words: Words): void {
    const bar = this.part("progress") as HTMLProgressElement;
    bar.hidden = words.progress === undefined;
    if (words.progress === undefined) return;
    bar.max = words.progress.total;
    bar.value = words.progress.done;
  }

  private listFacts(words: Words): void {
    this.part("facts").replaceChildren(
      ...words.facts.flatMap(({ name, value }) => [
        this.element("dt", name),
        this.element("dd", value),
      ]),
    );
  }

  private element(tag: "dt" | "dd", text: string): HTMLElement {
    const element = this.page.createElement(tag);
    element.textContent = text;
    return element;
  }

  private write(id: string, text: string | undefined): void {
    const part = this.part(id);
    part.hidden = text === undefined;
    part.textContent = text ?? "";
  }

  private part(id: string): HTMLElement {
    const part = this.page.getElementById(id);
    if (part === null) throw new Error(`The page has no #${id}`);
    return part;
  }
}
