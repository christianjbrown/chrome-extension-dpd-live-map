// Drives the service worker's wiring through a fake chrome, end to end.
import { CONFIG } from "../src/config";
import { fakeEvent, PARCEL } from "./fakes";

const DPD_PAGE = `${CONFIG.trackingSite}/parcels/${PARCEL}`;

async function load() {
  vi.resetModules();
  const chrome = {
    runtime: {
      getURL: (path: string) => `chrome-extension://abc/${path}`,
      getContexts: vi.fn().mockResolvedValue([]),
      ContextType: { TAB: "TAB" },
    },
    storage: {
      session: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined),
      },
    },
    tabs: {
      get: vi.fn().mockResolvedValue({ url: DPD_PAGE }),
      update: vi.fn().mockResolvedValue({}),
      create: vi.fn().mockResolvedValue({}),
    },
    webRequest: { onBeforeRedirect: fakeEvent() },
    action: { onClicked: fakeEvent() },
  };
  vi.stubGlobal("chrome", chrome);
  await import("../src/worker");
  return chrome;
}

describe("service worker", () => {
  it("switches a tab when DPD's map loads in it", async () => {
    const chrome = await load();

    chrome.webRequest.onBeforeRedirect.fire({ tabId: 4 });

    await vi.waitFor(() => {
      expect(chrome.tabs.update).toHaveBeenCalledWith(4, {
        url: `chrome-extension://abc/live/live.html?parcel=${PARCEL}`,
      });
    });
    expect(chrome.webRequest.onBeforeRedirect.addListener).toHaveBeenCalledWith(
      expect.any(Function),
      { urls: [`${CONFIG.trackingApi}/map/route*`] },
    );
  });

  it("does nothing when the tab has closed", async () => {
    const chrome = await load();
    chrome.tabs.get.mockRejectedValue(new Error("No tab with id: 4"));

    chrome.webRequest.onBeforeRedirect.fire({ tabId: 4 });

    await vi.waitFor(() => {
      expect(chrome.tabs.get).toHaveBeenCalled();
    });
    expect(chrome.tabs.update).not.toHaveBeenCalled();
  });

  it("opens DPD when the button is pressed somewhere else", async () => {
    const chrome = await load();

    chrome.action.onClicked.fire({ id: 4 });

    await vi.waitFor(() => {
      expect(chrome.tabs.create).toHaveBeenCalledWith({
        url: CONFIG.trackingSite,
      });
    });
    expect(chrome.runtime.getContexts).toHaveBeenCalledWith({
      contextTypes: ["TAB"],
      tabIds: [4],
    });
  });
});
