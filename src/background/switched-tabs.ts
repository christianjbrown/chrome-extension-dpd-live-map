// Remembers which tabs were already switched to the live map, so going back to
// DPD's page stays there instead of bouncing straight out again. Kept in session
// storage because Chrome stops the service worker whenever it is idle.
export interface SwitchedTabs {
  // True the first time a tab shows a parcel, false after that.
  claim(tabId: number, parcel: string): Promise<boolean>;
}

export interface SessionStorage {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

const KEY_PREFIX = "switched-tab-";

export class StoredSwitchedTabs implements SwitchedTabs {
  constructor(private readonly storage: SessionStorage) {}

  async claim(tabId: number, parcel: string): Promise<boolean> {
    const key = `${KEY_PREFIX}${String(tabId)}`;
    const stored = await this.storage.get(key);
    if (stored[key] === parcel) return false;
    await this.storage.set({ [key]: parcel });
    return true;
  }
}
