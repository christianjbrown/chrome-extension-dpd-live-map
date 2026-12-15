import { DpdDelivery } from "../../src/live/dpd-delivery";
import { parcelFacts } from "../../src/live/parcel-facts";
import { vanIn } from "../../src/live/van-position";
import {
  HOME,
  LOGO,
  MAP_IMAGE,
  ON_ITS_WAY,
  PARCEL,
  PHOTO,
  parcelAnswer,
} from "../fakes";

function delivery(answer: unknown) {
  const api = {
    parcel: vi.fn().mockResolvedValue(answer),
    route: vi.fn().mockResolvedValue({
      data: { driverDisplayName: "Sam Example", completedDeliveryStops: 4 },
    }),
    mapImageAddress: vi.fn().mockResolvedValue(MAP_IMAGE),
    photoAddress: vi.fn().mockReturnValue(PHOTO.address),
  };
  return {
    api,
    source: new DpdDelivery(api, PARCEL, { facts: parcelFacts, van: vanIn }),
  };
}

describe("DpdDelivery", () => {
  it("puts a delivery on its way together", async () => {
    const { api, source } = delivery(parcelAnswer());

    expect(await source.current()).toEqual(ON_ITS_WAY);
    expect(api.route).toHaveBeenCalledWith("0001*1*1*3600");
  });

  it("copes with a van that has no round, slot or home yet", async () => {
    const { api, source } = delivery(
      parcelAnswer({ deliveryDepot: null, deliveryDetails: {} }),
    );

    expect(await source.current()).toMatchObject({
      kind: "on-its-way",
      driver: undefined,
      slot: undefined,
      home: undefined,
    });
    expect(api.route).not.toHaveBeenCalled();
  });

  it("needs both ends of the slot and both halves of a place", async () => {
    const { source } = delivery(
      parcelAnswer({
        deliveryDetails: { address: { addressPoint: { longitude: 1 } } },
        deliveryDepot: {
          route: { stop: { deliveryWindowFrom: "2030-01-31 14:00:00" } },
        },
      }),
    );

    expect(await source.current()).toMatchObject({
      slot: undefined,
      home: undefined,
    });
  });

  it("only takes a logo from a secure site", async () => {
    for (const customerImageLogo of ["javascript:alert(1)", null]) {
      const { source } = delivery(parcelAnswer({ customerImageLogo }));

      expect(await source.current()).toMatchObject({ senderLogo: undefined });
    }
  });

  it("passes on DPD's sentence when there is no van", async () => {
    const { api, source } = delivery(
      parcelAnswer({ outForDeliveryDetails: { mapAvailable: false } }),
    );

    expect(await source.current()).toEqual({
      kind: "not-on-a-van",
      sender: "Example Books",
      senderLogo: LOGO,
      status: "Your parcel is out for delivery",
      home: HOME,
      photos: [],
    });
    expect(api.mapImageAddress).not.toHaveBeenCalled();
  });

  it("passes on the photos of a delivered parcel", async () => {
    const { api, source } = delivery(
      parcelAnswer({
        outForDeliveryDetails: { mapAvailable: false },
        image: [
          { key: "1*2", type: "S5", caption: PHOTO.caption },
          { key: "3*4", type: "S5" },
          { key: "5*6" },
          { type: "S5" },
        ],
      }),
    );

    expect(await source.current()).toMatchObject({
      photos: [PHOTO, { address: PHOTO.address, caption: undefined }],
    });
    expect(api.photoAddress.mock.calls).toEqual([
      [PARCEL, { key: "1*2", type: "S5", caption: PHOTO.caption }],
      [PARCEL, { key: "3*4", type: "S5", caption: undefined }],
    ]);
  });

  it.each([undefined, null])(
    "knows it is signed out when the details are %s",
    async (deliveryDetails) => {
      const { source } = delivery(parcelAnswer({ deliveryDetails }));

      expect(await source.current()).toEqual({ kind: "signed-out" });
    },
  );
});
