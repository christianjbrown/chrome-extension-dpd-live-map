// Runs the live page whole, with only Chrome, the network and the map library
// replaced.
import { CONFIG } from "../../src/config";
import HTML from "../../static/live/live.html?raw";
import { HOME, MAP_IMAGE, PARCEL, parcelAnswer, VAN } from "../fakes";

type Handler = (event: { originalEvent?: unknown }) => void;

const library = vi.hoisted(() => ({
  handlers: new Map<string, unknown>(),
  fitBounds: vi.fn(),
  setStyle: vi.fn(),
  setWorkerUrl: vi.fn(),
  removed: vi.fn(),
  addImage: vi.fn(),
  hasImage: vi.fn(),
  resolveImage: vi.fn<(name: string) => void>(),
  pins: [] as unknown[],
  addSource: vi.fn(),
  addLayer: vi.fn(),
  setData: vi.fn(),
}));

vi.mock("maplibre-gl", () => ({
  setWorkerUrl: library.setWorkerUrl,
  NavigationControl: vi.fn(),
  Map: class {
    fitBounds = library.fitBounds;
    setStyle = library.setStyle;
    addControl = vi.fn();
    addImage = library.addImage;
    hasImage = library.hasImage;
    addSource = library.addSource;
    addLayer = library.addLayer;
    getSource = (id: string) => ({
      setData: (data: unknown) => {
        library.setData(id, data);
      },
    });
    setMissingStyleImageResolver(resolver: (name: string) => void): void {
      library.resolveImage.mockImplementation(resolver);
    }
    on(name: string, handler: unknown): void {
      const before = library.handlers.get(name) as Handler | undefined;
      library.handlers.set(name, (event: never) => {
        before?.(event);
        (handler as Handler)(event);
      });
    }
  },
  Marker: class {
    remove = library.removed;
    setLngLat(point: unknown): this {
      library.pins.push(point);
      return this;
    }
    addTo = vi.fn();
  },
}));

const ROUTE = {
  routes: [{ geometry: { coordinates: [[-0.005, 51.482]] } }],
};
const STOPS_DONE = { data: { completedDeliveryStops: 4 } };

const screen = Object.assign(new EventTarget(), { matches: false });

async function open(
  search: string,
  answer: unknown = parcelAnswer(),
  page = HTML,
) {
  vi.resetModules();
  library.handlers.clear();
  library.pins.length = 0;
  document.body.innerHTML = new DOMParser().parseFromString(
    page,
    "text/html",
  ).body.innerHTML;
  const answerTo = (url: string): unknown => {
    if (url.startsWith(CONFIG.routeService)) return ROUTE;
    return url.includes("/routes/") ? STOPS_DONE : answer;
  };
  const fetch = vi.fn((url: string) =>
    Promise.resolve({
      ok: true,
      url: url.includes("/map/") ? MAP_IMAGE : url,
      body: null,
      json: () => Promise.resolve(answerTo(url)),
    }),
  );
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("matchMedia", () => screen);
  vi.stubGlobal("chrome", {
    runtime: { getURL: (path: string) => `${location.origin}/${path}` },
    storage: {
      session: {
        get: () => Promise.resolve({}),
        set: () => Promise.resolve(),
      },
    },
  });
  history.replaceState(null, "", `/${CONFIG.livePage}${search}`);
  await import("../../src/live/main");
  return fetch;
}

async function loaded() {
  const fetch = await open(`?parcel=${PARCEL}`);
  await vi.waitFor(() => {
    expect(document.querySelector("#stops")?.textContent).toBe(
      "18 stops before you",
    );
  });
  library.fitBounds.mockClear();
  return fetch;
}

const handler = (name: string) => library.handlers.get(name) as Handler;

describe("live page", () => {
  it("shows the delivery and pins home and the van", async () => {
    await loaded();

    expect(library.pins).toEqual([
      [0.0015, 51.4869],
      [-0.0105, 51.479],
    ]);
    expect(document.querySelector("#map[data-framed]")).not.toBeNull();
    expect(library.setWorkerUrl).toHaveBeenCalledWith(
      `${location.origin}/${CONFIG.mapWorker}`,
    );
    for (const link of document.querySelectorAll<HTMLAnchorElement>("a.dpd")) {
      expect(link.href).toBe(`${CONFIG.trackingSite}/parcels/${PARCEL}`);
    }
  });

  it("stops following when you move the map, not when it moves itself", async () => {
    await loaded();

    handler("movestart")({});
    handler("resize")({});
    expect(library.fitBounds).toHaveBeenCalledTimes(1);

    handler("movestart")({ originalEvent: {} });
    handler("resize")({});
    expect(library.fitBounds).toHaveBeenCalledTimes(1);

    document.querySelector<HTMLButtonElement>("#follow")?.click();
    expect(library.fitBounds).toHaveBeenCalledTimes(2);
  });

  it("draws a dotted guess at the way, and says it is one", async () => {
    await loaded();

    await vi.waitFor(() => {
      expect(library.setData).toHaveBeenCalledWith(
        "guess",
        expect.objectContaining({
          geometry: {
            type: "MultiLineString",
            coordinates: [
              [
                [VAN.longitude, VAN.latitude],
                [-0.005, 51.482],
                [HOME.longitude, HOME.latitude],
              ],
            ],
          },
        }),
      );
    });
    expect(
      document.querySelector("#guess:not([hidden])")?.textContent,
    ).toContain("Just a guess");
  });

  it("puts both lines back when the map changes its style", async () => {
    await loaded();
    library.addLayer.mockClear();

    handler("style.load")({});

    const dotted = { "line-dasharray": [0, 2] };
    expect(library.addLayer.mock.calls).toEqual([
      [
        expect.objectContaining({
          id: "guess",
          paint: expect.objectContaining(dotted) as unknown,
        }),
      ],
      [
        expect.objectContaining({
          id: "trail",
          paint: expect.not.objectContaining(dotted) as unknown,
        }),
      ],
    ]);
  });

  it("needs a key on the page for each line", async () => {
    await expect(
      open(`?parcel=${PARCEL}`, parcelAnswer(), HTML.replace('"trail"', '"t"')),
    ).rejects.toThrow("The page has no #trail");
  });

  it("takes the van off the map once it is delivered", async () => {
    await open(
      `?parcel=${PARCEL}`,
      parcelAnswer({ outForDeliveryDetails: { mapAvailable: false } }),
    );

    await vi.waitFor(() => {
      expect(library.removed).toHaveBeenCalled();
    });
  });

  it("follows the screen between light and dark", async () => {
    await loaded();
    expect(library.setStyle).toHaveBeenLastCalledWith(CONFIG.mapStyles.light, {
      diff: false,
      transformStyle: expect.any(Function) as unknown,
    });

    screen.matches = true;
    screen.dispatchEvent(new Event("change"));
    screen.matches = false;

    expect(library.setStyle).toHaveBeenLastCalledWith(CONFIG.mapStyles.dark, {
      diff: false,
      transformStyle: expect.any(Function) as unknown,
    });
  });

  it("repairs the style it is given", async () => {
    await loaded();
    const [, options] = library.setStyle.mock.lastCall as [
      string,
      { transformStyle: (before: undefined, style: object) => object },
    ];
    const style = { layers: [{ filter: ["<", ["get", "a"], 1] }] };

    expect(options.transformStyle(undefined, style)).toEqual({
      layers: [{ filter: ["all", ["has", "a"], ["<", ["get", "a"], 1]] }],
    });
  });

  it("draws nothing for an icon the style does not come with", async () => {
    await loaded();

    library.hasImage.mockReturnValueOnce(false).mockReturnValueOnce(true);
    library.resolveImage("circle-11");
    library.resolveImage("circle-11");

    expect(library.addImage).toHaveBeenCalledExactlyOnceWith(
      "circle-11",
      expect.objectContaining({ width: 1, height: 1 }),
    );
  });

  it("catches up when you come back to the tab", async () => {
    const fetch = await loaded();
    fetch.mockClear();
    const visible = vi.spyOn(document, "visibilityState", "get");

    visible.mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fetch).not.toHaveBeenCalled();

    visible.mockReturnValue("visible");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fetch).toHaveBeenCalled();
  });

  it("does nothing without a parcel in its address", async () => {
    const fetch = await open("");

    expect(document.querySelector("#map[data-framed]")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
