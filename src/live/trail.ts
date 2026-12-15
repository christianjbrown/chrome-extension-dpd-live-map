// Where the van has been, as seen from this page. DPD only ever says where the
// van is now, so the trail is made of the positions this page has noticed.
import type { Place } from "./delivery";

// A stretch of the trail with no hole in it.
export type Stretch = Place[];

export interface Trail {
  add(place: Place): Promise<Stretch[]>;
  soFar(): Promise<Stretch[]>;
}

export interface TrailStorage {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

interface Sighting extends Place {
  // When the van was last seen here, as a timestamp.
  seenAt: number;
  // Whether the van came straight here from the place before.
  joined: boolean;
}

const KEY_PREFIX = "trail-";

function samePlace(one: Place, other: Place): boolean {
  return one.longitude === other.longitude && one.latitude === other.latitude;
}

export class StoredTrail implements Trail {
  private readonly key: string;

  constructor(
    private readonly storage: TrailStorage,
    parcel: string,
    private readonly now: () => number,
    // The longest wait between two sightings that still joins them up. After a
    // longer one nobody knows which way the van went.
    private readonly longestGapMs: number,
  ) {
    this.key = `${KEY_PREFIX}${parcel}`;
  }

  async add(place: Place): Promise<Stretch[]> {
    const before = await this.sightings();
    const seenAt = this.now();
    const last = before.at(-1);
    // A van that has not moved is still seen, so a long stop leaves no hole.
    const sightings =
      last !== undefined && samePlace(last, place)
        ? [...before.slice(0, -1), { ...last, seenAt }]
        : [...before, { ...place, seenAt, joined: this.follows(last, seenAt) }];
    await this.storage.set({ [this.key]: sightings });
    return this.stretches(sightings);
  }

  async soFar(): Promise<Stretch[]> {
    return this.stretches(await this.sightings());
  }

  // Only this class writes under the key, so what is there has the right shape.
  private async sightings(): Promise<Sighting[]> {
    const stored = await this.storage.get(this.key);
    return (stored[this.key] ?? []) as Sighting[];
  }

  private stretches(sightings: Sighting[]): Stretch[] {
    const stretches: Stretch[] = [];
    for (const { joined, longitude, latitude } of sightings) {
      const place = { longitude, latitude };
      const current = stretches.at(-1);
      if (joined && current !== undefined) current.push(place);
      else stretches.push([place]);
    }
    return stretches;
  }

  private follows(last: Sighting | undefined, seenAt: number): boolean {
    return last !== undefined && seenAt - last.seenAt <= this.longestGapMs;
  }
}
