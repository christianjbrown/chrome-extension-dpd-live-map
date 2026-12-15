import { ARRIVED } from "../../src/messages";

describe("script on DPD's page", () => {
  it("tells the service worker the tab has arrived", async () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("chrome", { runtime: { sendMessage } });

    await import("../../src/content/main");

    expect(sendMessage).toHaveBeenCalledExactlyOnceWith(ARRIVED);
  });
});
