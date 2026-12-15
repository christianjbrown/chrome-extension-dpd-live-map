// The service worker: notices DPD's map being loaded, and answers the toolbar
// button.
import { MapWatcher } from "./background/map-watcher";
import { OpenPages } from "./background/open-pages";
import { StoredSwitchedTabs } from "./background/switched-tabs";
import { ToolbarButton } from "./background/toolbar-button";
import { CONFIG } from "./config";
import { DpdPages, LivePages } from "./parcel-pages";

const dpd = new DpdPages(CONFIG.trackingSite);
const live = new LivePages(chrome.runtime.getURL(CONFIG.livePage));
const watcher = new MapWatcher(
  chrome.tabs,
  new StoredSwitchedTabs(chrome.storage.session),
  dpd,
  live,
);
const button = new ToolbarButton(
  chrome.tabs,
  new OpenPages({
    getContexts: (filter) =>
      chrome.runtime.getContexts({
        ...filter,
        contextTypes: [chrome.runtime.ContextType.TAB],
      }),
  }),
  { dpd, live },
  CONFIG.trackingSite,
);

// A tab can close while any of this is under way, and then there is nothing
// left to switch.
async function ignoringClosedTab(work: Promise<void>): Promise<void> {
  try {
    await work;
  } catch {
    // Nothing to do.
  }
}

// DPD answers the map with a redirect to the drawn image. Anything else is a
// refusal, and fires a different event.
chrome.webRequest.onBeforeRedirect.addListener(
  (request) => {
    void ignoringClosedTab(watcher.saw(request));
  },
  { urls: [`${CONFIG.trackingApi}/map/route*`] },
);

chrome.action.onClicked.addListener((tab) => {
  void ignoringClosedTab(button.clicked(tab));
});
