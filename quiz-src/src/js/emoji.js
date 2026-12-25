// Emoji are drawn from bundled images (Twemoji) rather than the device's own
// font, so a Fire TV shows exactly what the phones show, and nothing turns
// into an empty box on an older TV.
const isFlagLetter = (cp) => cp >= 0x1f1e6 && cp <= 0x1f1ff;
const isTone = (cp) => cp >= 0x1f3fb && cp <= 0x1f3ff;

// Split a string into whole emoji, each as a list of code points.
export function splitEmoji(str) {
  const cps = Array.from(String(str), (ch) => ch.codePointAt(0));
  const out = [];
  for (let i = 0; i < cps.length; i++) {
    const cp = cps[i];
    if (cp <= 0x20) continue;
    const g = [cp];
    if (isFlagLetter(cp) && isFlagLetter(cps[i + 1])) g.push(cps[++i]);
    else {
      for (;;) {
        const n = cps[i + 1];
        if (n === 0xfe0f || n === 0x20e3 || isTone(n) || (n >= 0xe0020 && n <= 0xe007f)) g.push(cps[++i]);
        else if (n === 0x200d && cps[i + 2] !== undefined) { g.push(cps[++i]); g.push(cps[++i]); } else break;
      }
    }
    out.push(g);
  }
  return out;
}

// Twemoji's file name for one emoji.
export const emojiFile = (g) => (g.includes(0x200d) ? g : g.filter((c) => c !== 0xfe0f)).map((c) => c.toString(16)).join('-');

export function emojiHtml(str, cls = 'emo') {
  return splitEmoji(str).map((g) => `<img class="${cls}" alt="${String.fromCodePoint(...g)}" src="emoji/${emojiFile(g)}.svg" draggable="false">`).join('');
}

// Emoji the screens use outside the question bank. The build copies the
// image for each of these (and every emoji in the bank) into the site.
export const UI_EMOJI = '👑🔥🃏🥇🥈🥉⭐📱👀⏳🔊🔇⏸️🎁🎅✅❌🎯💤🎶';
