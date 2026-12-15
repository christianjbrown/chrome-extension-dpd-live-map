// Finds which of the extension's own pages a tab is showing.
import type { OwnPages } from "./toolbar-button";

export interface Contexts {
  getContexts(filter: {
    contextTypes: ["TAB"];
    tabIds: [number];
  }): Promise<{ documentUrl?: string | undefined }[]>;
}

export class OpenPages implements OwnPages {
  constructor(private readonly contexts: Contexts) {}

  async addressIn(tabId: number): Promise<string | undefined> {
    const [page] = await this.contexts.getContexts({
      contextTypes: ["TAB"],
      tabIds: [tabId],
    });
    return page?.documentUrl;
  }
}
