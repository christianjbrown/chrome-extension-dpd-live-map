// Asks DPD's tracking API the same questions its own page does, with the sign-in
// Chrome already has for it.
import { DPD_PATHS } from "../dpd-paths";

export interface TrackingApi {
  parcel(parcel: string): Promise<unknown>;
  route(route: string): Promise<unknown>;
  // Where DPD's map image lives, or undefined when there is no map to show.
  mapImageAddress(parcel: string): Promise<string | undefined>;
  // Where a picture of the parcel lives. Only someone signed in can load it.
  photoAddress(parcel: string, photo: { key: string; type: string }): string;
}

export type Fetch = (url: string, options: RequestInit) => Promise<Response>;

// DPD decorates the van for some occasions, which nobody will see here.
const PLAIN_VAN = "none";
const PHOTO_TYPE = "imageType";
const WITH_SIGN_IN: RequestInit = { credentials: "include", cache: "no-store" };

export class DpdApi implements TrackingApi {
  constructor(
    private readonly fetch: Fetch,
    private readonly api: string,
    private readonly imageSize: string,
  ) {}

  parcel(parcel: string): Promise<unknown> {
    return this.json(`${DPD_PATHS.parcel}${parcel}`);
  }

  route(route: string): Promise<unknown> {
    return this.json(`${DPD_PATHS.round}${route}`);
  }

  // Only the address matters, so the image itself is dropped unread.
  async mapImageAddress(parcel: string): Promise<string | undefined> {
    const question = new URLSearchParams({
      parcelCode: parcel,
      size: this.imageSize,
      themeEvent: PLAIN_VAN,
    });
    const answer = await this.fetch(
      `${this.api}${DPD_PATHS.mapImage}?${question.toString()}`,
      WITH_SIGN_IN,
    );
    await answer.body?.cancel();
    return answer.ok ? answer.url : undefined;
  }

  photoAddress(parcel: string, photo: { key: string; type: string }): string {
    const question = new URLSearchParams({ [PHOTO_TYPE]: photo.type });
    const picture = `${DPD_PATHS.photos}${encodeURIComponent(photo.key)}`;
    return `${this.api}${DPD_PATHS.parcel}${parcel}${picture}?${question.toString()}`;
  }

  private async json(path: string): Promise<unknown> {
    const answer = await this.fetch(`${this.api}${path}`, WITH_SIGN_IN);
    if (!answer.ok) throw new Error(`DPD answered ${String(answer.status)}`);
    return answer.json();
  }
}
