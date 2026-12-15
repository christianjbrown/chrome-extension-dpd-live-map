# Privacy

Christian's Live Map for DPD has no accounts, no analytics, no ads and no server of its own. Its author never receives anything about you or your parcels. To draw the map it does have to ask a few other services for things, and this page lists every one of them.

## What it reads

When you open a parcel on DPD's UK tracking site, it asks DPD about that parcel, using the sign-in Chrome already has for DPD. From the answer it uses the arrival time, the stops left, the driver's first name if DPD gives one, the sender and their logo, where the parcel is going, where the van is and, once it is delivered, the driver's photo of where it was left. It never sees your postcode being typed or your DPD sign-in details.

## Who it talks to

- **DPD** (dpd.co.uk) gets the same questions its own tracking page asks.
- **Mapbox** (mapbox.com) draws DPD's own map picture. The extension follows DPD's link to it, because that link says where the van is.
- **FOSSGIS** (routing.openstreetmap.de) works out the dotted line. It's sent where the van is and roughly where the parcel is going, rounded to about 100 metres. It isn't sent your name, your address or the parcel number. [Its privacy policy, in German](https://www.fossgis.de/datenschutzerkl%C3%A4rung/) covers what it logs.
- **OpenFreeMap** (openfreemap.org) supplies the map, so it can tell which area you're looking at. [Its privacy policy](https://openfreemap.org/privacy/) has the details.
- **Wherever DPD keeps the sender's logo** is asked for that picture.

Like any website, each of these can see your IP address.

## What it keeps

Where the van has been, and which tabs it has already switched to the live map. Both stay in your browser's memory and are gone when you close Chrome. Nothing is written to disk or synced.

## What it never does

It doesn't sell your data, pass it to anyone for any reason other than drawing this page, or use it for advertising or credit checks. Its use of data follows the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

Questions? Open an issue at https://github.com/christianjbrown/chrome-extension-dpd-live-map/issues.
