import { DpdApi } from "../../src/live/dpd-api";
import { PARCEL } from "../fakes";

function api(answer: Partial<Response>) {
  const fetch = vi.fn().mockResolvedValue(answer);
  return { fetch, api: new DpdApi(fetch, "https://api.example", "600*400") };
}

const SIGNED_IN = { credentials: "include", cache: "no-store" };

describe("DpdApi", () => {
  it("asks about the parcel and its round with the sign-in", async () => {
    const { fetch, api: dpd } = api({
      ok: true,
      json: () => Promise.resolve({ data: 1 }),
    });

    expect(await dpd.parcel(PARCEL)).toEqual({ data: 1 });
    expect(await dpd.route("1*2")).toEqual({ data: 1 });
    expect(fetch.mock.calls).toEqual([
      [`https://api.example/parcels/${PARCEL}`, SIGNED_IN],
      ["https://api.example/routes/1*2", SIGNED_IN],
    ]);
  });

  it("fails when DPD refuses", async () => {
    const { api: dpd } = api({ ok: false, status: 429 });

    await expect(dpd.parcel(PARCEL)).rejects.toThrow("DPD answered 429");
  });

  it("gives the map image's address without reading the image", async () => {
    const cancel = vi.fn().mockResolvedValue(undefined);
    const { fetch, api: dpd } = api({
      ok: true,
      url: "https://maps.example/image",
      body: { cancel } as unknown as ReadableStream<Uint8Array<ArrayBuffer>>,
    });

    expect(await dpd.mapImageAddress(PARCEL)).toBe(
      "https://maps.example/image",
    );
    expect(cancel).toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith(
      `https://api.example/map/route?parcelCode=${PARCEL}&size=600*400&themeEvent=none`,
      SIGNED_IN,
    );
  });

  it("knows where a photo of the parcel lives", () => {
    const { api: dpd } = api({});

    expect(dpd.photoAddress(PARCEL, { key: "1*2 3", type: "S5" })).toBe(
      `https://api.example/parcels/${PARCEL}/images/1*2%203?imageType=S5`,
    );
  });

  it("gives no address when there is no map", async () => {
    const { api: dpd } = api({ ok: false, body: null });

    expect(await dpd.mapImageAddress(PARCEL)).toBeUndefined();
  });
});
