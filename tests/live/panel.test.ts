import { Panel } from "../../src/live/panel";
import PAGE from "../../static/live/live.html?raw";
import { LOGO, ON_ITS_WAY, PHOTO, wordingWith } from "../fakes";

function panel(html = PAGE) {
  const page = new DOMParser().parseFromString(html, "text/html");
  const clock = {
    timeIn: (minutes: number) => (minutes === 0 ? "12:55" : "14:31"),
  };
  return {
    page,
    part: (id: string) => page.getElementById(id)!,
    panel: new Panel(page, wordingWith(clock), clock),
  };
}

describe("Panel", () => {
  it("fills the page in", () => {
    const { page, part, panel: shown } = panel();

    shown.show(ON_ITS_WAY);

    expect(page.title).toContain("14:31");
    expect(part("headline").textContent).toBe("14:31");
    expect(part("progress")).toMatchObject({
      hidden: false,
      max: 23,
      value: 4,
    });
    expect(part("facts").textContent).toContain("DriverSam Example");
    expect(part("sign-in").hidden).toBe(true);
    expect(part("updated").textContent).toBe("Updated at 12:55");
  });

  it("hides what no longer applies", () => {
    const { part, panel: shown } = panel();

    shown.show(ON_ITS_WAY);
    shown.show({ kind: "signed-out" });

    expect(part("stops").hidden).toBe(true);
    expect(part("progress").hidden).toBe(true);
    expect(part("facts").children).toHaveLength(0);
    expect(part("sign-in").hidden).toBe(false);
  });

  it("shows the sender's logo once it has loaded, and loads it once", () => {
    const { part, panel: shown } = panel();
    const logo = part("sender-logo") as HTMLImageElement;

    shown.show(ON_ITS_WAY);
    expect(logo.src).toBe(LOGO);
    expect(logo.hidden).toBe(true);

    logo.dispatchEvent(new Event("load"));
    shown.show(ON_ITS_WAY);
    expect(logo.hidden).toBe(false);

    shown.show({ ...ON_ITS_WAY, senderLogo: undefined });
    expect(logo.hidden).toBe(true);
    expect(logo.hasAttribute("src")).toBe(false);
  });

  it("shows a delivered parcel's photos once loaded, and draws them once", () => {
    const { part, panel: shown } = panel();
    const delivered = {
      kind: "not-on-a-van",
      sender: undefined,
      senderLogo: undefined,
      status: "Delivered",
      home: undefined,
      photos: [PHOTO],
    } as const;

    shown.show(delivered);
    const item = part("photos").firstElementChild as HTMLElement;
    const link = item.querySelector("a")!;
    const picture = item.querySelector("img")!;
    expect(part("photos").hidden).toBe(false);
    expect(item.hidden).toBe(true);
    expect(link).toMatchObject({ href: PHOTO.address, target: "_blank" });
    expect(picture).toMatchObject({
      src: PHOTO.address,
      alt: "Photo of the delivery: Front door",
    });

    picture.dispatchEvent(new Event("load"));
    shown.show(delivered);
    expect(part("photos").firstElementChild).toBe(item);
    expect(item.hidden).toBe(false);

    shown.show({ ...delivered, photos: [] });
    expect(part("photos").hidden).toBe(true);
    expect(part("photos").children).toHaveLength(0);
  });

  it("says how old the page is when DPD cannot be reached", () => {
    const { part, panel: shown } = panel();

    shown.lostTouch();
    expect(part("updated").textContent).toContain("Trying again shortly");

    shown.show(ON_ITS_WAY);
    shown.lostTouch();
    expect(part("updated").textContent).toContain("This is from 12:55");
    expect(part("headline").textContent).toBe("14:31");
  });

  it("fails loudly on a page without its parts", () => {
    expect(() => {
      panel("<p>Empty</p>").panel.show(ON_ITS_WAY);
    }).toThrow("The page has no #label");
  });
});
