// Switches a tab showing DPD's page for a parcel to the live map, the first time
// it shows that parcel.
import type { ParcelPages } from "../parcel-pages";
import type { SwitchedTabs } from "./switched-tabs";
import type { TabReader, TabSwitcher } from "./tabs";

export class ArrivalWatcher {
  constructor(
    private readonly tabs: TabReader & TabSwitcher,
    private readonly switched: SwitchedTabs,
    private readonly dpd: ParcelPages,
    private readonly live: ParcelPages,
  ) {}

  // The live map asks DPD for the same image as DPD's page, so what counts is
  // what the tab is showing.
  async arrivedIn(tabId: number): Promise<void> {
    const { url } = await this.tabs.get(tabId);
    const parcel = this.dpd.parcelAt(url);
    if (parcel === undefined) return;
    if (!(await this.switched.claim(tabId, parcel))) return;
    await this.tabs.update(tabId, { url: this.live.addressOf(parcel) });
  }
}
