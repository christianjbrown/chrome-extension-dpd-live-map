// Opens the live map straight from the link in DPD's email or text. That link
// signs you in and then sends the tab on to DPD's page for the parcel, so the
// tab can go to the live map instead, before DPD's page has even loaded.
import type { ParcelPages } from "../parcel-pages";
import type { SwitchedTabs } from "./switched-tabs";
import type { TabSwitcher } from "./tabs";

export interface SignInRedirect {
  tabId: number;
  redirectUrl: string;
}

export class EmailLinkWatcher {
  constructor(
    private readonly tabs: TabSwitcher,
    private readonly switched: SwitchedTabs,
    private readonly dpd: ParcelPages,
    private readonly live: ParcelPages,
  ) {}

  // Following the link always opens the live map, even in a tab that showed it
  // before. Claiming the tab is what lets you go on to DPD's page and stay.
  async saw(redirect: SignInRedirect): Promise<void> {
    const parcel = this.dpd.parcelAt(redirect.redirectUrl);
    if (parcel === undefined) return;
    await this.switched.claim(redirect.tabId, parcel);
    await this.tabs.update(redirect.tabId, {
      url: this.live.addressOf(parcel),
    });
  }
}
