// The two pages a parcel has, DPD's and this extension's, and how to get from
// an address to the parcel on it and back.
export interface ParcelPages {
  addressOf(parcel: string): string;
  parcelAt(address: string | undefined): string | undefined;
}

// A DPD parcel code: the parcel number, an asterisk, and a short suffix.
const PARCEL_CODE = /^\d+\*\d+$/;
const PARCEL_PARAMETER = "parcel";

function parcelCode(text: string | null | undefined): string | undefined {
  const code = text?.replace(/%2a/i, "*");
  return code !== undefined && PARCEL_CODE.test(code) ? code : undefined;
}

export class DpdPages implements ParcelPages {
  constructor(private readonly site: string) {}

  addressOf(parcel: string): string {
    return `${this.site}/parcels/${parcel}`;
  }

  parcelAt(address: string | undefined): string | undefined {
    const start = `${this.site}/parcels/`;
    if (!address?.startsWith(start)) return undefined;
    return parcelCode(address.slice(start.length).split(/[/?#]/)[0]);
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
