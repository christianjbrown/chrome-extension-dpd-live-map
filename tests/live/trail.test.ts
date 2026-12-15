import { StoredTrail } from "../../src/live/trail";
import { HOME, PARCEL, VAN } from "../fakes";

const LONGEST_GAP_MS = 1000;
const CORNER = { longitude: -0.008, latitude: 51.48 };

function setUp() {
  const stored: Record<string, unknown> = {};
  const storage = {
    get: (key: string) => Promise.resolve({ [key]: stored[key] }),
    set: (items: Record<string, unknown>) => {
      Object.assign(stored, items);
      return Promise.resolve();
    },
  };
  const clock = { now: 0 };
  const trailOf = (parcel: string) =>
    new StoredTrail(storage, parcel, () => clock.now, LONGEST_GAP_MS);
  return { clock, trailOf, trail: trailOf(PARCEL) };
}

describe("StoredTrail", () => {
  it("joins up the places the van was seen at", async () => {
    const { clock, trail } = setUp();

    expect(await trail.soFar()).toEqual([]);
    expect(await trail.add(VAN)).toEqual([[VAN]]);
    clock.now += LONGEST_GAP_MS;
    expect(await trail.add(CORNER)).toEqual([[VAN, CORNER]]);
  });

  it("leaves a hole where nobody was looking", async () => {
    const { clock, trail } = setUp();

    await trail.add(VAN);
    clock.now += LONGEST_GAP_MS + 1;
    await trail.add(CORNER);
    expect(await trail.add(HOME)).toEqual([[VAN], [CORNER, HOME]]);
  });

  it("stays joined across a long stop", async () => {
    const { clock, trail } = setUp();

    await trail.add(VAN);
    for (const place of [CORNER, CORNER, CORNER, HOME]) {
      clock.now += LONGEST_GAP_MS;
      await trail.add(place);
    }
    expect(await trail.soFar()).toEqual([[VAN, CORNER, HOME]]);
  });

  it("knows a place apart by either coordinate", async () => {
    const { trail } = setUp();
    const north = { ...VAN, latitude: CORNER.latitude };

    await trail.add(VAN);
    expect(await trail.add(north)).toEqual([[VAN, north]]);
  });

  it("is still there after a reload, for that parcel only", async () => {
    const { trail, trailOf } = setUp();

    await trail.add(VAN);
    expect(await trailOf(PARCEL).soFar()).toEqual([[VAN]]);
    expect(await trailOf("another").soFar()).toEqual([]);
  });
});
