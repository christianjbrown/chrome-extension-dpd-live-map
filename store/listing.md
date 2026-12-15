# Chrome Web Store listing

Everything the developer dashboard asks for, ready to paste. The images are in this folder, and every parcel in them is made up.

## Package

Run `npm run package` and upload the `extension.zip` it makes. Bump `version` in `static/manifest.json` before uploading an update.

The repository has to be public before submitting, because the privacy policy and support links below point at it.

## Store listing

- **Name:** Christian's Live Map for DPD (read from the manifest)
- **Summary:** Swaps DPD's UK parcel tracking page for a live map you can zoom: where the van is, how many stops are left and when it arrives. (read from the manifest)
- **Category:** Lifestyle > Shopping
- **Language:** English (United Kingdom)
- **Store icon:** `icon-128.png`
- **Screenshots:** `screenshot-1280x800.png`, then `screenshot-2-1280x800.png`, then `screenshot-3-1280x800.png`
- **Small promo tile:** `promo-440x280.png`
- **Homepage URL:** https://github.com/christianjbrown/chrome-extension-dpd-live-map
- **Support URL:** https://github.com/christianjbrown/chrome-extension-dpd-live-map/issues

**Description**

```text
See where your DPD parcel really is. Follow the tracking link in DPD's email or text, and instead of a small fixed picture you get a proper map with the van on it. For parcels tracked on DPD's UK site, track.dpd.co.uk.

What you get
• A real map. Move it, zoom it, and see which street the van is on.
• The arrival time, nice and big, and how long that is from now.
• How many stops are left before yours.
• A line showing where the van has been while the page was open.
• A dotted line to your door. It's just a guess: the driver has other stops to make, and DPD doesn't say where they are.
• Who the parcel is from, logo and all.
• The arrival time in the tab's title, so you can get on with something else and glance up.
• Light or dark, to match your screen.

It updates itself about every 30 seconds.

How to use it
1. Click the tracking link in DPD's email or text.
2. Once your parcel is on a van, the tab switches to the live map by itself.
3. Need DPD's own page, to change the delivery or leave a note? Click "Open DPD's page", or the toolbar button, which flips between the two.

Good to know
• There's no van on the map until your parcel is on one. Before that you see DPD's own words about where it is.
• The van moves when DPD says it has, so it can sit still for a few minutes.

Privacy
No accounts, no analytics and no ads, and the author never sees your parcels. The dotted line comes from a public route service, which is told where the van is and roughly where it's going, to within about 100 metres, and never your name, address or parcel number.

This is an independent project. It isn't made, approved or supported by DPD, and DPD's name is only used to say what it works with.
```

## Privacy practices

**Single purpose**

```text
Shows a DPD parcel that is out for delivery on a live map, with its arrival time and the stops left, in place of DPD's UK tracking page.
```

**Permission justifications**

`storage`

```text
Remembers, until Chrome is closed, where the van has been, so its trail is still on the map after a reload, and which tabs have already been switched to the live map, so going back to DPD's page is not undone. Only session storage is used.
```

`webRequest`

```text
Notices when DPD's UK tracking site signs the user in from the link in its email, or loads its map picture, which is the moment the tab can be switched to the live map. It only watches those two addresses on apis.track.dpd.co.uk, and never blocks or changes a request.
```

Host permission `https://track.dpd.co.uk/*`

```text
This is the DPD tracking page the extension replaces. A small script on the page that DPD's email link ends at tells the extension that a parcel has been opened, and the toolbar button needs the page's address to know which parcel to show.
```

Host permission `https://apis.track.dpd.co.uk/*`

```text
This is where DPD's tracking page gets the parcel's arrival time, stops left and map. The live map asks it the same questions, with the sign-in the user already has.
```

Host permission `https://api.mapbox.com/*`

```text
DPD's map picture is an address at DPD that forwards to one at Mapbox, and the van's position is only in the address it ends at. The extension needs this permission to see that address. It does not use the picture.
```

**Remote code:** No, I am not using remote code.

**Data usage:** tick these, then tick all three certifications.

- **Personally identifiable information:** DPD's answer about the parcel includes the delivery address. It is read in the browser to place the home pin, and not kept.
- **Location:** where the parcel is going, rounded to about 100 metres, is sent with the van's position to the route service for the dotted line.

**Privacy policy URL:** https://github.com/christianjbrown/chrome-extension-dpd-live-map/blob/main/PRIVACY.md

## Distribution

Free, public, United Kingdom only: it works with DPD's UK tracking site and no other.
