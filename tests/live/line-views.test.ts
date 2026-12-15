import type { Place } from "../../src/live/delivery";
import { KeyedLine } from "../../src/live/line-key";
import { GuessView, TrailView } from "../../src/live/line-views";
import { HOME, ON_ITS_WAY, VAN } from "../fakes";

const ROUTE = [VAN, HOME];
const MOVED = { longitude: -0.008, latitude: 51.48 };
const DELIVERED = {
  kind: "not-on-a-van" as const,
  sender: undefined,
  senderLogo: undefined,
  status: "Delivered",
  home: HOME,
  photos: [],
};

const line = () => ({ draw: vi.fn() });

describe("TrailView", () => {
  it("adds where the van is, and keeps the trail once it is gone", async () => {
    const trail = {
      add: vi.fn(() => Promise.resolve([[VAN]])),
      soFar: vi.fn(() => Promise.resolve([[VAN, HOME]])),
    };
    const drawn = line();
    const view = new TrailView(trail, drawn);

    view.show(ON_ITS_WAY);
    await vi.waitFor(() => {
      expect(drawn.draw).toHaveBeenLastCalledWith([[VAN]]);
    });
    expect(trail.add).toHaveBeenCalledExactlyOnceWith(VAN);

    view.show(DELIVERED);
    await vi.waitFor(() => {
      expect(drawn.draw).toHaveBeenLastCalledWith([[VAN, HOME]]);
    });
    expect(trail.add).toHaveBeenCalledTimes(1);
  });
});

describe("GuessView", () => {
  function setUp() {
    const between = vi.fn<(van: Place, home: Place) => Promise<Place[]>>();
    between.mockResolvedValue(ROUTE);
    const drawn = line();
    return { between, drawn, view: new GuessView({ between }, drawn) };
  }

  it("asks again only when the van has moved", async () => {
    const { between, drawn, view } = setUp();

    view.show(ON_ITS_WAY);
    view.show(ON_ITS_WAY);
    await vi.waitFor(() => {
      expect(drawn.draw).toHaveBeenCalledExactlyOnceWith([ROUTE]);
    });
    expect(between).toHaveBeenCalledExactlyOnceWith(VAN, HOME);

    view.show({ ...ON_ITS_WAY, van: MOVED });
    expect(between).toHaveBeenLastCalledWith(MOVED, HOME);
  });

  it("draws nothing without a van or a home", () => {
    const { between, drawn, view } = setUp();

    view.show(DELIVERED);
    view.show({ ...ON_ITS_WAY, van: undefined });
    view.show({ ...ON_ITS_WAY, home: undefined });

    expect(drawn.draw.mock.calls).toEqual([[[]], [[]], [[]]]);
    expect(between).not.toHaveBeenCalled();
  });

  it("drops a guess that comes back too late", async () => {
    const { between, drawn, view } = setUp();
    let answerLate: (route: Place[]) => void = vi.fn();
    const late = new Promise<Place[]>((resolve) => {
      answerLate = resolve;
    });
    between.mockReturnValueOnce(late);

    view.show(ON_ITS_WAY);
    view.show({ ...ON_ITS_WAY, van: MOVED });
    await vi.waitFor(() => {
      expect(drawn.draw).toHaveBeenCalledTimes(1);
    });
    answerLate([HOME]);
    await late;
    await Promise.resolve();

    expect(drawn.draw).toHaveBeenCalledExactlyOnceWith([ROUTE]);
  });

  it("goes without a guess when there is none, and tries again", async () => {
    const { between, drawn, view } = setUp();
    between.mockRejectedValueOnce(new Error("offline"));

    view.show(ON_ITS_WAY);
    await vi.waitFor(() => {
      expect(drawn.draw).toHaveBeenLastCalledWith([]);
    });
    view.show(ON_ITS_WAY);
    await vi.waitFor(() => {
      expect(drawn.draw).toHaveBeenLastCalledWith([ROUTE]);
    });
  });
});

describe("KeyedLine", () => {
  it("shows the key only while there is a line to explain", () => {
    const drawn = line();
    const key = document.createElement("li");
    const keyed = new KeyedLine(drawn, key);

    keyed.draw([[VAN]]);
    expect(key.hidden).toBe(true);
    keyed.draw([[VAN], ROUTE]);
    expect(key.hidden).toBe(false);
    expect(drawn.draw).toHaveBeenLastCalledWith([[VAN], ROUTE]);
    keyed.draw([]);
    expect(key.hidden).toBe(true);
  });
});
