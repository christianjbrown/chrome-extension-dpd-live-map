// Guesses the van's way to you: the quickest drive from where it is now. It is
// only a guess, because DPD does not say where the stops in between are.
import type { Place } from "./delivery";
import type { Fetch } from "./dpd-api";
import { valueAt } from "./json";

export interface RouteGuess {
  between(van: Place, home: Place): Promise<Place[]>;
}

const WHOLE_LINE = "overview=full&geometries=geojson";
const FIRST = "0";

function placesIn(answer: unknown): Place[] {
  const line = valueAt(answer, "routes", FIRST, "geometry", "coordinates");
  if (!Array.isArray(line)) throw new Error("No route in the answer");
  return (line as [number, number][]).map(([longitude, latitude]) => ({
    longitude,
    latitude,
  }));
}

export class QuickestDrive implements RouteGuess {
  constructor(
    private readonly fetch: Fetch,
    private readonly service: string,
    // How exactly the service is told where home is, in decimals of a degree.
    private readonly homeDecimals: number,
  ) {}

  // The service keeps a log, so it only learns roughly where home is, and the
  // last stretch to the door is added here.
  async between(van: Place, home: Place): Promise<Place[]> {
    const from = `${String(van.longitude)},${String(van.latitude)}`;
    const to = `${this.roughly(home.longitude)},${this.roughly(home.latitude)}`;
    const answer = await this.fetch(
      `${this.service}/${from};${to}?${WHOLE_LINE}`,
      { credentials: "omit" },
    );
    if (!answer.ok) throw new Error(`No route: ${String(answer.status)}`);
    return [van, ...placesIn(await answer.json()), home];
  }

  private roughly(degrees: number): string {
    return degrees.toFixed(this.homeDecimals);
  }
}
