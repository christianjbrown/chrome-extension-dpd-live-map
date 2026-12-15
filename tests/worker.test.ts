// Drives the service worker's wiring through a fake chrome, end to end.
import { CONFIG } from "../src/config";
import { ARRIVED } from "../src/messages";
import { fakeEvent, PARCEL } from "./fakes";

const MAP = `${CONFIG.trackingApi}/map/route?size=1`;
const SIGN_IN = `${CONFIG.trackingApi}/createSession?origin=d`;
const DPD_PAGE = `${CONFIG.trackingSite}/parcels/${PARCEL}`;

// Like Chrome, only tells a listener about addresses it asked for.
function filteredEvent() {
  const listeners: { listener: (request: object) => void; urls: string[] }[] =
    [];
  return {
    addListener: (
      listener: (request: object) => void,
      filter: { urls: string[] },
    ): void => {
      listeners.push({ listener, urls: filter.urls });
    },
    fire: (url: string, request: object): void => {
      for (const { listener, urls } of listeners) {
        if (urls.some((wanted) => url.startsWith(wanted.replace("*", "")))) {
          listener(request);
        }
      }
    },
  };
}

async function load() {
  vi.resetModules();
  const chrome = {
    runtime: {
      getURL: (path: string) => `chrome-extension://abc/${path}`,
      getContexts: vi.fn().mockResolvedValue([]),
      ContextType: { TAB: "TAB" },
      onMessage: fakeEvent(),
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
    webRequest: { onBeforeRedirect: filteredEvent() },
    action: { onClicked: fakeEvent() },
  };
  vi.stubGlobal("chrome", chrome);
  await import("../src/worker");
  return chrome;
}

describe("service worker", () => {
  it("switches a tab when DPD's map loads in it", async () => {
    const chrome = await load();

    chrome.webRequest.onBeforeRedirect.fire(MAP, { tabId: 4 });

    await vi.waitFor(() => {
      expect(chrome.tabs.update).toHaveBeenCalledWith(4, {
        url: `chrome-extension://abc/live/live.html?parcel=${PARCEL}`,
      });
    });
  });

  it("opens the live map from the link in DPD's email", async () => {
    const chrome = await load();

    chrome.webRequest.onBeforeRedirect.fire(SIGN_IN, {
      tabId: 4,
      redirectUrl: `${DPD_PAGE}/next`,
    });

    await vi.waitFor(() => {
      expect(chrome.tabs.update).toHaveBeenCalledExactlyOnceWith(4, {
        url: `chrome-extension://abc/live/live.html?parcel=${PARCEL}`,
      });
    });
    expect(chrome.tabs.get).not.toHaveBeenCalled();
  });

  it("does nothing when the tab has closed", async () => {
    const chrome = await load();
    chrome.tabs.get.mockRejectedValue(new Error("No tab with id: 4"));

    chrome.webRequest.onBeforeRedirect.fire(MAP, { tabId: 4 });

    await vi.waitFor(() => {
      expect(chrome.tabs.get).toHaveBeenCalled();
    });
    expect(chrome.tabs.update).not.toHaveBeenCalled();
  });

  it("switches a tab whose page says it has arrived", async () => {
    const chrome = await load();

    chrome.runtime.onMessage.fire(ARRIVED, { tab: { id: 4 } });

    await vi.waitFor(() => {
      expect(chrome.tabs.update).toHaveBeenCalledWith(4, {
        url: `chrome-extension://abc/live/live.html?parcel=${PARCEL}`,
      });
    });
  });

  it.each([
    [ARRIVED, {}],
    [{ type: "something-else" }, { tab: { id: 4 } }],
  ])("ignores %o from %o", async (message, sender) => {
    const chrome = await load();

    chrome.runtime.onMessage.fire(message, sender);

    expect(chrome.tabs.get).not.toHaveBeenCalled();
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
