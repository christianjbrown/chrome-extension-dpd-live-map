import { DeliveryMap } from "../../src/live/delivery-map";
import { HOME, ON_ITS_WAY } from "../fakes";

const FIT = { padding: 10, maxZoom: 16 };

function drawn() {
  const canvas = { fitBounds: vi.fn() };
  const home = { place: vi.fn(), remove: vi.fn() };
  const van = { place: vi.fn(), remove: vi.fn() };
  return { canvas, home, van, map: new DeliveryMap(canvas, home, van, FIT) };
}

describe("DeliveryMap", () => {
  it("pins the van and home, and keeps both in sight", () => {
    const { canvas, home, van, map } = drawn();

    map.show(ON_ITS_WAY);

    expect(home.place).toHaveBeenCalledWith([0.0015, 51.4869]);
    expect(van.place).toHaveBeenCalledWith([-0.0105, 51.479]);
    expect(canvas.fitBounds).toHaveBeenCalledWith(
      [
        [-0.0105, 51.479],
        [0.0015, 51.4869],
      ],
      FIT,
    );
  });

  it("stays put once you move it, until asked to follow again", () => {
    const { canvas, van, map } = drawn();
    map.show(ON_ITS_WAY);
    canvas.fitBounds.mockClear();

    map.stopFollowing();
    map.show(ON_ITS_WAY);
    map.keepInSight();
    expect(van.place).toHaveBeenCalledTimes(2);
    expect(canvas.fitBounds).not.toHaveBeenCalled();

    map.follow();
    map.keepInSight();
    expect(canvas.fitBounds).toHaveBeenCalledTimes(2);
  });

  it("takes the van away when there is none", () => {
    const { home, van, map } = drawn();

    map.show({
      kind: "not-on-a-van",
      sender: undefined,
      status: undefined,
      home: HOME,
    });

    expect(van.remove).toHaveBeenCalled();
    expect(home.place).toHaveBeenCalled();
  });

  it("has nothing to frame when signed out", () => {
    const { canvas, home, map } = drawn();

    map.show({ kind: "signed-out" });

    expect(home.remove).toHaveBeenCalled();
    expect(canvas.fitBounds).not.toHaveBeenCalled();
  });

  it("leaves the pins where they were when DPD cannot be reached", () => {
    const { van, map } = drawn();
    map.show(ON_ITS_WAY);

    map.lostTouch();

    expect(van.remove).not.toHaveBeenCalled();
  });
});
