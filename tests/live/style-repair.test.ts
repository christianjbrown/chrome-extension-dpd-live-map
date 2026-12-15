import { repairedStyle } from "../../src/live/style-repair";

const filterAfter = (filter: unknown) =>
  repairedStyle({ layers: [{ id: "signs", filter }] }).layers[0]?.filter;

describe("repairedStyle", () => {
  it("only compares a detail that is there", () => {
    const short = ["<=", ["get", "length"], 6];

    expect(filterAfter(["all", short, ["==", ["get", "kind"], "a"]])).toEqual([
      "all",
      ["all", ["has", "length"], short],
      ["==", ["get", "kind"], "a"],
    ]);
  });

  it.each([
    [["<=", "length", 6]],
    [["<=", ["zoom"], 6]],
    [["<=", ["get", ["literal", "length"]], 6]],
    [undefined],
  ])("leaves %j alone", (filter) => {
    expect(filterAfter(filter)).toEqual(filter);
  });

  it("keeps everything else in the style", () => {
    const style = { version: 8, layers: [{ id: "background" }] };

    expect(repairedStyle(style)).toEqual(style);
  });
});
