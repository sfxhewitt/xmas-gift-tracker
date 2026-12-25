// Builds the site into ./dist: one script, one stylesheet (both named after
// their contents so a phone can never mix an old half with a new half), the
// font, and the image for every emoji the game can show.
//
//   node build.mjs            (needs esbuild and @twemoji/svg; see README)
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const dist = process.env.QZ_DIST || join(here, '..', 'quiz');
const require = createRequire(import.meta.url);

// A phone can hold on to the old index.html for a few minutes after an
// update, so the script and stylesheet from the previous build stay put.
const oldIndex = existsSync(join(dist, 'index.html')) ? readFileSync(join(dist, 'index.html'), 'utf8') : '';
const keepOld = new Set(oldIndex.match(/app\.[0-9a-f]{10}\.(?:js|css)/g) || []);
mkdirSync(dist, { recursive: true });
rmSync(join(dist, 'emoji'), { recursive: true, force: true });
mkdirSync(join(dist, 'emoji'), { recursive: true });
mkdirSync(join(dist, 'fonts'), { recursive: true });

const stamp = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);

const js = await build({ entryPoints: [join(src, 'js/app.js')], bundle: true, format: 'esm', target: ['es2019'], minify: true, legalComments: 'none', write: false });
const css = await build({ entryPoints: [join(src, 'css/app.css')], bundle: true, minify: true, external: ['*.woff2'], write: false });
const jsText = js.outputFiles[0].text, cssText = css.outputFiles[0].text;
const jsName = `app.${stamp(jsText)}.js`, cssName = `app.${stamp(cssText)}.css`;
for (const f of readdirSync(dist)) if (/^app\.[0-9a-f]{10}\.(js|css)$/.test(f) && !keepOld.has(f) && f !== jsName && f !== cssName) rmSync(join(dist, f));
writeFileSync(join(dist, jsName), jsText);
writeFileSync(join(dist, cssName), cssText);
writeFileSync(join(dist, 'index.html'), readFileSync(join(src, 'index.html'), 'utf8').replace('__JS__', jsName).replace('__CSS__', cssName));
cpSync(join(here, 'fonts/fredoka.woff2'), join(dist, 'fonts/fredoka.woff2'));

// Every emoji in the bank and the screens gets its Twemoji picture.
const { POOLS, ROUNDS } = await import(join(src, 'js/questions.js'));
const { REACTIONS } = await import(join(src, 'js/host.js'));
const { splitEmoji, emojiFile, UI_EMOJI } = await import(join(src, 'js/emoji.js'));
const strings = [...Object.values(POOLS).flat().map((q) => q.emoji || ''), ...Object.values(ROUNDS).map((r) => r.icon), ...REACTIONS, UI_EMOJI];
const twemoji = dirname(require.resolve('@twemoji/svg/package.json'));
const need = new Set(strings.flatMap((s) => splitEmoji(s).map(emojiFile)));
const missing = [];
for (const name of need) {
  const from = join(twemoji, name + '.svg');
  if (existsSync(from)) cpSync(from, join(dist, 'emoji', name + '.svg')); else missing.push(name);
}
if (missing.length) { console.error('No picture for emoji:', missing.join(', ')); process.exit(1); }
console.log(`built ${jsName} (${(jsText.length / 1024).toFixed(0)} KB), ${cssName} (${(cssText.length / 1024).toFixed(0)} KB), ${readdirSync(join(dist, 'emoji')).length} emoji`);
