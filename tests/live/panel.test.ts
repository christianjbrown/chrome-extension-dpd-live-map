import { Panel } from "../../src/live/panel";
import { DeliveryWording } from "../../src/live/wording";
import PAGE from "../../static/live/live.html?raw";
import { ON_ITS_WAY } from "../fakes";

function panel(html = PAGE) {
  const page = new DOMParser().parseFromString(html, "text/html");
  const clock = {
    timeIn: (minutes: number) => (minutes === 0 ? "12:55" : "14:31"),
  };
  return {
    page,
    part: (id: string) => page.getElementById(id)!,
    panel: new Panel(page, new DeliveryWording(clock), clock),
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
