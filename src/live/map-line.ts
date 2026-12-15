// A line on the MapLibre map. Changing the map's style throws away everything
// drawn on it, so the line puts itself back whenever a style has loaded.
import type { GeoJSONSource, Map as LibreMap } from "maplibre-gl";
import type { Line } from "./line-views";
import type { Stretch } from "./trail";

export interface LineLook {
  // Asked for each time, as it depends on whether the screen is light or dark.
  colour: () => string;
  widthPx: number;
  // Lengths of line and space in line widths, or nothing for a solid line.
  dashes?: [line: number, space: number];
  // Who worked the line out, shown with the map's other credits.
  credit?: string;
}

export class MapLine implements Line {
  private stretches: Stretch[] = [];

  constructor(
    private readonly map: LibreMap,
    private readonly id: string,
    private readonly look: LineLook,
  ) {
    map.on("style.load", () => {
      this.putOnMap();
    });
  }

  draw(stretches: Stretch[]): void {
    this.stretches = stretches;
    void this.map.getSource<GeoJSONSource>(this.id)?.setData(this.data());
  }

  private putOnMap(): void {
    const { colour, widthPx, dashes, credit } = this.look;
    this.map.addSource(this.id, {
      type: "geojson",
      data: this.data(),
      ...(credit && { attribution: credit }),
    });
    this.map.addLayer({
      id: this.id,
      source: this.id,
      type: "line",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": colour(),
        "line-width": widthPx,
        ...(dashes && { "line-dasharray": dashes }),
      },
    });
  }

  private data(): {
    type: "Feature";
    properties: object;
    geometry: { type: "MultiLineString"; coordinates: number[][][] };
  } {
    return {
      type: "Feature",
      properties: {},
      geometry: {
        type: "MultiLineString",
        coordinates: this.stretches
          .filter((stretch) => stretch.length > 1)
          .map((stretch) =>
            stretch.map(({ longitude, latitude }) => [longitude, latitude]),
          ),
      },
    };
  }
}
