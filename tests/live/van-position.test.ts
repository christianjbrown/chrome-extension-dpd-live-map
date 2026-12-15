import { vanIn } from "../../src/live/van-position";
import { MAP_IMAGE, VAN } from "../fakes";

describe("vanIn", () => {
  it("finds the van, not home", () => {
    expect(vanIn(MAP_IMAGE)).toEqual(VAN);
  });

  it("finds a van on a whole degree", () => {
    expect(vanIn("https://maps.example/url-x/markers/driver(0,51)")).toEqual({
      longitude: 0,
      latitude: 51,
    });
  });

  it("finds nothing without a driver marker or an image", () => {
    expect(vanIn("https://maps.example/markers/home(0,51)")).toBeUndefined();
    expect(vanIn(undefined)).toBeUndefined();
  });
});
