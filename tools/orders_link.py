#!/usr/bin/env python3
"""Turn a JSON list of orders into a Gift Tracker import link (see ORDERS.md).

Usage:  python3 tools/orders_link.py orders.json      (or pipe the JSON in on stdin)

The orders travel in the part of the link after '#', which browsers never send to a server,
so nothing about them reaches GitHub. The app reads them, merges them and clears the address bar.
"""
import base64
import json
import sys
import zlib

BASE = 'https://sfxhewitt.github.io/xmas-gift-tracker/'
STATUSES = {'Ordered', 'Delayed', 'Dispatched', 'Delivered', 'Cancelled', 'Refunded'}


def b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode().rstrip('=')


def main() -> None:
    src = open(sys.argv[1], encoding='utf-8') if len(sys.argv) > 1 and sys.argv[1] != '-' else sys.stdin
    data = json.load(src)
    orders = data if isinstance(data, list) else data.get('orders', [])
    problems = []
    for i, o in enumerate(orders):
        for field in ('shop', 'name'):
            if not str(o.get(field, '')).strip():
                problems.append(f'order {i + 1}: missing {field}')
        if o.get('status', 'Ordered') not in STATUSES:
            problems.append(f"order {i + 1}: status must be one of {sorted(STATUSES)}")
        if o.get('price') is not None and not isinstance(o['price'], (int, float)):
            problems.append(f'order {i + 1}: price must be a number')
    if problems:
        sys.exit('\n'.join(problems))
    raw = json.dumps({'v': 1, 'orders': orders}, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    code = b64(raw)
    if len(code) > 6000:  # long lists: deflate it (the app unzips "z." codes)
        z = zlib.compressobj(9, zlib.DEFLATED, -15)
        code = 'z.' + b64(z.compress(raw) + z.flush())
    print(BASE + '#orders=' + code)


if __name__ == '__main__':
    main()
