import { ToolbarButton } from "../../src/background/toolbar-button";
import { DpdPages, LivePages } from "../../src/parcel-pages";
import { PARCEL } from "../fakes";

const dpd = new DpdPages("https://track.example");
const live = new LivePages("chrome-extension://abc/live.html");

function button(ownPage?: string) {
  const tabs = {
    update: vi.fn().mockResolvedValue(undefined),
    create: vi.fn().mockResolvedValue(undefined),
  };
  const ownPages = { addressIn: vi.fn().mockResolvedValue(ownPage) };
  return {
    tabs,
    button: new ToolbarButton(
      tabs,
      ownPages,
      { dpd, live },
      "https://track.example",
    ),
  };
}

describe("ToolbarButton", () => {
  it("opens the live map from DPD's page", async () => {
    const { tabs, button: pressed } = button();

    await pressed.clicked({ id: 1, url: dpd.addressOf(PARCEL) });

    expect(tabs.update).toHaveBeenCalledWith(1, {
      url: live.addressOf(PARCEL),
    });
  });

  it("goes back to DPD's page from the live map", async () => {
    const { tabs, button: pressed } = button(live.addressOf(PARCEL));

    await pressed.clicked({ id: 1 });

    expect(tabs.update).toHaveBeenCalledWith(1, { url: dpd.addressOf(PARCEL) });
  });

  it.each([{ id: 1 }, {}])("opens DPD from anywhere else", async (tab) => {
    const { tabs, button: pressed } = button();

    await pressed.clicked(tab);

    expect(tabs.create).toHaveBeenCalledWith({ url: "https://track.example" });
    expect(tabs.update).not.toHaveBeenCalled();
  });
});
