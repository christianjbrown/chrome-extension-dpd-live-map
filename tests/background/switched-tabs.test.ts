import { StoredSwitchedTabs } from "../../src/background/switched-tabs";

function tabs() {
  const items: Record<string, unknown> = {};
  return new StoredSwitchedTabs({
    get: (key) => Promise.resolve({ [key]: items[key] }),
    set: (change) => {
      Object.assign(items, change);
      return Promise.resolve();
    },
  });
}

describe("StoredSwitchedTabs", () => {
  it("is claimed once for each parcel a tab shows", async () => {
    const switched = tabs();

    expect(await switched.claim(1, "1*1")).toBe(true);
    expect(await switched.claim(1, "1*1")).toBe(false);
    expect(await switched.claim(1, "2*2")).toBe(true);
    expect(await switched.claim(2, "2*2")).toBe(true);
  });
});
