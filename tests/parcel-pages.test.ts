import { DpdPages, LivePages } from "../src/parcel-pages";

const PARCEL = "15500000000001*20001";

describe("DpdPages", () => {
  const pages = new DpdPages("https://track.example");

  it("gives a parcel's address", () => {
    expect(pages.addressOf(PARCEL)).toBe(
      `https://track.example/parcels/${PARCEL}`,
    );
  });

  it.each([
    `https://track.example/parcels/${PARCEL}`,
    `https://track.example/parcels/${PARCEL}?from=email#map`,
    `https://track.example/parcels/${PARCEL}/driver`,
    "https://track.example/parcels/15500000000001%2A20001",
  ])("finds the parcel in %s", (address) => {
    expect(pages.parcelAt(address)).toBe(PARCEL);
  });

  it.each([
    undefined,
    "https://track.example/",
    "https://track.example/parcels/",
    "https://track.example/parcels/search",
    `https://elsewhere.example/parcels/${PARCEL}`,
  ])("finds no parcel in %s", (address) => {
    expect(pages.parcelAt(address)).toBeUndefined();
  });
});

describe("LivePages", () => {
  const pages = new LivePages("chrome-extension://abc/live.html");

  it("reads back the address it gives", () => {
    expect(pages.parcelAt(pages.addressOf(PARCEL))).toBe(PARCEL);
  });

  it.each([
    undefined,
    "https://track.example/",
    "chrome-extension://abc/live.html",
    "chrome-extension://abc/live.html?parcel=../login",
  ])("finds no parcel in %s", (address) => {
    expect(pages.parcelAt(address)).toBeUndefined();
  });
});
