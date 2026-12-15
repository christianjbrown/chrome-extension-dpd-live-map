import { ARRIVED, isArrived } from "../src/messages";

describe("isArrived", () => {
  it("knows its own message, and nothing else", () => {
    expect(isArrived(ARRIVED)).toBe(true);
    for (const other of [undefined, null, "arrived", {}, { type: "x" }]) {
      expect(isArrived(other)).toBe(false);
    }
  });
});
