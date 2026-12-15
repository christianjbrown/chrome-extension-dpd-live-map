import { numberAt, textAt, valueAt } from "../../src/live/json";

describe("reading values", () => {
  const source = { a: { text: "hello", count: 3, empty: "", none: null } };

  it("follows a path", () => {
    expect(valueAt(source, "a", "count")).toBe(3);
    expect(textAt(source, "a", "text")).toBe("hello");
    expect(numberAt(source, "a", "count")).toBe(3);
  });

  it("gives nothing for a path that is not there", () => {
    expect(valueAt(source, "b", "count")).toBeUndefined();
    expect(valueAt(source, "a", "none", "count")).toBeUndefined();
  });

  it("gives nothing for the wrong type or an empty text", () => {
    expect(textAt(source, "a", "count")).toBeUndefined();
    expect(textAt(source, "a", "empty")).toBeUndefined();
    expect(numberAt(source, "a", "text")).toBeUndefined();
  });
});
