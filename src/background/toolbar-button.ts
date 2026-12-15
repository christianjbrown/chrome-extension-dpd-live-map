// What the toolbar button does: on a DPD parcel it opens the live map in that
// tab, on the live map it goes back to DPD, and anywhere else it opens DPD.
import type { ParcelPages } from "../parcel-pages";

export interface ClickedTab {
  id?: number | undefined;
  url?: string | undefined;
}

// Chrome hides the address of a tab on one of the extension's own pages, but
// the extension can still look its own pages up.
export interface OwnPages {
  addressIn(tabId: number): Promise<string | undefined>;
}

export interface ButtonTabs {
  update(tabId: number, change: { url: string }): Promise<unknown>;
  create(tab: { url: string }): Promise<unknown>;
}

export class ToolbarButton {
  constructor(
    private readonly tabs: ButtonTabs,
    private readonly ownPages: OwnPages,
    private readonly pages: { dpd: ParcelPages; live: ParcelPages },
    private readonly dpdHome: string,
  ) {}

  async clicked(tab: ClickedTab): Promise<void> {
    const url = await this.otherPage(tab);
    if (tab.id === undefined || url === undefined) {
      await this.tabs.create({ url: this.dpdHome });
      return;
    }
    await this.tabs.update(tab.id, { url });
  }

  private async otherPage(tab: ClickedTab): Promise<string | undefined> {
    const { dpd, live } = this.pages;
    const onDpd = dpd.parcelAt(tab.url);
    if (onDpd !== undefined) return live.addressOf(onDpd);
    if (tab.id === undefined) return undefined;
    const onLive = live.parcelAt(await this.ownPages.addressIn(tab.id));
    return onLive === undefined ? undefined : dpd.addressOf(onLive);
  }
}
