// The service worker: notices the link in DPD's email being followed and DPD's
// page for a parcel being shown, and answers the toolbar button.
import { ArrivalWatcher } from "./background/arrival-watcher";
import { EmailLinkWatcher } from "./background/email-link-watcher";
import { OpenPages } from "./background/open-pages";
import { StoredSwitchedTabs } from "./background/switched-tabs";
import { ToolbarButton } from "./background/toolbar-button";
import { CONFIG } from "./config";
import { DPD_PATHS } from "./dpd-paths";
import { isArrived } from "./messages";
import { DpdPages, LivePages } from "./parcel-pages";

const dpd = new DpdPages(CONFIG.trackingSite);
const live = new LivePages(chrome.runtime.getURL(CONFIG.livePage));
const switched = new StoredSwitchedTabs(chrome.storage.session);
const emailLink = new EmailLinkWatcher(chrome.tabs, switched, dpd, live);
const arrivals = new ArrivalWatcher(chrome.tabs, switched, dpd, live);
const ownPages = new OpenPages({
  getContexts: (filter) =>
    chrome.runtime.getContexts({
      ...filter,
      contextTypes: [chrome.runtime.ContextType.TAB],
    }),
});
const button = new ToolbarButton(
  chrome.tabs,
  ownPages,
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

// The sign-in behind the link in the email answers with a redirect to the parcel.
chrome.webRequest.onBeforeRedirect.addListener(
  (request) => {
    void ignoringClosedTab(emailLink.saw(request));
  },
  {
    urls: [`${CONFIG.trackingApi}${DPD_PATHS.signIn}*`],
    types: ["main_frame"],
  },
);

// DPD's page only gets its map once you are signed in and the parcel is out for
// delivery, which is exactly when there is a van to show. DPD answers with a
// redirect to the drawn image; a refusal fires a different event.
chrome.webRequest.onBeforeRedirect.addListener(
  (request) => {
    void ignoringClosedTab(arrivals.arrivedIn(request.tabId));
  },
  { urls: [`${CONFIG.trackingApi}${DPD_PATHS.mapImage}*`] },
);

chrome.runtime.onMessage.addListener((message, sender) => {
  if (!isArrived(message) || sender.tab?.id === undefined) return;
  void ignoringClosedTab(arrivals.arrivedIn(sender.tab.id));
});

chrome.action.onClicked.addListener((tab) => {
  void ignoringClosedTab(button.clicked(tab));
});
