// The Quizmas cast: twelve original Christmas characters drawn as SVG.
// Plain strings only, so this file also loads under Node.
const INK = '#2b2118';

const eyes = (y, dx, r = 3.3, c = INK) => {
  const l = 60 - dx, rt = 60 + dx, h = (r * 0.36).toFixed(2);
  return `<circle cx="${l}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${rt}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${l + 1.1}" cy="${y - 1.1}" r="${h}" fill="#fff"/><circle cx="${rt + 1.1}" cy="${y - 1.1}" r="${h}" fill="#fff"/>`;
};
const cheeks = (y, dx, c = '#ff8fa3', r = 5) => `<circle cx="${60 - dx}" cy="${y}" r="${r}" fill="${c}" opacity=".55"/><circle cx="${60 + dx}" cy="${y}" r="${r}" fill="${c}" opacity=".55"/>`;
const smile = (y, w = 7, c = '#8a3324', sw = 2.6) => `<path d="M${60 - w} ${y}q${w} ${(w * 0.95).toFixed(1)} ${w * 2} 0" stroke="${c}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
const shoulders = (c, top = 94) => `<path d="M16 122c3-${122 - top - 4} 19-${122 - top} 44-${122 - top}s41 ${4} 44 ${122 - top}z" fill="${c}"/>`;

const ART = {
  santa: ['Santa', '#2d6a9f', `
    ${shoulders('#d62839')}
    <path d="M28 60c-4 34 12 54 32 54s36-20 32-54c-8 9-20 12-32 12s-24-3-32-12z" fill="#fff"/>
    <ellipse cx="60" cy="60" rx="25" ry="20" fill="#f6cfae"/>
    <path d="M30 50C31 27 44 14 63 14c16 0 28 8 35 22l-12 7c-3-6-7-9-11-10 5 5 8 11 8 17z" fill="#d62839"/>
    <rect x="26" y="43" width="68" height="14" rx="7" fill="#fff"/>
    <circle cx="97" cy="42" r="9" fill="#fff"/>
    ${eyes(63, 11)}${cheeks(70, 18)}
    <path d="M60 76c-5-6-16-5-21 3 8 4 16 2 21-2 5 4 13 6 21 2-5-8-16-9-21-3z" fill="#fff"/>
    <circle cx="60" cy="71" r="5.2" fill="#ee9c8a"/>
    <path d="M54 84q6 5 12 0" stroke="#b5453c" stroke-width="2.6" fill="none" stroke-linecap="round"/>`],

  mrsclaus: ['Mrs Claus', '#7b4b94', `
    <circle cx="60" cy="56" r="33" fill="#f1f3f6"/>
    <circle cx="60" cy="20" r="13" fill="#f1f3f6"/>
    <circle cx="60" cy="20" r="13" fill="none" stroke="#d9dde4" stroke-width="2"/>
    ${shoulders('#d62839')}
    <ellipse cx="60" cy="98" rx="29" ry="9" fill="#fff"/>
    <ellipse cx="60" cy="65" rx="24" ry="23" fill="#f6cfae"/>
    <path d="M35 60C36 38 84 38 85 60 74 47 46 47 35 60z" fill="#f1f3f6"/>
    <circle cx="33" cy="66" r="7" fill="#f1f3f6"/><circle cx="87" cy="66" r="7" fill="#f1f3f6"/>
    ${eyes(66, 11, 2.8)}${cheeks(74, 17)}
    <circle cx="49" cy="66" r="8.5" fill="#fff" fill-opacity=".22" stroke="#e0b03a" stroke-width="2.2"/>
    <circle cx="71" cy="66" r="8.5" fill="#fff" fill-opacity=".22" stroke="#e0b03a" stroke-width="2.2"/>
    <path d="M57.500 66h5" stroke="#e0b03a" stroke-width="2.2"/>
    ${smile(78, 6, '#b5453c')}
    <ellipse cx="51" cy="12" rx="8" ry="4" fill="#2a9d4b" transform="rotate(-25 51 12)"/>
    <ellipse cx="68" cy="11" rx="8" ry="4" fill="#238a40" transform="rotate(25 68 11)"/>
    <circle cx="59" cy="12" r="3.4" fill="#e63946"/><circle cx="63" cy="16" r="3.2" fill="#d62839"/>`],

  reindeer: ['Reindeer', '#2f8f6b', `
    <g fill="none" stroke="#d8b384" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round">
      <path d="M44 36C38 28 35 20 34 9M39 26l-11-5M36 17l7-8"/>
      <path d="M76 36c6-8 9-16 10-27M81 26l11-5M84 17l-7-8"/>
    </g>
    ${shoulders('#9c6644', 96)}
    <ellipse cx="30" cy="50" rx="11" ry="7" fill="#9c6644" transform="rotate(-25 30 50)"/>
    <ellipse cx="90" cy="50" rx="11" ry="7" fill="#9c6644" transform="rotate(25 90 50)"/>
    <ellipse cx="30" cy="50" rx="6" ry="3.500" fill="#e8b796" transform="rotate(-25 30 50)"/>
    <ellipse cx="90" cy="50" rx="6" ry="3.500" fill="#e8b796" transform="rotate(25 90 50)"/>
    <ellipse cx="60" cy="62" rx="27" ry="26" fill="#a9714b"/>
    <ellipse cx="60" cy="76" rx="17" ry="13" fill="#ecd4b4"/>
    <ellipse cx="60" cy="69" rx="7.500" ry="5.500" fill="#3b2a20"/>
    <ellipse cx="58" cy="67.500" rx="2.200" ry="1.300" fill="#fff" opacity=".7"/>
    ${eyes(56, 12, 3.6)}${cheeks(68, 21, '#ff8fa3', 4.500)}
    ${smile(79, 6, '#6b3f2a')}
    <path d="M30 98q30 13 60 0v12q-30 13-60 0z" fill="#d62839"/>
    <path d="M40 101.500v12M52 104.500v12M68 104.500v12M80 101.500v12" stroke="#fff" stroke-width="3.500"/>
    <circle cx="60" cy="113" r="6" fill="#f6c343"/><path d="M56 113h8" stroke="#a87b12" stroke-width="1.800"/>`],

  robin: ['Robin', '#5aa9e6', `
    <path d="M86 84l22 8-20 6z" fill="#6f5540"/>
    <circle cx="60" cy="66" r="36" fill="#8d6e52"/>
    <path d="M26 66q-6 20 10 30-5-14-2-30z" fill="#6f5540"/>
    <path d="M94 66q6 20-10 30 5-14 2-30z" fill="#6f5540"/>
    <path d="M60 44c-17 0-27 12-27 28 0 18 12 30 27 30s27-12 27-30c0-16-10-28-27-28z" fill="#f4622a"/>
    <ellipse cx="60" cy="97" rx="17" ry="9" fill="#f6ead9"/>
    ${eyes(57, 12, 4)}${cheeks(67, 19, '#ffb199', 4.500)}
    <path d="M53 62h14l-7 10z" fill="#f6b93b"/>
    <path d="M53 62h14l-7 3.500z" fill="#e09a1f"/>
    <path d="M50 108v9m-4 0h8M70 108v9m-4 0h8" stroke="#e09a1f" stroke-width="2.600" stroke-linecap="round"/>
    <path d="M38 34C42 18 58 10 76 14c-6 4-7 12-4 20z" fill="#d62839"/>
    <rect x="34" y="30" width="42" height="9" rx="4.500" fill="#fff"/>
    <circle cx="78" cy="13" r="6" fill="#fff"/>`],

  penguin: ['Penguin', '#f4a261', `
    <ellipse cx="60" cy="74" rx="34" ry="44" fill="#232a3b"/>
    <ellipse cx="24" cy="86" rx="8" ry="18" fill="#232a3b" transform="rotate(18 24 86)"/>
    <ellipse cx="96" cy="86" rx="8" ry="18" fill="#232a3b" transform="rotate(-18 96 86)"/>
    <circle cx="48" cy="60" r="15" fill="#fff"/><circle cx="72" cy="60" r="15" fill="#fff"/>
    <ellipse cx="60" cy="90" rx="23" ry="28" fill="#fff"/>
    ${eyes(59, 11, 3.6)}${cheeks(68, 19, '#ff8fa3', 4.500)}
    <path d="M52 66h16l-8 9z" fill="#ff9f1c"/><path d="M52 66h16l-8 3z" fill="#e58a0c"/>
    <path d="M30 46C34 20 86 20 90 46z" fill="#2ec4b6"/>
    <path d="M42 30l6 14M60 25v19M78 30l-6 14" stroke="#1a9a8e" stroke-width="3"/>
    <rect x="27" y="40" width="66" height="10" rx="5" fill="#fff"/>
    <circle cx="60" cy="19" r="8" fill="#fff"/>`],

  elf: ['Elf', '#f6bd60', `
    ${shoulders('#d62839', 98)}
    <path d="M24 122l8-22 9 11 9-13 10 13 10-13 9 13 9-11 8 22z" fill="#2a9d4b"/>
    <path d="M40 62L20 50l10 24z" fill="#f6cfae"/><path d="M80 62l20-12-10 24z" fill="#f6cfae"/>
    <path d="M38 62l-11-6 6 13z" fill="#eab592"/><path d="M82 62l11-6-6 13z" fill="#eab592"/>
    <ellipse cx="60" cy="68" rx="23" ry="22" fill="#f6cfae"/>
    <path d="M36 56c8 6 16-6 24-1s16 5 24 1c-2-10-12-14-24-14s-22 4-24 14z" fill="#b5651d"/>
    <path d="M33 52C34 26 56 10 96 12 82 22 84 38 87 52z" fill="#2a9d4b"/>
    <path d="M60 20c12-6 24-8 36-8-9 6-12 14-12 22z" fill="#238a40"/>
    <rect x="30" y="46" width="60" height="10" rx="5" fill="#d62839"/>
    <circle cx="97" cy="13" r="6" fill="#f6c343"/>
    ${eyes(68, 10)}${cheeks(76, 16)}
    <path d="M51 79q9 9 18 0" fill="#fff" stroke="#8a3324" stroke-width="2.400" stroke-linejoin="round"/>
    <circle cx="55" cy="73" r="1" fill="#c98b6b"/><circle cx="65" cy="73" r="1" fill="#c98b6b"/><circle cx="60" cy="74.500" r="1" fill="#c98b6b"/>`],

  snowman: ['Snowman', '#3d5a80', `
    <ellipse cx="60" cy="122" rx="44" ry="26" fill="#fff"/>
    <circle cx="60" cy="64" r="29" fill="#fff"/>
    <path d="M40 84a29 29 0 0 0 44-4 34 34 0 0 1-44 4z" fill="#dbe7f5"/>
    ${eyes(60, 11, 3.8, '#1f2430')}${cheeks(70, 19, '#ffb3c1', 4.500)}
    <path d="M60 66l24 6-24 5z" fill="#ff8c1a"/>
    <g fill="#1f2430"><circle cx="47" cy="78" r="2"/><circle cx="52" cy="82" r="2"/><circle cx="58" cy="84" r="2"/><circle cx="64" cy="83.500" r="2"/><circle cx="70" cy="81" r="2"/></g>
    <rect x="30" y="35" width="60" height="8" rx="4" fill="#1f2430"/>
    <rect x="40" y="8" width="40" height="30" rx="4" fill="#1f2430"/>
    <rect x="40" y="27" width="40" height="8" fill="#d62839"/>
    <path d="M33 92q27 13 54 0v11q-27 13-54 0z" fill="#2a9d4b"/>
    <path d="M70 101l7 19H65l-4-17z" fill="#238a40"/>
    <path d="M44 96v11M56 99v11" stroke="#f6c343" stroke-width="3"/>`],

  polarbear: ['Polar Bear', '#1b998b', `
    ${shoulders('#f8fbff', 94)}
    <circle cx="36" cy="36" r="11" fill="#f8fbff"/><circle cx="84" cy="36" r="11" fill="#f8fbff"/>
    <circle cx="36" cy="36" r="5.500" fill="#cfd9e6"/><circle cx="84" cy="36" r="5.500" fill="#cfd9e6"/>
    <ellipse cx="60" cy="62" rx="31" ry="28" fill="#f8fbff"/>
    <ellipse cx="60" cy="73" rx="15" ry="11" fill="#e1eaf4"/>
    <ellipse cx="60" cy="67" rx="6.500" ry="4.800" fill="#1f2430"/>
    <path d="M60 72v4m0 0q-5 5-9 1m9-1q5 5 9 1" stroke="#1f2430" stroke-width="2.200" fill="none" stroke-linecap="round"/>
    ${eyes(56, 13, 3.400, '#1f2430')}${cheeks(66, 22, '#ff8fa3', 4.500)}
    <path d="M30 50C32 16 88 16 90 50" fill="none" stroke="#d62839" stroke-width="5.500" stroke-linecap="round"/>
    <circle cx="29" cy="54" r="10" fill="#d62839"/><circle cx="91" cy="54" r="10" fill="#d62839"/>
    <circle cx="29" cy="54" r="5" fill="#f25c66"/><circle cx="91" cy="54" r="5" fill="#f25c66"/>
    <path d="M32 96q28 12 56 0v11q-28 12-56 0z" fill="#d62839"/>
    <path d="M42 99.500v11M54 102v11M66 102v11M78 99.500v11" stroke="#fff" stroke-width="3.500"/>`],

  gingerbread: ['Gingerbread', '#84c5f4', `
    <path d="M20 122c0-22 16-32 40-32s40 10 40 32z" fill="#b5733c"/>
    <circle cx="60" cy="56" r="29" fill="#b5733c"/>
    <circle cx="60" cy="56" r="24.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-dasharray=".1 6.300" stroke-linecap="round"/>
    <path d="M42 36q4.500-8 9 0t9 0 9 0 9 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="49" cy="55" r="5" fill="#fff"/><circle cx="71" cy="55" r="5" fill="#fff"/>
    <circle cx="49.500" cy="55.500" r="2.400" fill="${INK}"/><circle cx="71.500" cy="55.500" r="2.400" fill="${INK}"/>
    ${cheeks(64, 17, '#ff6b81', 4.500)}
    <path d="M50 67q10 9 20 0" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/>
    <path d="M60 92l-13-7v14zM60 92l13-7v14z" fill="#d62839"/><circle cx="60" cy="92" r="4" fill="#f25c66"/>
    <circle cx="60" cy="106" r="4.500" fill="#2ec4b6"/><circle cx="60" cy="118" r="4.500" fill="#f6c343"/>
    <path d="M26 110q5-4 10 0M84 110q5-4 10 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`],

  pudding: ['Pudding', '#f7c948', `
    <ellipse cx="60" cy="106" rx="50" ry="10" fill="#fff"/>
    <ellipse cx="60" cy="106" rx="50" ry="10" fill="none" stroke="#d6dde6" stroke-width="2"/>
    <path d="M18 88C18 50 36 30 60 30s42 20 42 58c0 12-18 18-42 18s-42-6-42-18z" fill="#5b3a29"/>
    <g fill="#3e2418"><circle cx="30" cy="84" r="2.500"/><circle cx="44" cy="96" r="2.500"/><circle cx="78" cy="97" r="2.500"/><circle cx="92" cy="84" r="2.500"/><circle cx="60" cy="99" r="2.500"/></g>
    <g fill="#8a5a3b"><circle cx="37" cy="92" r="2"/><circle cx="86" cy="92" r="2"/><circle cx="69" cy="92" r="1.800"/></g>
    <path d="M23 66C25 42 42 30 60 30s35 12 37 36c-3 9-8-4-14 4-5 8-11-6-17 2-5 8-11-7-17 1-5 7-11-8-16 0-4 7-9 3-10-7z" fill="#fff"/>
    <circle cx="49" cy="79" r="5.200" fill="#fff"/><circle cx="71" cy="79" r="5.200" fill="#fff"/>
    <circle cx="49.600" cy="79.600" r="2.600" fill="${INK}"/><circle cx="71.600" cy="79.600" r="2.600" fill="${INK}"/>
    ${cheeks(87, 17, '#ff8fa3', 4.500)}
    <path d="M53 88q7 6 14 0" fill="none" stroke="#ffd9c0" stroke-width="2.800" stroke-linecap="round"/>
    <ellipse cx="47" cy="24" rx="12" ry="6" fill="#2a9d4b" transform="rotate(-28 47 24)"/>
    <ellipse cx="73" cy="24" rx="12" ry="6" fill="#238a40" transform="rotate(28 73 24)"/>
    <circle cx="56" cy="24" r="5" fill="#e63946"/><circle cx="64" cy="25" r="5" fill="#d62839"/><circle cx="60" cy="17" r="5" fill="#f25c66"/>`],

  nutcracker: ['Nutcracker', '#3a5a40', `
    ${shoulders('#c1121f', 94)}
    <ellipse cx="27" cy="103" rx="11" ry="6" fill="#f6c343"/><ellipse cx="93" cy="103" rx="11" ry="6" fill="#f6c343"/>
    <circle cx="60" cy="104" r="3.500" fill="#f6c343"/><circle cx="60" cy="115" r="3.500" fill="#f6c343"/>
    <circle cx="35" cy="62" r="8" fill="#f1f3f6"/><circle cx="35" cy="75" r="8" fill="#f1f3f6"/>
    <circle cx="85" cy="62" r="8" fill="#f1f3f6"/><circle cx="85" cy="75" r="8" fill="#f1f3f6"/>
    <rect x="37" y="44" width="46" height="48" rx="12" fill="#f6cfae"/>
    <rect x="34" y="6" width="52" height="40" rx="5" fill="#1f2a44"/>
    <rect x="34" y="36" width="52" height="10" fill="#f6c343"/>
    <path d="M60 12l3 6.500 7 .700-5.300 4.700 1.600 6.900L60 27l-6.300 3.800 1.600-6.900L50 19.200l7-.700z" fill="#f6c343"/>
    <path d="M43 55l10 2M77 55l-10 2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    ${eyes(62, 10, 3.200)}
    <circle cx="44" cy="71" r="5" fill="#e63946" opacity=".7"/><circle cx="76" cy="71" r="5" fill="#e63946" opacity=".7"/>
    <path d="M60 72c-5-6-13-5-18 1 6 4 13 3 18-1 5 4 12 5 18 1-5-6-13-7-18-1z" fill="${INK}"/>
    <rect x="49" y="78" width="22" height="9" rx="2.500" fill="#fff" stroke="${INK}" stroke-width="1.600"/>
    <path d="M56.300 78v9M63.700 78v9" stroke="${INK}" stroke-width="1.400"/>`],

  tree: ['Christmas Tree', '#ef476f', `
    <rect x="51" y="102" width="18" height="16" rx="3" fill="#8a5a3b"/>
    <path d="M60 14l24 32H73l21 28H80l24 32H16l24-32H26l21-28H36z" fill="#2a9d4b" stroke="#2a9d4b" stroke-width="6" stroke-linejoin="round"/>
    <path d="M60 14l24 32H73l21 28H80l24 32H60z" fill="#238a40" stroke="#238a40" stroke-width="6" stroke-linejoin="round" opacity=".55"/>
    <path d="M37 46q23 12 46 0M27 74q33 14 66 0" fill="none" stroke="#f6c343" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>
    <circle cx="45" cy="56" r="4" fill="#e63946"/><circle cx="76" cy="57" r="4" fill="#4cc9f0"/>
    <circle cx="33" cy="94" r="4.500" fill="#4cc9f0"/><circle cx="88" cy="95" r="4.500" fill="#e63946"/><circle cx="60" cy="100" r="4.500" fill="#f6c343"/>
    ${eyes(72, 10, 3.400)}${cheeks(80, 16, '#ffd166', 4.500)}
    ${smile(82, 6, '#14532d')}
    <path d="M60 2l3.700 8 8.800.900-6.600 5.900 2 8.600L60 20.900l-7.900 4.500 2-8.600-6.600-5.900 8.800-.900z" fill="#ffd166" stroke="#f6c343" stroke-width="1.500" stroke-linejoin="round"/>`],
};

export const CAST = Object.keys(ART);
export const avatarName = (id) => (ART[id] ? ART[id][0] : '');

// The SVG for one character. Unknown ids fall back to a plain star badge.
export function avatarSvg(id) {
  const a = ART[id];
  if (!a) return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="60" fill="#3d5a80"/><path d="M60 26l9 21 23 2-17 15 5 22-20-12-20 12 5-22-17-15 23-2z" fill="#ffd166"/></svg>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="60" fill="${a[1]}"/>${a[2]}</svg>`;
}
