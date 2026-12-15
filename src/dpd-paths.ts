// Where things are in DPD's tracking API.
export const DPD_PATHS = {
  // Signs in whoever follows the link in DPD's email or text.
  signIn: "/createSession",
  parcel: "/parcels/",
  round: "/routes/",
  mapImage: "/map/route",
  // Under a parcel: the pictures the driver took when leaving it.
  photos: "/images/",
} as const;
