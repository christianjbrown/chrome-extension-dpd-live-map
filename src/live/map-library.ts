// Sets up MapLibre, which draws the map.
import {
  Map as LibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from "maplibre-gl";
import type { Pin } from "./delivery-map";
import { repairedStyle } from "./style-repair";

// Stands in for the few icons the styles name but do not come with.
const NOTHING = { width: 1, height: 1, data: new Uint8Array([0, 0, 0, 0]) };

export interface MapStyles {
  light: string;
  dark: string;
}

// Extension pages may only run scripts that ship with the extension, so the
// library's worker is loaded from a file rather than made on the fly.
export function drawMap(
  container: string,
  workerAddress: string,
  styles: MapStyles,
  darkScreen: MediaQueryList,
): LibreMap {
  setWorkerUrl(workerAddress);
  const map = new LibreMap({ container });
  const applyStyle = (): void => {
    map.setStyle(darkScreen.matches ? styles.dark : styles.light, {
      // A whole new style, so everything drawn on the map hears about it.
      diff: false,
      transformStyle: (_previous, style) => repairedStyle(style),
    });
  };
  map.setMissingStyleImageResolver((name) => {
    if (!map.hasImage(name)) map.addImage(name, NOTHING);
  });
  applyStyle();
  map.addControl(new NavigationControl({ showCompass: false }));
  darkScreen.addEventListener("change", applyStyle);
  return map;
}

class MapPin implements Pin {
  constructor(
    private readonly map: LibreMap,
    private readonly marker: Marker,
  ) {}

  place(point: [number, number]): void {
    this.marker.setLngLat(point).addTo(this.map);
  }

  remove(): void {
    this.marker.remove();
  }
}

// A pin points at its place with its bottom tip.
export function drawPin(map: LibreMap, element: HTMLElement): Pin {
  return new MapPin(map, new Marker({ element, anchor: "bottom" }));
}
