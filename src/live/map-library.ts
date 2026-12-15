// The only file that knows the map is drawn by MapLibre.
import {
  Map as LibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
} from "maplibre-gl";
import type { Pin } from "./delivery-map";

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
  const style = (): string => (darkScreen.matches ? styles.dark : styles.light);
  const map = new LibreMap({ container, style: style() });
  map.addControl(new NavigationControl({ showCompass: false }));
  darkScreen.addEventListener("change", () => {
    map.setStyle(style());
  });
  return map;
}

export class MapPin implements Pin {
  private readonly marker: Marker;

  constructor(
    private readonly map: LibreMap,
    element: HTMLElement,
  ) {
    this.marker = new Marker({ element, anchor: "bottom" });
  }

  place(point: [number, number]): void {
    this.marker.setLngLat(point).addTo(this.map);
  }

  remove(): void {
    this.marker.remove();
  }
}
