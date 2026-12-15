import { UkClock } from "../../src/live/clock";

describe("UkClock", () => {
  it.each([
    ["winter", "2030-01-31T12:55:00Z", "12:55", "14:31"],
    ["summer", "2030-07-31T12:55:00Z", "13:55", "15:31"],
  ])("tells UK time in %s", (_season, moment, now, later) => {
    const clock = new UkClock(
      () => Date.parse(moment),
      "en-GB",
      "Europe/London",
    );

    expect(clock.timeIn(0)).toBe(now);
    expect(clock.timeIn(96)).toBe(later);
  });
});
