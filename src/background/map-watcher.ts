// Switches a tab to the live map when DPD's page asks for its own map. DPD only
// answers that once you are signed in and the parcel is out for delivery, which
// is exactly when there is a van to show.
import type { ParcelPages } from "../parcel-pages";
import type { SwitchedTabs } from "./switched-tabs";

export interface Tabs {
  update(tabId: number, change: { url: string }): Promise<unknown>;
}

export interface MapRequest {
  tabId: number;
}

export interface TabAddresses {
  get(tabId: number): Promise<{ url?: string | undefined }>;
}

export class MapWatcher {
  constructor(
    private readonly tabs: Tabs & TabAddresses,
    private readonly switched: SwitchedTabs,
    private readonly dpd: ParcelPages,
    private readonly live: ParcelPages,
  ) {}

  // The live map asks DPD for the same image, so only a tab that is showing
  // DPD's own parcel page counts.
  async saw(request: MapRequest): Promise<void> {
    const { url } = await this.tabs.get(request.tabId);
    const parcel = this.dpd.parcelAt(url);
    if (parcel === undefined) return;
    if (!(await this.switched.claim(request.tabId, parcel))) return;
    await this.tabs.update(request.tabId, { url: this.live.addressOf(parcel) });
  }
}
