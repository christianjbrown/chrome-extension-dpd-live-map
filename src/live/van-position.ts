// Finds the van in the address of DPD's map image. DPD never sends the position
// as data, but the image is drawn by Mapbox, and its address lists every marker
// as url-<marker picture>(<longitude>,<latitude>).
import type { Place } from "./delivery";

const DRIVER_MARKER =
  /\/markers\/driver[^()]*\((-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\)/;

export function vanIn(imageAddress: string | undefined): Place | undefined {
  if (imageAddress === undefined) return undefined;
  const marker = DRIVER_MARKER.exec(
    decodeURIComponent(new URL(imageAddress).pathname),
  );
  if (marker === null) return undefined;
  const [, longitude, latitude] = marker;
  return { longitude: Number(longitude), latitude: Number(latitude) };
}
