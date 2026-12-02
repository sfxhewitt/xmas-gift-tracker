# Orders from emails

The 📦 Orders tab keeps track of presents that have been ordered online. Claude reads the order
emails, works out the item, price and delivery status, guesses who each one is for, and sends a
link. Tapping the link (or pasting it into the Orders tab) brings the orders into the app.

- **Sure guesses** go straight onto that person's list as *Bought*, marked "my guess" until confirmed.
- **Unsure ones** wait under **Who's it for?** with the guess highlighted, one tap to file them.
  "＋ Someone else" adds a new person tab (e.g. Shell); "Not a gift" tucks it away.
- **Sending the same order again** only updates its delivery status, price and tracking, and fills in a missing picture or product link. Who it's
  for is never changed by a link, so links can be resent safely.

The app has no server and the data stays on the phone. The orders travel after the `#` in the link,
which browsers don't send to GitHub.

## Making a link

Write the orders as JSON and run:

```
python3 tools/orders_link.py orders.json
```

Each order line (one per item):

| field | | example |
|---|---|---|
| `shop` | required | `"Scan"` |
| `name` | required: the item, tidied up | `"Corsair TC100 Relaxed Gaming Chair (Black, Fabric)"` |
| `order` | order number | `"E6221458"` |
| `date` | ordered on, `YYYY-MM-DD` | `"2026-11-30"` |
| `qty` | default 1 | `1` |
| `price` | £ for this line, inc VAT, without delivery | `149.99` |
| `ship` | delivery charge | `11.99` |
| `total` | order total | `161.98` |
| `status` | `Ordered`, `Delayed`, `Dispatched`, `Delivered`, `Cancelled` or `Refunded` | `"Dispatched"` |
| `eta` | expected delivery, `YYYY-MM-DD` | `"2026-12-03"` |
| `track` | tracking page | `"https://…"` |
| `link` | product page (no tracking parameters) | `"https://…"` |
| `image` | product picture (a shop or CDN image; the email's own product image works well) | `"https://cdn.shopify.com/…"` |
| `mail` | Gmail link to the email | `"https://mail.google.com/…"` |
| `guess` | who it's probably for: a person's name, or `"none"` if it looks like it isn't a present | `"Joshua"` |
| `why` | a few words on the guess | `"Quest 3 accessory; Josh has a Quest 3"` |
| `sure` | `true` files it straight away, `false` asks first | `false` |
| `confirmed` | `true` when Danny has said who it's for: filed without the "my guess" note, and also files an order already in the app that was waiting or only guessed | `true` |

Orders are matched on `shop` + `order` + `name`, so keep those the same between links.

Leave out addresses, phone numbers, payment details and delivery PINs.
