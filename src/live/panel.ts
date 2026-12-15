// The words beside the map.
import type { Clock } from "./clock";
import type { Delivery } from "./delivery";
import type { DeliveryView, OutageView } from "./refresher";
import type { Picture, Wording, Words } from "./wording";

// The ids of the parts in static/live/live.html.
const PART = {
  label: "label",
  headline: "headline",
  detail: "detail",
  stops: "stops",
  progress: "progress",
  facts: "facts",
  logo: "sender-logo",
  photos: "photos",
  signIn: "sign-in",
  updated: "updated",
} as const;

type PartId = (typeof PART)[keyof typeof PART];

const NEW_TAB = "_blank";

export class Panel implements DeliveryView, OutageView {
  private lastSeen: string | undefined;
  private photosShown = "";

  constructor(
    private readonly page: Document,
    private readonly wording: Wording,
    private readonly clock: Clock,
  ) {}

  show(delivery: Delivery): void {
    const words = this.wording.of(delivery);
    this.page.title = words.tab;
    this.write(PART.label, words.label);
    this.write(PART.headline, words.headline);
    this.write(PART.detail, words.detail);
    this.write(PART.stops, words.stops);
    this.drawProgress(words);
    this.listFacts(words);
    this.drawLogo(words.logo);
    this.drawPhotos(words.photos ?? []);
    this.part(PART.signIn).hidden = !words.needsSignIn;
    this.lastSeen = this.clock.timeIn(0);
    this.write(PART.updated, `Updated at ${this.lastSeen}`);
  }

  lostTouch(): void {
    this.write(
      PART.updated,
      this.lastSeen === undefined
        ? "Can't reach DPD. Trying again shortly."
        : `Can't reach DPD. This is from ${this.lastSeen}.`,
    );
  }

  private drawProgress(words: Words): void {
    const bar = this.part(PART.progress) as HTMLProgressElement;
    bar.hidden = words.progress === undefined;
    if (words.progress === undefined) return;
    bar.max = words.progress.total;
    bar.value = words.progress.done;
  }

  private listFacts(words: Words): void {
    this.part(PART.facts).replaceChildren(
      ...words.facts.flatMap(({ name, value }) => [
        this.element("dt", name),
        this.element("dd", value),
      ]),
    );
  }

  // The picture is only touched when it changes, so it never flickers, and it
  // stays hidden until it has loaded in case it never does.
  private drawLogo(address: string | undefined): void {
    const logo = this.part(PART.logo) as HTMLImageElement;
    if (address === undefined) {
      logo.hidden = true;
      logo.removeAttribute("src");
      return;
    }
    if (logo.src === address) return;
    logo.hidden = true;
    logo.onload = () => {
      logo.hidden = false;
    };
    logo.src = address;
  }

  // Drawn again only when the photos change, so they never flicker.
  private drawPhotos(photos: Picture[]): void {
    const wanted = JSON.stringify(photos);
    if (wanted === this.photosShown) return;
    this.photosShown = wanted;
    const list = this.part(PART.photos);
    list.hidden = photos.length === 0;
    list.replaceChildren(...photos.map((photo) => this.photo(photo)));
  }

  // A photo opens full size in its own tab, and takes no room until it has
  // loaded in case it never does.
  private photo({ address, description }: Picture): HTMLElement {
    const picture = this.page.createElement("img");
    picture.alt = description;
    const link = this.page.createElement("a");
    link.href = address;
    link.target = NEW_TAB;
    link.append(picture);
    const item = this.page.createElement("li");
    item.hidden = true;
    item.append(link);
    picture.onload = () => {
      item.hidden = false;
    };
    picture.src = address;
    return item;
  }

  private element(tag: "dt" | "dd", text: string): HTMLElement {
    const element = this.page.createElement(tag);
    element.textContent = text;
    return element;
  }

  private write(id: PartId, text: string | undefined): void {
    const part = this.part(id);
    part.hidden = text === undefined;
    part.textContent = text ?? "";
  }

  private part(id: PartId): HTMLElement {
    const part = this.page.getElementById(id);
    if (part === null) throw new Error(`The page has no #${id}`);
    return part;
  }
}
