import { QuickestDrive } from "../../src/live/route-guess";
import { VAN } from "../fakes";

const SERVICE = "https://routes.example/driving";
const DOOR = { longitude: 0.00151234, latitude: 51.48695678 };

function driveFrom(answer: Response) {
  const fetch = vi.fn(() => Promise.resolve(answer));
  return { fetch, drive: new QuickestDrive(fetch, SERVICE, 3) };
}

describe("QuickestDrive", () => {
  it("goes from the van, along the roads, to the door", async () => {
    const { drive } = driveFrom(
      Response.json({
        routes: [{ geometry: { coordinates: [[-0.005, 51.482]] } }],
      }),
    );

    expect(await drive.between(VAN, DOOR)).toEqual([
      VAN,
      { longitude: -0.005, latitude: 51.482 },
      DOOR,
    ]);
  });

  it("tells the service only roughly where home is", async () => {
    const { drive, fetch } = driveFrom(
      Response.json({ routes: [{ geometry: { coordinates: [] } }] }),
    );

    await drive.between(VAN, DOOR);

    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      `${SERVICE}/-0.0105,51.479;0.002,51.487?overview=full&geometries=geojson`,
      { credentials: "omit" },
    );
  });

  it("says when there is no route", async () => {
    await expect(
      driveFrom(new Response(null, { status: 429 })).drive.between(VAN, DOOR),
    ).rejects.toThrow("No route: 429");
    await expect(
      driveFrom(Response.json({})).drive.between(VAN, DOOR),
    ).rejects.toThrow("No route in the answer");
  });
});
