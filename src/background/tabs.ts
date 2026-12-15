// The parts of Chrome's tabs the service worker uses, one small piece each.
export interface TabSwitcher {
  update(tabId: number, change: { url: string }): Promise<unknown>;
}

export interface TabOpener {
  create(tab: { url: string }): Promise<unknown>;
}

export interface TabReader {
  get(tabId: number): Promise<{ url?: string | undefined }>;
}
