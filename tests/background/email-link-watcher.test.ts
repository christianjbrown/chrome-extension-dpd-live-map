import { EmailLinkWatcher } from "../../src/background/email-link-watcher";
import { DpdPages, LivePages } from "../../src/parcel-pages";
import { PARCEL } from "../fakes";

function watching(claimed = true) {
  const tabs = { update: vi.fn().mockResolvedValue(undefined) };
  const switched = { claim: vi.fn().mockResolvedValue(claimed) };
  const live = new LivePages("chrome-extension://abc/live.html");
  const watcher = new EmailLinkWatcher(
    tabs,
    switched,
    new DpdPages("https://track.example"),
    live,
  );
  return { tabs, switched, watcher, live };
}

describe("EmailLinkWatcher", () => {
  it.each([true, false])(
    "opens the live map, first time in the tab or not (%s)",
    async (claimed) => {
      const { tabs, switched, watcher, live } = watching(claimed);

      await watcher.saw({
        tabId: 7,
        redirectUrl: `https://track.example/parcels/${PARCEL}/next`,
      });

      expect(switched.claim).toHaveBeenCalledWith(7, PARCEL);
      expect(tabs.update).toHaveBeenCalledWith(7, {
        url: live.addressOf(PARCEL),
      });
    },
  );

  it("leaves a link that leads to no parcel alone", async () => {
    const { tabs, switched, watcher } = watching();

    await watcher.saw({ tabId: 7, redirectUrl: "https://track.example/" });

    expect(switched.claim).not.toHaveBeenCalled();
    expect(tabs.update).not.toHaveBeenCalled();
  });
});
