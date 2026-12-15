// Asks DPD's tracking API the same questions its own page does, with the sign-in
// Chrome already has for it.
export interface TrackingApi {
  parcel(parcel: string): Promise<unknown>;
  route(route: string): Promise<unknown>;
  // Where DPD's map image lives, or undefined when there is no map to show.
  mapImageAddress(parcel: string): Promise<string | undefined>;
}

export type Fetch = (url: string, options: RequestInit) => Promise<Response>;

const WITH_SIGN_IN: RequestInit = { credentials: "include", cache: "no-store" };

export class DpdApi implements TrackingApi {
  constructor(
    private readonly fetch: Fetch,
    private readonly api: string,
    private readonly imageSize: string,
  ) {}

  parcel(parcel: string): Promise<unknown> {
    return this.json(`/parcels/${parcel}`);
  }

  route(route: string): Promise<unknown> {
    return this.json(`/routes/${route}`);
  }

  // Only the address matters, so the image itself is dropped unread.
  async mapImageAddress(parcel: string): Promise<string | undefined> {
    const question = new URLSearchParams({
      parcelCode: parcel,
      size: this.imageSize,
      themeEvent: "none",
    });
    const answer = await this.fetch(
      `${this.api}/map/route?${question.toString()}`,
      WITH_SIGN_IN,
    );
    await answer.body?.cancel();
    return answer.ok ? answer.url : undefined;
  }

  private async json(path: string): Promise<unknown> {
    const answer = await this.fetch(`${this.api}${path}`, WITH_SIGN_IN);
    if (!answer.ok) throw new Error(`DPD answered ${String(answer.status)}`);
    return answer.json();
  }
}
