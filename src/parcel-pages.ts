// The two pages a parcel has, DPD's and this extension's, and how to get from
// an address to the parcel on it and back.
export interface ParcelPages {
  addressOf(parcel: string): string;
  parcelAt(address: string | undefined): string | undefined;
}

// A DPD parcel code: the parcel number, an asterisk, and a short suffix.
const PARCEL_CODE = /^\d+\*\d+$/;
const PARCEL_PARAMETER = "parcel";
const DPD_PARCEL_PATH = "/parcels/";
// An asterisk as some links write it.
const ESCAPED_ASTERISK = /%2a/i;
const END_OF_PATH_PART = /[/?#]/;

function parcelCode(text: string | null | undefined): string | undefined {
  const code = text?.replace(ESCAPED_ASTERISK, "*");
  return code !== undefined && PARCEL_CODE.test(code) ? code : undefined;
}

export class DpdPages implements ParcelPages {
  constructor(private readonly site: string) {}

  addressOf(parcel: string): string {
    return `${this.site}${DPD_PARCEL_PATH}${parcel}`;
  }

  parcelAt(address: string | undefined): string | undefined {
    const start = `${this.site}${DPD_PARCEL_PATH}`;
    if (!address?.startsWith(start)) return undefined;
    return parcelCode(address.slice(start.length).split(END_OF_PATH_PART)[0]);
  }
}

export class LivePages implements ParcelPages {
  constructor(private readonly page: string) {}

  addressOf(parcel: string): string {
    return `${this.page}?${PARCEL_PARAMETER}=${encodeURIComponent(parcel)}`;
  }

  parcelAt(address: string | undefined): string | undefined {
    if (!address?.startsWith(this.page)) return undefined;
    return parcelCode(new URL(address).searchParams.get(PARCEL_PARAMETER));
  }
}
