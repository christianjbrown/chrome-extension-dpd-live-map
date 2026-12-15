import type { OnItsWay } from "../../src/live/delivery";
import { HOME, LOGO, ON_ITS_WAY, PHOTO, wordingWith } from "../fakes";

const wording = wordingWith({ timeIn: () => "14:31" });
const words = (change: Partial<OnItsWay> = {}) =>
  wording.of({ ...ON_ITS_WAY, ...change });

describe("DeliveryWording", () => {
  it("describes a delivery on its way", () => {
    expect(words()).toEqual({
      tab: "14:31 - 18 stops before you - DPD live map",
      label: "Arriving around",
      headline: "14:31",
      detail: "in 1 hr 36 min",
      stops: "18 stops before you",
      progress: { done: 4, total: 23 },
      facts: [
        { name: "Slot", value: "14:00 to 15:00" },
        { name: "Driver", value: "Sam Example" },
        { name: "From", value: "Example Books" },
      ],
      logo: LOGO,
      needsSignIn: false,
    });
  });

  it("leaves out whatever DPD left out", () => {
    expect(
      words({
        minutesAway: undefined,
        slot: undefined,
        driver: undefined,
        sender: undefined,
        senderLogo: undefined,
        stopsDone: undefined,
        van: undefined,
      }),
    ).toEqual({
      tab: "DPD live map",
      label: undefined,
      headline: "On its way",
      detail: undefined,
      stops: undefined,
      progress: undefined,
      facts: [{ name: "Van", value: "DPD isn't sharing it right now" }],
      needsSignIn: false,
    });
    expect(words({ stopNumber: undefined }).progress).toBeUndefined();
  });

  it.each([
    [0, "in 0 min"],
    [45, "in 45 min"],
    [120, "in 2 hr"],
  ])("writes %i minutes as %s", (minutesAway, detail) => {
    expect(words({ minutesAway }).detail).toBe(detail);
  });

  it.each([
    [20, "2 stops before you"],
    [21, "1 stop before you"],
    [22, "You're next"],
    [23, "You're next"],
    [25, "You're next"],
  ])("counts the stops left after %i of 23", (stopsDone, stops) => {
    expect(words({ stopsDone }).stops).toBe(stops);
  });

  it("uses DPD's own sentence when there is no van", () => {
    const parcel = {
      kind: "not-on-a-van",
      sender: "Example Books",
      senderLogo: LOGO,
      home: HOME,
      photos: [PHOTO, { ...PHOTO, caption: undefined }],
    } as const;

    expect(wording.of({ ...parcel, status: "Delivered" })).toMatchObject({
      headline: "Delivered",
      logo: LOGO,
      facts: [{ name: "From", value: "Example Books" }],
      photos: [
        {
          address: PHOTO.address,
          description: "Photo of the delivery: Front door",
        },
        { address: PHOTO.address, description: "Photo of the delivery" },
      ],
    });
    expect(wording.of({ ...parcel, status: undefined }).headline).toBe(
      "Not on a van right now",
    );
  });

  it("asks for a sign-in", () => {
    expect(wording.of({ kind: "signed-out" })).toMatchObject({
      headline: "Sign in to DPD first",
      needsSignIn: true,
    });
  });
});
