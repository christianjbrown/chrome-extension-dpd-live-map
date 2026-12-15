import { Refresher } from "../../src/live/refresher";
import { ON_ITS_WAY } from "../fakes";

function refreshing() {
  const source = { current: vi.fn().mockResolvedValue(ON_ITS_WAY) };
  const view = { show: vi.fn(), lostTouch: vi.fn() };
  return {
    source,
    view,
    refresher: new Refresher(source, [view], [view], {
      timers: window,
      everyMs: 1000,
    }),
  };
}

describe("Refresher", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the delivery, and again after each wait", async () => {
    const { view, refresher } = refreshing();

    await refresher.look();
    expect(view.show).toHaveBeenCalledExactlyOnceWith(ON_ITS_WAY);

    await vi.advanceTimersByTimeAsync(2000);
    expect(view.show).toHaveBeenCalledTimes(3);
  });

  it("says when DPD cannot be reached, and keeps trying", async () => {
    const { source, view, refresher } = refreshing();
    source.current.mockRejectedValueOnce(new Error("offline"));

    await refresher.look();
    expect(view.lostTouch).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(1000);
    expect(view.show).toHaveBeenCalledOnce();
  });

  it("does not look twice at once, or book two looks", async () => {
    const { source, refresher } = refreshing();

    await Promise.all([refresher.look(), refresher.look()]);
    expect(source.current).toHaveBeenCalledOnce();

    await refresher.look();
    await vi.advanceTimersByTimeAsync(1000);
    expect(source.current).toHaveBeenCalledTimes(3);
  });

  it("keeps looking after a view breaks", async () => {
    const { view, refresher } = refreshing();
    view.show.mockImplementationOnce(() => {
      throw new Error("broken");
    });

    await expect(refresher.look()).rejects.toThrow("broken");
    await vi.advanceTimersByTimeAsync(1000);

    expect(view.show).toHaveBeenCalledTimes(2);
  });
});
