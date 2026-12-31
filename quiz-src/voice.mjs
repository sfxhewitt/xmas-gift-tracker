// Makes the quizmaster's voice clips.
//   node voice.mjs plan              what still needs recording, split into batches
//   node voice.mjs cut batch.json status.json
//       cuts one long recording into clips. status.json is the finished
//       ElevenLabs result: it holds the audio link and when each word was said.
// Lines are recorded together with a pause between them, then cut apart.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { POOLS, ROUNDS, speech, clipId, roundSpeech } from './src/js/questions.js';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.QZ_VOICE || join(here, '..', 'quiz', 'voice');
const index = join(out, 'clips.json');
const clips = existsSync(index) ? JSON.parse(readFileSync(index, 'utf8')) : {};
const [cmd, batchFile, statusFile] = process.argv.slice(2);
const PAUSE = '\n\n'; // a new paragraph gets a natural pause

if (cmd === 'plan') {
  const all = new Map([...Object.values(ROUNDS).map(roundSpeech), ...Object.values(POOLS).flat().map(speech)].map((t) => [clipId(t), t]));
  const todo = [...all].filter(([id]) => !clips[id]);
  const batches = [];
  let size = Infinity;
  for (const x of todo) { if (size + x[1].length > 2300) { batches.push([]); size = 0; } batches.at(-1).push(x); size += x[1].length; }
  mkdirSync(batchFile || 'batches', { recursive: true });
  batches.forEach((b, i) => writeFileSync(join(batchFile || 'batches', `b${String(i).padStart(2, '0')}.json`), JSON.stringify({ lines: b, prompt: b.map((x) => x[1]).join(PAUSE) }, null, 1)));
  console.log(`${todo.length} lines to record in ${batches.length} batches, ${todo.reduce((n, x) => n + x[1].length, 0)} characters`);
} else if (cmd === 'cut') {
  const { lines } = JSON.parse(readFileSync(batchFile, 'utf8'));
  const media = JSON.parse(readFileSync(statusFile, 'utf8')).media[0];
  const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const words = media.words.filter((w) => plain(w.text));
  let at = 0;
  const spans = lines.map(([, text]) => {
    const want = plain(text), first = at;
    let got = '';
    while (got.length < want.length && at < words.length) got += plain(words[at++].text);
    if (got !== want) throw new Error(`words do not match: "${text}" but heard "${got}"`);
    return [first, at - 1];
  });
  if (at !== words.length) throw new Error('there is more in the recording than expected');
  const gaps = spans.slice(1).map(([f]) => words[f].start - words[f - 1].end);
  console.log(`shortest pause ${Math.min(...gaps).toFixed(2)} s`);
  mkdirSync(out, { recursive: true });
  const wav = join(out, 'tmp.mp3');
  execFileSync('curl', ['-sfL', '-o', wav, media.url]);
  spans.forEach(([f, l], i) => {
    // Never cut into the line before or after.
    const before = f ? (words[f - 1].end + words[f].start) / 2 : 0, after = l + 1 < words.length ? (words[l].end + words[l + 1].start) / 2 : Infinity;
    const from = Math.max(before, words[f].start - 0.06), len = Math.min(after, words[l].end + 0.18) - from, id = lines[i][0];
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(from), '-t', String(len), '-i', wav, '-af', `afade=t=in:d=0.03,afade=t=out:st=${(len - 0.08).toFixed(3)}:d=0.08`, '-ac', '1', '-ar', '44100', '-b:a', '48k', join(out, id + '.mp3')]);
    clips[id] = Math.round(len * 1000);
  });
  execFileSync('rm', [wav]);
  writeFileSync(index, JSON.stringify(clips));
  console.log(`${spans.length} clips cut, ${Object.keys(clips).length} in total`);
}
