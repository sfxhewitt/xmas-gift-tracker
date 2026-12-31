#!/usr/bin/env python3
"""Turn downloaded sources into the files the quiz plays and shows.

  python3 media.py <source folder>

The source folder holds pics/<slug>.src, tune/<key>.src, genre/<id>.src and
bed/<name>.src, with pics.json and picked.json saying where each came from.
Writes ../quiz/pictures, ../quiz/music, ../quiz/credits.html, src/js/tunes.js
and src/js/credits.js. Needs ffmpeg and Pillow.
"""
import html, json, os, re, subprocess, sys
from PIL import Image, ImageOps

here = os.path.dirname(os.path.abspath(__file__))
src = os.path.abspath(sys.argv[1])
out = os.environ.get('QZ_DIST') or os.path.join(here, '..', 'quiz')
os.chdir(here)

def fnv(t):  # the same as hash() in util.js
    h = 2166136261
    for c in t:
        h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    s = ''
    while True:
        h, r = divmod(h, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
        if not h: return s

js = lambda code: json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code]))
slug = lambda s: re.sub('[^a-z0-9]+', '-', s.lower()).strip('-')
LINKS = {'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'EFF OAL-1': 'https://commons.wikimedia.org/wiki/Template:EFF-OAL', 'GFDL 1.2': 'https://www.gnu.org/licenses/old-licenses/fdl-1.2.html'}
def licence(l):
    l = {'EEF OAL-1': 'EFF OAL-1', 'Public Domain': 'Public domain'}.get(l, l)
    m = re.match(r'CC (BY(?:-SA)?) ([\d.]+)(?: (\w\w))?$', l)
    if m: return l, f"https://creativecommons.org/licenses/{m[1].lower()}/{m[2]}/{m[3] + '/' if m[3] else ''}"
    return l, LINKS.get(l, '')
def person(a):
    a = html.unescape(a).strip()
    a = re.split(r'\s*(?:►|https?://|\(See |\(see )', a)[0].strip(' .;,')
    return a if len(a) <= 60 else a[:57].rsplit(' ', 1)[0] + '…'

credits, table = {}, {'Photos': [], 'Music': []}
for d in ('pictures', 'music'): os.makedirs(os.path.join(out, d), exist_ok=True)

# ---- photos
info, seen = json.load(open(f'{src}/pics.json')), set()
rows = js("import('./src/js/pictures.js').then(m=>console.log(JSON.stringify(m.PICTURES)))")
for r in rows:
    f, i = f'{src}/pics/{slug(r[0])}.src', info.get(r[0])
    if not (i and os.path.exists(f)): print('no photo:', r[0]); continue
    k = fnv('photo' + slug(r[0])); seen.add(k + '.jpg')
    im = Image.open(f); icc = im.info.get('icc_profile'); im = ImageOps.exif_transpose(im).convert('RGB')
    im.thumbnail((1280, 1280), Image.LANCZOS)
    im.save(f'{out}/pictures/{k}.jpg', quality=80, progressive=True, icc_profile=icc)
    l, u = licence(i['lic']); who = person(i['artist'])
    credits[k] = f"Photo: {who}, {l}"
    table['Photos'].append((r[1], who, l, u, i['page'], 'resized'))
for f in os.listdir(f'{out}/pictures'):
    if f not in seen: os.remove(f'{out}/pictures/{f}')

# ---- music
def run(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)
def clip(f, start, secs, o):
    run('-ss', start, '-t', secs + 6, '-i', f, '-map', '0:a:0', '-af',
        f'silenceremove=start_periods=1:start_threshold=-46dB,atrim=0:{secs},asetpts=N/SR/TB,loudnorm=I=-15:TP=-1.5:LRA=9,afade=t=in:d=0.04,areverse,afade=t=in:d=0.9,areverse',
        '-ar', 44100, '-ac', 2, '-b:a', '96k', '-map_metadata', -1, o)
seen, tunes = set(), []
starts = json.load(open(f'{src}/starts.json')) if os.path.exists(f'{src}/starts.json') else {}
for t in json.load(open(f'{src}/picked.json')):
    f = f"{src}/tune/{t['key']}.src"
    if not os.path.exists(f): print('no recording:', t['key']); continue
    at = starts.get(t['key'], t['start']); at = float(at) if at != 'E' else None
    if at is None: print('no start time:', t['key']); continue
    if at < 0: at += float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
    k = fnv('music' + t['key']); seen.add(k + '.mp3')
    clip(f, at, 16, f'{out}/music/{k}.mp3')
    l, u = licence(t['lic']); who = person(t['artist']) or re.sub(r'\.\w+$', '', t['title'][5:])
    credits[k] = f"Recording: {who}, {l}"
    table['Music'].append((t['answer'], who, l, u, t['page'], 'extract'))
    tunes.append([t['key'], t['answer'], *t['wrong'], t['fact']])
for g, *_ in js("import('./src/js/bank4.js').then(m=>console.log(JSON.stringify(m.GENRES)))"):
    k = fnv('music' + g); seen.add(k + '.mp3')
    run('-i', f'{src}/genre/{g}.src', '-t', 15.4, '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9,silenceremove=stop_periods=1:stop_duration=0.3:stop_threshold=-46dB,areverse,afade=t=in:d=0.4,areverse', '-ar', 44100, '-ac', 2, '-b:a', '96k', '-map_metadata', -1, f'{out}/music/{k}.mp3')
for b in ('lobby', 'think', 'winner'):
    f = f'{src}/bed/{b}.src'; seen.add(b + '.mp3')
    # The end is blended into the start, so the loop has no gap.
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])) - 0.6
    run('-i', f, '-i', f, '-filter_complex', f'[0:a]atrim=2:{d},asetpts=N/SR/TB[a];[1:a]atrim=0:2,asetpts=N/SR/TB[b];[a][b]acrossfade=d=1.9:c1=tri:c2=tri,loudnorm=I=-16:TP=-1.5', '-ar', 44100, '-ac', 2, '-b:a', '112k', '-map_metadata', -1, f'{out}/music/{b}.mp3')
for f in os.listdir(f'{out}/music'):
    if f not in seen: os.remove(f'{out}/music/{f}')

q = lambda v: "'" + v.replace('\\', '\\\\').replace("'", "\\'") + "'"
open('src/js/tunes.js', 'w').write('// Made by media.py from picked.json.\n// [recording, answer, wrong, wrong, wrong, fact]\nexport const TUNES = [\n' + ''.join('  [' + ', '.join(map(q, r)) + '],\n' for r in tunes) + '];\n')
open('src/js/credits.js', 'w').write('// Made by media.py. Who took each photo and made each recording.\nexport const CREDITS = {\n' + ''.join(f"  {q(k)}: {q(v)},\n" for k, v in credits.items()) + '};\n')
e = html.escape
page = '<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Quizmas credits (contains answers)</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}td,th{text-align:left;padding:.3rem .8rem .3rem 0;border-bottom:1px solid #ddd}table{border-collapse:collapse}</style><h1>Quizmas credits</h1><p>This page gives answers away. The music style clips, background music and quizmaster’s voice were made with ElevenLabs.</p>'
for h, rs in table.items():
    page += f'<h2>{h}</h2><table><tr><th>What<th>Who<th>Licence<th>Changes</tr>' + ''.join(f'<tr><td><a href="{e(p)}">{e(a)}</a><td>{e(w)}<td>' + (f'<a href="{e(u)}">{e(l)}</a>' if u else e(l)) + f'<td>{c}</tr>' for a, w, l, u, p, c in rs) + '</table>'
open(f'{out}/credits.html', 'w').write(page + '</html>\n')
print(len(table['Photos']), 'photos,', len(tunes), 'recordings,', len(seen), 'music files')
