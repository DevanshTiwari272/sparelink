# SpareLink API
Setup: keep your MONGODB_URI in .env, add JWT_SECRET, then `npm install` and `npm start`.
Make a secret: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

Logged-in requests send the header: Authorization: Bearer <token>

| Request | Who | Send |
|---|---|---|
| POST /api/auth/signup | anyone | name, email, phone, password, role (individual, factory, retailer). Factory/retailer also: businessName, address, latitude, longitude, openingHours (optional) |
| POST /api/auth/login | anyone | email (or mobile number), password. The account type is the one saved at signup |
| GET /api/auth/me | logged in | |
| GET /api/products, /api/products/:id | anyone | ?q= and ?category= |
| GET /api/search | user or factory | `?q=` (name, code or alias), `?category=` (comma list, e.g. bolt,nut), `?lat=` and `?lng=` (the person's location). Returns `results` nearest first, with `distanceKm`, and `closestId` |
| GET /api/products/:id/retailers | user or factory | |
| POST /api/products | retailer | code, name, category, size, lengthMm, aliases |
| GET /api/inventory | retailer (own only) | |
| POST /api/inventory | retailer | productId, itemCode, listedQuantity, price, condition, `image` (optional photo: JPG, PNG or WebP, max 3 MB). Send as multipart/form-data |
| PATCH /api/inventory/:id | retailer (own only) | itemCode, price, listedQuantity, condition, `image` (replaces the photo), `removeImage=true` (deletes it). Multipart/form-data or JSON |
| POST /api/inventory/:id/renew | retailer (own only) | optional price, listedQuantity |
| DELETE /api/inventory/:id | retailer (own only) | |

Photos are stored inside MongoDB, on the listing itself (field `image`, hidden from normal queries). The listing keeps `imageUrl` (e.g. `/api/images/inventory/<id>?v=...`); open it at `http://<server>` + `imageUrl`. `GET /api/images/inventory/:id` is public so `<img>` tags can load it. Search, inventory and `/products/:id/retailers` results include `imageUrl`.

## Demo data
`npm run seed` creates two demo logins (password `Demo@12345`): `demo.buyer@dheelepurze.in` and
`demo.retailer@dheelepurze.in`, plus a few sample listings. It is safe to run more than once.

## Photo stock entry and monthly sales (retailer only)

| Request | Send |
|---|---|
| POST /api/ocr/extract | multipart form, field `file` (JPG, PNG or WebP, max 10 MB). Returns the items the OCR service read; nothing is saved |
| POST /api/sales | inventoryId, quantity, occurredAt (optional). Reduces the listing's quantity and records the sale |
| GET /api/sales/summary | ?month=12&year=2026. Units sold, products sold, top seller and sales by product |

Listing photos: POST and PATCH /api/inventory accept multipart with an `image` file (max 3 MB). GET /api/images/inventory/:id returns the photo.
