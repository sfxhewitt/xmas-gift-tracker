# 🎄 Christmas Gift Tracker: Joshua, Jude & Joey

**Live app:** https://sfxhewitt.github.io/xmas-gift-tracker/

A small, phone-friendly web app for planning and tracking Christmas presents for the kids. It's plain HTML/CSS/JS: no build step, no backend, no accounts, no tracking.

## What it does
- **A tab per kid** (Joshua, Jude, Joey) with an editable profile: age, interests and budget.
- **Find ideas (automatic):** a built-in curated catalogue of ~190 gift ideas, tagged by age band and interest (gaming, PC/desk setup, Pokémon, LEGO, books, sport, art, crafts, tech, outdoors, music, science, animals and more). Ideas re-rank themselves as soon as you change a kid's age, interests or budget. Filter by category or max price, shuffle, or hide ideas that aren't right.
- **One-tap UK shop searches** for every idea: Amazon.co.uk, Argos, Smyths Toys, John Lewis, Currys, eBay UK and Google Shopping UK. There's also a "Search shops" tab for anything else.
- **Paste a link, done:** paste a product link from any shop into a kid's gift list and the name, price, shop and picture are filled in and the item goes straight into *To buy*. The page is read through public CORS relays (the app has no server), so a shop that blocks them still gets added with whatever could be worked out from the link, ready for you to add the price.
- **Save items:** name, link, price (£), shop (auto-detected from the link), notes, priority (🔥 must-have / ⭐ really want / 🙂 nice to have) and status (Idea → Saved → Bought → Wrapped; tap the pill to move it on).
- **📦 Orders from your emails:** Claude reads your order emails and sends a link; tap it and each order lands in the Orders tab with its price, shop and delivery status. Sure guesses go straight onto that person's list as *Bought*; unsure ones wait under *Who's it for?* for one tap. "＋ Someone else" adds a tab for a grown-up (e.g. Shell). See [ORDERS.md](ORDERS.md).
- **Money tab:** budget, bought, still to buy and money left for each kid and in total. There's a **"Buy when I have money"** list sorted by priority, and an **"I have £X now"** box that highlights what you can afford.
- **Fairness view** on the Money tab: presents and spend per kid, side by side.
- **Optional own fetcher:** `worker/worker.js` is a small Cloudflare Worker that fetches shop pages more reliably than the public relays. Deploy it, then set `FETCHER_URL` in `app.js`.
- **Christmas countdown**, with dark and light themes.
- **Backups:** everything is saved in this browser (localStorage). Use **Export backup** / **Import backup** (JSON) to keep a copy or move it to another device.

## Files
- `index.html`: page shell
- `style.css`: styling (dark/light, mobile-first)
- `catalogue.js`: curated gift idea catalogue
- `app.js`: app logic
- `tools/orders_link.py`: turns a list of orders into an import link

Hosted on GitHub Pages from `main` (root).
