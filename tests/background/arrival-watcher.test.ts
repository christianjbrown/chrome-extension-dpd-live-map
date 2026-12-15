import { ArrivalWatcher } from "../../src/background/arrival-watcher";
import { DpdPages, LivePages } from "../../src/parcel-pages";
import { PARCEL } from "../fakes";

function watching(url: string | undefined, claimed = true) {
  const tabs = {
    get: vi.fn().mockResolvedValue({ url }),
    update: vi.fn().mockResolvedValue(undefined),
  };
  const switched = { claim: vi.fn().mockResolvedValue(claimed) };
  const live = new LivePages("chrome-extension://abc/live.html");
  const watcher = new ArrivalWatcher(
    tabs,
    switched,
    new DpdPages("https://track.example"),
    live,
  );
  return { tabs, switched, watcher, live };
}

describe("ArrivalWatcher", () => {
  it("switches DPD's page to the live map", async () => {
    const { tabs, switched, watcher, live } = watching(
      `https://track.example/parcels/${PARCEL}`,
    );

    await watcher.arrivedIn(7);

    expect(switched.claim).toHaveBeenCalledWith(7, PARCEL);
    expect(tabs.update).toHaveBeenCalledWith(7, {
      url: live.addressOf(PARCEL),
    });
  });

  it("leaves a tab alone once it has been switched", async () => {
    const { tabs, watcher } = watching(
      `https://track.example/parcels/${PARCEL}`,
      false,
    );

    await watcher.arrivedIn(7);

    expect(tabs.update).not.toHaveBeenCalled();
  });

  it("ignores the live map asking for the same image", async () => {
    const { tabs, switched, watcher } = watching(undefined);

    await watcher.arrivedIn(7);

    expect(switched.claim).not.toHaveBeenCalled();
    expect(tabs.update).not.toHaveBeenCalled();
  });
});
