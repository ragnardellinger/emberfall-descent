// art.js — every visual is drawn in code: SVG creature portraits, the Ember
// Knight, the caldera backdrop, and a stroke-icon set for cards, intents,
// relics, and map nodes. No image files, no network requests.

const ICON_PATHS = {
  sword: 'M5 19 L15 9 M14 4 l6 6 -3 1 -4 -4 z M4 15 l5 5 M3 21 l2 -2',
  slash: 'M4 20 C10 14 14 10 20 4 M8 21 C13 16 16 13 21 8',
  shield: 'M12 3 l7 3 v6 c0 4 -3 7 -7 9 c-4 -2 -7 -5 -7 -9 V6 z',
  flame: 'M12 3 c1 4 -3 5 -3 9 a5 5 0 0 0 10 0 c0 -2 -1 -3 -2 -5 c0 2 -1 3 -2 3 c1 -3 0 -5 -3 -7 z',
  fangs: 'M6 4 c0 6 1 10 3 14 c1 -5 1 -9 0 -14 M18 4 c0 6 -1 10 -3 14 c-1 -5 -1 -9 0 -14 M5 4 h14',
  fang: 'M9 3 c-1 7 0 12 3 18 c3 -6 4 -11 3 -18 z',
  shard: 'M12 3 L17 12 L12 21 L7 12 Z M7 12 h10',
  arc: 'M4 18 A10 10 0 0 1 20 18 M4 18 l-1 -4 M4 18 l4 -1 M20 18 l1 -4 M20 18 l-4 -1',
  dart: 'M4 20 L17 7 M14 4 l6 6 -4 1 -3 -3 z M4 20 l1 -5 M4 20 l5 -1',
  maul: 'M14 4 h7 v7 h-7 z M15 11 L6 20 M4 18 l4 4',
  fist: 'M7 11 V6 a2 2 0 0 1 4 0 V5 a2 2 0 0 1 4 0 v1 a2 2 0 0 1 4 0 v6 c0 5 -3 9 -7 9 c-4 0 -6 -2 -7 -6 l-1 -4 a2 2 0 0 1 3 -1 z',
  burst: 'M12 3 v5 M12 16 v5 M3 12 h5 M16 12 h5 M6 6 l3 3 M15 15 l3 3 M18 6 l-3 3 M9 15 l-3 3',
  charge: 'M4 20 L16 8 M13 4 h7 v7 M6 12 l-3 -1 M10 16 l-1 3',
  crack: 'M13 3 L9 10 h5 L10 21 M9 10 L5 13 M14 10 l4 3',
  lash: 'M4 4 c8 2 12 6 12 12 c0 3 -2 4 -4 4 c-3 0 -4 -3 -2 -5',
  stone: 'M5 18 L7 8 L13 5 L19 9 L18 18 Z M7 8 l6 4 6 -3',
  step: 'M5 19 c4 -1 6 -4 6 -8 M13 19 c4 -1 6 -4 6 -8 M5 5 h6 M13 5 h6',
  wind: 'M3 8 h11 a3 3 0 1 0 -3 -3 M2 13 h15 a3 3 0 1 1 -3 3 M3 18 h8',
  wire: 'M3 18 L9 8 L13 15 L17 7 L21 16 M3 21 h18',
  eye: 'M2 12 C6 5 18 5 22 12 C18 19 6 19 2 12 Z M12 9 a3 3 0 1 0 0 6 a3 3 0 1 0 0 -6',
  cross: 'M9 4 h6 v5 h5 v6 h-5 v5 h-6 v-5 H4 V9 h5 z',
  thorn: 'M12 21 C12 14 12 8 12 3 M12 12 L7 8 M12 9 L17 5 M12 16 L6 14',
  coal: 'M6 17 a4 4 0 0 1 2 -7 a5 5 0 0 1 8 1 a4 4 0 0 1 2 6 z M9 13 h.1 M14 11 h.1',
  heart: 'M12 20 C5 15 3 11 3 8 a5 5 0 0 1 9 -3 a5 5 0 0 1 9 3 c0 3 -2 7 -9 12 z',
  veil: 'M12 3 C7 7 5 12 5 21 c3 -2 4 -2 7 0 c3 -2 4 -2 7 0 c0 -9 -2 -14 -7 -18 z M9 11 h.1 M15 11 h.1',
  dance: 'M12 3 c2 5 -4 7 -2 12 M7 21 c3 -4 7 -4 10 0 M17 5 c1 4 -2 5 -1 8',
  bloom: 'M12 21 v-7 M12 14 c-4 0 -6 -3 -6 -7 c4 0 6 2 6 7 M12 14 c4 0 6 -3 6 -7 c-4 0 -6 2 -6 7 M12 9 a2 2 0 1 0 0 -4 a2 2 0 1 0 0 4',
  tempest: 'M6 4 a7 7 0 1 1 -2 10 M4 20 a8 8 0 0 0 12 -3 M12 8 l-2 5 h4 l-3 5',
  pact: 'M12 21 C8 16 6 12 6 8 a6 6 0 0 1 12 0 c0 4 -2 8 -6 13 z M12 6 v6',
  sprout: 'M12 21 v-8 M12 13 C12 9 9 6 5 6 c0 5 3 7 7 7 M12 11 c0 -4 3 -6 7 -6 c0 4 -3 6 -7 6',
  shatter: 'M12 3 L9 11 L4 9 L9 14 L6 21 L12 16 L18 21 L15 14 L20 9 L15 11 Z',
  spark: 'M13 2 L5 13 h6 L9 22 L19 10 h-6 Z',
  roots: 'M12 3 v7 M12 10 C9 12 7 15 6 21 M12 10 c0 4 0 7 0 11 M12 10 c3 2 5 5 6 11 M8 6 L5 3 M16 6 l3 -3',
  chant: 'M9 18 V6 l10 -2 v11 M9 18 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3 M19 15 a3 3 0 1 1 -3 -3 a3 3 0 0 1 3 3',
  surge: 'M4 14 C8 8 12 6 20 6 M6 20 C10 14 14 12 20 12 M16 3 l4 3 -4 3',
  smoke: 'M7 21 c-2 -4 2 -6 0 -10 M12 21 c-2 -4 2 -6 0 -10 M17 21 c-2 -4 2 -6 0 -10 M5 6 a4 4 0 0 1 7 -2 a4 4 0 0 1 7 2',
  sickle: 'M19 3 C10 4 5 10 5 19 l3 2 c0 -8 4 -13 11 -15 z M5 19 l-2 2',
  meteor: 'M15 9 a5 5 0 1 0 5 5 a5 5 0 0 0 -5 -5 M13 11 L4 4 M16 8 L8 3 M12 14 L5 10',
  dragon: 'M5 20 C5 12 9 6 15 5 L13 2 l6 3 -2 4 c2 3 1 7 -3 8 l-4 3 z M15 9 h.1 M8 20 l2 -5',
  aegis: 'M12 3 l8 3 v7 c0 5 -4 8 -8 10 c-4 -2 -8 -5 -8 -10 V6 z M12 7 v10 M8 10 h8',
  hourglass: 'M6 3 h12 M6 21 h12 M7 3 c0 6 10 6 10 9 c0 3 -10 3 -10 9 M17 3 c0 6 -10 6 -10 9 c0 3 10 3 10 9',
  crown: 'M4 18 L3 8 l6 4 L12 5 l3 7 l6 -4 l-1 10 z M5 21 h14',
  avatar: 'M12 4 a3 3 0 1 0 0 6 a3 3 0 1 0 0 -6 M5 21 c0 -5 3 -8 7 -8 c4 0 7 3 7 8 M8 7 L5 3 M16 7 l3 -4',
  phoenix: 'M12 21 c-5 -3 -7 -8 -5 -13 l-4 1 c2 -4 6 -6 9 -6 c3 0 7 2 9 6 l-4 -1 c2 5 0 10 -5 13 z M12 10 v6',
  gambit: 'M5 5 h14 v14 H5 z M9 9 h.1 M15 9 h.1 M12 12 h.1 M9 15 h.1 M15 15 h.1',
  axe: 'M13 3 c5 1 8 5 8 10 l-8 -3 z M13 10 L5 21 M4 17 l4 4',
  skull: 'M12 3 a8 8 0 0 1 8 8 c0 3 -2 5 -4 6 v3 h-8 v-3 c-2 -1 -4 -3 -4 -6 a8 8 0 0 1 8 -8 z M9 12 h.1 M15 12 h.1 M12 16 v2',
  campfire: 'M12 4 c1 3 -2 4 -2 7 a4 4 0 0 0 8 0 c0 -2 -1 -3 -2 -4 c0 1 -1 2 -2 2 c0 -2 -1 -4 -2 -5 z M4 20 L20 16 M4 16 L20 20',
  coin: 'M12 4 a8 8 0 1 0 0 16 a8 8 0 1 0 0 -16 M12 8 v8 M15 9 c-1 -1 -5 -1 -5 1 c0 3 6 1 6 4 c0 2 -4 2 -6 0',
  question: 'M9 9 a3 3 0 1 1 4 3 c-1 1 -1 2 -1 4 M12 20 h.1',
  chest: 'M4 10 a8 6 0 0 1 16 0 z M4 10 h16 v9 H4 z M12 10 v4 M10 14 h4 v3 h-4 z',
  boot: 'M7 3 v10 l-3 4 v4 h13 v-4 h-6 V3 z',
  drum: 'M5 8 a7 3 0 0 0 14 0 a7 3 0 0 0 -14 0 M5 8 v8 a7 3 0 0 0 14 0 V8 M4 3 l6 5 M20 3 l-6 5',
  idol: 'M12 3 l4 5 -1 12 H9 L8 8 z M10 11 h.1 M14 11 h.1 M10 16 h4',
  chalice: 'M6 3 h12 c0 6 -2 9 -6 9 c-4 0 -6 -3 -6 -9 z M12 12 v6 M7 21 h10',
  anchor: 'M12 4 a2 2 0 1 0 0 4 a2 2 0 1 0 0 -4 M12 8 v12 M5 14 a7 7 0 0 0 14 0 M5 14 l-2 -3 M5 14 l3 -1 M19 14 l2 -3 M19 14 l-3 -1',
  vial: 'M10 3 h4 M11 3 v5 L6 19 a2 2 0 0 0 2 3 h8 a2 2 0 0 0 2 -3 L13 8 V3 M8 15 h8',
  feather: 'M19 4 C11 5 6 11 5 19 l-1 2 M19 4 c1 8 -4 14 -12 15 M8 16 C11 12 14 9 17 7',
  crystal: 'M12 3 L18 9 L12 21 L6 9 Z M6 9 h12 M12 3 v18',
  bark: 'M7 21 L8 5 a4 4 0 0 1 8 0 l1 16 M10 9 c2 2 2 5 0 8 M14 8 c-1 3 0 6 2 8',
  lantern: 'M9 3 h6 M10 3 v3 h4 V3 M8 6 h8 l1 12 H7 z M12 10 c1 2 -1 3 0 5 c1 -2 -1 -3 0 -5 M7 21 h10',
  mirror: 'M12 4 a7 7 0 1 0 0 14 a7 7 0 1 0 0 -14 M12 18 v3 M9 21 h6 M9 9 l4 4',
  flask: 'M10 3 h4 M11 3 v6 L5 20 a1 1 0 0 0 1 1 h12 a1 1 0 0 0 1 -1 L13 9 V3 M8 15 h8',
  drop: 'M12 3 C9 8 6 11 6 15 a6 6 0 0 0 12 0 c0 -4 -3 -7 -6 -12 z',
  star: 'M12 3 l2.5 6 L21 10 l-5 4 1.5 7 L12 17 l-5.5 4 L8 14 L3 10 l6.5 -1 z',
  buff: 'M12 20 V6 M6 11 l6 -6 6 6',
  debuff: 'M12 4 v14 M6 13 l6 6 6 -6',
  bolt: 'M13 2 L5 13 h6 L9 22 L19 10 h-6 Z',
  cards: 'M8 5 h11 v15 H8 z M5 8 V5 a2 2 0 0 1 2 -2 h9 M11 10 l3 3 -3 3 -3 -3 z',
  map: 'M4 5 l5 -2 6 2 5 -2 v15 l-5 2 -6 -2 -5 2 z M9 3 v15 M15 5 v15',
  heartFill: 'M12 20 C5 15 3 11 3 8 a5 5 0 0 1 9 -3 a5 5 0 0 1 9 3 c0 3 -2 7 -9 12 z',
};

export function icon(name, color = 'currentColor', size = '1em', width = 1.8) {
  const path = ICON_PATHS[name] || ICON_PATHS.star;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" ` +
    `stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `<path d="${path}"/></svg>`;
}

// Layered caldera backdrop: ash sky, glowing crater, ridges, lava river.
export function backdrop(variant = 'battle') {
  const glow = variant === 'boss' ? '#ff5a2a' : variant === 'rest' ? '#ffb02e' : '#ff7a3c';
  return `<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#131a2e"/><stop offset=".55" stop-color="#2b1d33"/>
      <stop offset="1" stop-color="#4a2330"/>
    </linearGradient>
    <radialGradient id="crater" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${glow}" stop-opacity=".85"/>
      <stop offset=".55" stop-color="${glow}" stop-opacity=".28"/>
      <stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lava" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ff8a2a"/><stop offset=".5" stop-color="#ffd94d"/>
      <stop offset="1" stop-color="#ff5a2a"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#sky)"/>
  <circle cx="640" cy="330" r="330" fill="url(#crater)"/>
  <circle cx="1060" cy="110" r="46" fill="#f4e3c2" opacity=".9"/>
  <circle cx="1042" cy="98" r="40" fill="#2b1d33" opacity=".55"/>
  <path d="M0 430 L180 300 L340 400 L520 270 L700 390 L880 290 L1060 400 L1280 310 L1280 720 L0 720 Z" fill="#241a30"/>
  <path d="M0 520 L220 420 L430 510 L640 410 L860 520 L1080 430 L1280 510 L1280 720 L0 720 Z" fill="#1a1224"/>
  <path d="M470 720 C560 620 600 580 640 520 C680 580 730 630 820 720 Z" fill="url(#lava)" opacity=".8"/>
  <path d="M0 640 L1280 600 L1280 720 L0 720 Z" fill="#120c1a"/>
  <ellipse cx="300" cy="648" rx="240" ry="34" fill="#000" opacity=".35"/>
  <ellipse cx="950" cy="640" rx="330" ry="40" fill="#000" opacity=".35"/>
  </svg>`;
}

function grad(id, hue, light = 62, dark = 26) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="hsl(${hue} 72% ${light}%)"/>
    <stop offset="1" stop-color="hsl(${hue} 78% ${dark}%)"/></linearGradient>`;
}
const eyes = (x1, x2, y, r = 5, color = '#ffd94d') =>
  `<circle cx="${x1}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${x2}" cy="${y}" r="${r}" fill="${color}"/>
   <circle cx="${x1}" cy="${y}" r="${r + 4}" fill="${color}" opacity=".25"/><circle cx="${x2}" cy="${y}" r="${r + 4}" fill="${color}" opacity=".25"/>`;

// One original creature portrait per art kind, viewBox 0 0 200 200.
export function creatureArt(kind, hue) {
  const g = `cg-${kind}-${hue}`;
  const body = `fill="url(#${g})"`;
  const dark = `fill="hsl(${hue} 60% 18%)"`;
  const light = `fill="hsl(${hue} 85% 78%)"`;
  const shapes = {
    imp: `<path d="M55 70 L30 30 L72 52 Z" ${dark}/><path d="M145 70 L170 30 L128 52 Z" ${dark}/>
      <ellipse cx="100" cy="118" rx="52" ry="58" ${body}/><circle cx="100" cy="66" r="38" ${body}/>
      <path d="M60 150 q-26 18 -14 34 l18 -8 Z" ${dark}/><path d="M140 150 q26 18 14 34 l-18 -8 Z" ${dark}/>
      ${eyes(86, 114, 64, 6)}<path d="M84 88 q16 12 32 0 l-6 12 h-6 l-4 -8 l-4 8 h-6 Z" fill="#fff4e0"/>`,
    hound: `<ellipse cx="98" cy="128" rx="66" ry="42" ${body}/><circle cx="152" cy="92" r="34" ${body}/>
      <path d="M172 96 l26 10 l-24 12 Z" ${dark}/><path d="M132 66 L122 34 L148 54 Z" ${dark}/>
      <path d="M40 112 q-30 -8 -34 -38 l16 4 q6 20 24 24 Z" ${dark}/>
      <rect x="56" y="158" width="14" height="34" rx="6" ${dark}/><rect x="122" y="158" width="14" height="34" rx="6" ${dark}/>
      <path d="M60 96 l14 -18 l10 16 l14 -20 l8 18" fill="none" stroke="hsl(${hue} 95% 60%)" stroke-width="7" stroke-linecap="round"/>
      ${eyes(146, 164, 88, 4.5)}<path d="M176 112 l4 10 l6 -8" fill="#fff4e0"/>`,
    slime: `<path d="M34 176 C30 110 58 62 100 62 C142 62 170 110 166 176 Z" ${body}/>
      <ellipse cx="74" cy="104" rx="16" ry="24" fill="#fff" opacity=".28"/>
      <circle cx="128" cy="88" r="9" fill="hsl(${hue} 95% 70%)" opacity=".8"/><circle cx="58" cy="140" r="7" fill="hsl(${hue} 95% 70%)" opacity=".7"/>
      ${eyes(82, 118, 122, 7, '#2b1206')}<path d="M84 150 q16 10 32 0" fill="none" stroke="#2b1206" stroke-width="5" stroke-linecap="round"/>`,
    wraith: `<path d="M100 26 C64 26 48 62 50 104 L42 182 L66 162 L82 184 L98 164 L114 184 L130 162 L154 182 L146 104 C148 62 132 26 100 26 Z" ${body} opacity=".94"/>
      <ellipse cx="100" cy="76" rx="30" ry="36" fill="hsl(${hue} 50% 12%)"/>
      ${eyes(88, 112, 72, 5, '#b78bff')}<ellipse cx="100" cy="102" rx="8" ry="13" fill="#0d0817"/>
      <path d="M52 118 q-24 8 -28 30 l20 -4 Z" ${dark}/><path d="M148 118 q24 8 28 30 l-20 -4 Z" ${dark}/>`,
    beetle: `<ellipse cx="100" cy="122" rx="68" ry="56" ${body}/>
      <path d="M100 68 v104 M52 92 q48 22 96 0 M46 132 q54 24 108 0" fill="none" stroke="hsl(${hue} 55% 16%)" stroke-width="6"/>
      <path d="M100 62 q-6 -30 14 -44 M100 62 q6 -30 -14 -44" fill="none" stroke="hsl(${hue} 60% 20%)" stroke-width="7" stroke-linecap="round"/>
      <path d="M38 150 l-24 20 M162 150 l24 20 M34 116 H8 M166 116 h26" stroke="hsl(${hue} 60% 18%)" stroke-width="9" stroke-linecap="round"/>
      ${eyes(80, 120, 96, 6, '#7ef0d4')}`,
    cultist: `<path d="M100 30 C70 30 58 58 60 92 L48 186 L152 186 L140 92 C142 58 130 30 100 30 Z" ${body}/>
      <ellipse cx="100" cy="76" rx="27" ry="32" fill="hsl(${hue} 45% 14%)"/>
      ${eyes(89, 111, 72, 4.5, '#ff8a5c')}<path d="M100 96 l-8 22 h16 Z" fill="hsl(${hue} 90% 60%)"/>
      <path d="M140 110 L172 66" stroke="#8a6a4a" stroke-width="8" stroke-linecap="round"/>
      <circle cx="176" cy="58" r="13" fill="hsl(28 100% 60%)"/><circle cx="176" cy="58" r="22" fill="hsl(28 100% 55%)" opacity=".3"/>
      <path d="M62 140 q38 16 76 0" fill="none" stroke="hsl(${hue} 80% 65%)" stroke-width="5"/>`,
    serpent: `<path d="M36 178 C70 150 130 196 152 158 C170 126 128 108 104 124 C82 138 92 104 116 88" fill="none" stroke="url(#${g})" stroke-width="34" stroke-linecap="round"/>
      <ellipse cx="128" cy="78" rx="30" ry="24" ${body} transform="rotate(-18 128 78)"/>
      <path d="M150 84 l24 4 l-22 10 Z" ${dark}/><path d="M172 92 l16 -4 M172 92 l14 6" stroke="#ff5d7a" stroke-width="4" stroke-linecap="round"/>
      ${eyes(122, 142, 70, 5, '#d8ff6a')}
      <path d="M58 162 q10 8 22 4 M104 176 q12 4 22 -4" fill="none" stroke="hsl(${hue} 70% 72%)" stroke-width="5" stroke-linecap="round"/>`,
    sentry: `<path d="M62 186 L70 84 L100 52 L130 84 L138 186 Z" ${body}/>
      <path d="M70 84 L40 118 L58 186 L74 186 L66 120 Z" ${dark}/><path d="M130 84 L160 118 L142 186 L126 186 L134 120 Z" ${dark}/>
      <circle cx="100" cy="106" r="17" fill="hsl(28 100% 58%)"/><circle cx="100" cy="106" r="27" fill="hsl(28 100% 55%)" opacity=".3"/>
      ${eyes(88, 112, 70, 4, '#7ef0d4')}
      <path d="M82 148 h36 M86 166 h28" stroke="hsl(${hue} 70% 70%)" stroke-width="5" stroke-linecap="round"/>`,
    archer: `<path d="M100 34 C76 34 66 58 68 86 L58 186 L142 186 L132 86 C134 58 124 34 100 34 Z" ${body}/>
      <ellipse cx="100" cy="72" rx="24" ry="28" fill="hsl(${hue} 50% 20%)"/>
      ${eyes(90, 110, 70, 4)}
      <path d="M148 40 C176 78 176 128 148 168" fill="none" stroke="#a97c50" stroke-width="8" stroke-linecap="round"/>
      <path d="M148 40 L148 168 M148 104 H104" stroke="#e8eef4" stroke-width="3"/>
      <path d="M104 104 l14 -6 v12 Z" fill="#ffd94d"/>`,
    brute: `<ellipse cx="100" cy="128" rx="62" ry="60" ${body}/><circle cx="100" cy="62" r="34" ${body}/>
      <path d="M44 104 q-34 6 -36 44 l28 6 q2 -28 18 -38 Z" ${dark}/><path d="M156 104 q34 6 36 44 l-28 6 q-2 -28 -18 -38 Z" ${dark}/>
      <rect x="78" y="104" width="44" height="52" rx="10" fill="hsl(${hue} 55% 16%)"/>
      <path d="M88 142 c2 -12 8 -14 12 -22 c4 8 10 10 12 22 c-6 6 -18 6 -24 0 Z" fill="hsl(32 100% 58%)"/>
      ${eyes(87, 113, 58, 5.5)}<path d="M84 82 q16 8 32 0 l-5 10 h-7 l-4 -6 l-4 6 h-7 Z" fill="#fff4e0"/>`,
    colossus: `<path d="M52 190 L60 92 L100 58 L140 92 L148 190 Z" ${body}/>
      <path d="M60 96 L18 130 L34 190 L58 190 L52 132 Z" ${dark}/><path d="M140 96 L182 130 L166 190 L142 190 L148 132 Z" ${dark}/>
      <circle cx="100" cy="42" r="28" ${body}/><path d="M76 30 L62 6 L88 20 Z" ${dark}/><path d="M124 30 L138 6 L112 20 Z" ${dark}/>
      <rect x="76" y="104" width="48" height="56" rx="8" fill="hsl(${hue} 60% 14%)"/>
      <path d="M86 148 c3 -16 10 -18 14 -30 c4 12 11 14 14 30 c-8 8 -20 8 -28 0 Z" fill="hsl(30 100% 56%)"/>
      ${eyes(89, 111, 42, 5)}<path d="M70 78 h60" stroke="hsl(${hue} 85% 66%)" stroke-width="6" stroke-linecap="round"/>`,
    matriarch: `<path d="M100 24 C66 24 52 58 56 100 L40 188 L70 168 L86 190 L100 170 L114 190 L130 168 L160 188 L144 100 C148 58 134 24 100 24 Z" ${body}/>
      <path d="M58 84 q-38 -26 -34 -64 l30 22 q14 12 16 34 Z" ${dark}/><path d="M142 84 q38 -26 34 -64 l-30 22 q-14 12 -16 34 Z" ${dark}/>
      <ellipse cx="100" cy="72" rx="28" ry="34" fill="hsl(${hue} 45% 13%)"/>
      ${eyes(88, 112, 68, 5.5, '#ff7ad9')}<path d="M88 96 q12 8 24 0" fill="none" stroke="#ff7ad9" stroke-width="4" stroke-linecap="round"/>
      <path d="M78 128 q22 12 44 0" fill="none" stroke="hsl(${hue} 85% 72%)" stroke-width="5"/>`,
    hydra: `<path d="M34 190 C50 150 150 150 166 190 Z" ${body}/>
      <path d="M64 168 C52 120 58 84 44 56" fill="none" stroke="url(#${g})" stroke-width="26" stroke-linecap="round"/>
      <path d="M100 164 C100 116 100 78 100 44" fill="none" stroke="url(#${g})" stroke-width="28" stroke-linecap="round"/>
      <path d="M136 168 C148 120 142 84 156 56" fill="none" stroke="url(#${g})" stroke-width="26" stroke-linecap="round"/>
      <ellipse cx="42" cy="48" rx="24" ry="18" ${body}/><ellipse cx="100" cy="36" rx="26" ry="20" ${body}/><ellipse cx="158" cy="48" rx="24" ry="18" ${body}/>
      ${eyes(34, 52, 44, 4, '#7ef0d4')}${eyes(90, 110, 32, 4.5, '#7ef0d4')}${eyes(148, 166, 44, 4, '#7ef0d4')}`,
    dragon: `<path d="M58 108 q-52 -44 -40 -96 l34 30 q22 16 26 44 Z" ${dark}/>
      <path d="M142 108 q52 -44 40 -96 l-34 30 q-22 16 -26 44 Z" ${dark}/>
      <ellipse cx="100" cy="138" rx="54" ry="54" ${body}/>
      <path d="M100 96 C84 70 88 44 108 30 L142 44 L126 66 C132 88 120 104 100 96 Z" ${body}/>
      <path d="M112 34 L104 8 L126 26 Z" ${dark}/><path d="M132 42 L136 14 L148 38 Z" ${dark}/>
      <path d="M126 66 l26 8 l-24 12 Z" ${dark}/>
      <ellipse cx="100" cy="150" rx="30" ry="36" fill="hsl(${hue} 80% 72%)" opacity=".85"/>
      <path d="M78 132 h44 M76 150 h48 M80 168 h40" stroke="hsl(${hue} 60% 34%)" stroke-width="5" stroke-linecap="round"/>
      ${eyes(112, 130, 52, 5)}
      <path d="M48 168 q-24 16 -10 28 l22 -10 Z" ${dark}/><path d="M152 168 q24 16 10 28 l-22 -10 Z" ${dark}/>`,
  };
  const inner = shapes[kind] || shapes.imp;
  return `<svg class="creature" viewBox="0 0 200 200" aria-hidden="true"><defs>${grad(g, hue)}</defs>${inner}</svg>`;
}

// The player: the Ember Knight, sword and shield raised.
export function playerArt() {
  return `<svg class="creature player-art" viewBox="0 0 200 200" aria-hidden="true">
  <defs><linearGradient id="armor" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#5b7fa6"/><stop offset="1" stop-color="#2c3e57"/></linearGradient>
  <linearGradient id="cape" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#b33a2b"/><stop offset="1" stop-color="#6e1f16"/></linearGradient></defs>
  <path d="M64 74 C40 110 36 152 44 192 L84 192 C74 150 76 108 84 84 Z" fill="url(#cape)"/>
  <rect x="76" y="146" width="17" height="44" rx="7" fill="#22334a"/>
  <rect x="106" y="146" width="17" height="44" rx="7" fill="#22334a"/>
  <path d="M70 82 L130 82 L124 152 L76 152 Z" fill="url(#armor)"/>
  <path d="M100 92 l10 16 l-10 22 l-10 -22 Z" fill="#ffb02e"/>
  <circle cx="100" cy="112" r="5" fill="#ff7a3c"/>
  <path d="M70 88 L44 118 L58 132 L78 108 Z" fill="url(#armor)"/>
  <path d="M30 104 L66 92 L70 140 C58 158 44 166 34 168 C28 146 28 124 30 104 Z" fill="#8a5a33"/>
  <path d="M36 110 L60 102 L63 136 C54 150 45 156 39 157 C34 141 34 125 36 110 Z" fill="#c98a4b"/>
  <path d="M47 116 l6 12 l-6 12 l-6 -12 Z" fill="#ffb02e"/>
  <path d="M130 88 L158 62 L170 74 L140 106 Z" fill="url(#armor)"/>
  <path d="M162 66 L196 14 L204 20 L176 76 Z" fill="#dfe9f2"/>
  <path d="M156 60 L176 80" stroke="#8a5a33" stroke-width="8" stroke-linecap="round"/>
  <circle cx="100" cy="56" r="27" fill="url(#armor)"/>
  <path d="M74 52 a27 27 0 0 1 52 0 l0 6 h-52 Z" fill="#6d90b8"/>
  <rect x="82" y="56" width="36" height="7" rx="3.5" fill="#141c28"/>
  <circle cx="92" cy="59.5" r="2.6" fill="#ffd94d"/><circle cx="108" cy="59.5" r="2.6" fill="#ffd94d"/>
  <path d="M100 30 C92 12 104 4 118 2 C112 14 112 22 116 32 C110 26 104 26 100 30 Z" fill="#ff7a3c"/>
  </svg>`;
}
