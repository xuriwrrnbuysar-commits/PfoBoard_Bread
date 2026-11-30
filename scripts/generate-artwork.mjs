import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'public/images')
mkdirSync(OUT, { recursive: true })

const C = {
  cream: '#F2E8D5',
  paper: '#FAF5EC',
  white: '#FFFBFF',
  espresso: '#2B1B12',
  coffee: '#8B5E3C',
  terra: '#A85C38',
  accent: '#D4A76A',
  olive: '#3E5145',
  sage: '#8C9A82',
  clay: '#C98B6B',
  ink: '#4A443C',
  outline: '#CFC5BA',
  peach: '#FFEDE3',
}

const font = `'Kanit','Leelawadee UI','Noto Sans Thai',Arial,Helvetica,sans-serif`

function grain(w, h, opacity = 0.08) {
  return `
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <rect width="${w}" height="${h}" filter="url(#grain)" opacity="${opacity}" style="mix-blend-mode:multiply"/>`
}

function svg(w, h, body, extraDefs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" role="img">
  <defs>${extraDefs}</defs>
  ${body}
  ${grain(w, h)}
</svg>
`
}

function text(x, y, value, opts = {}) {
  const {
    fill = C.cream,
    size = 16,
    spacing = 4,
    weight = 500,
    anchor = 'start',
    opacity = 1,
    family = font,
  } = opts
  return `<text x="${x}" y="${y}" fill="${fill}" font-family="${family}" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" text-anchor="${anchor}" opacity="${opacity}">${value}</text>`
}

function lines(x, y, widths, { gap = 18, height = 8, fill = C.ink, opacity = 0.18, rx = 4 } = {}) {
  return widths
    .map(
      (width, index) =>
        `<rect x="${x}" y="${y + index * gap}" width="${width}" height="${height}" rx="${rx}" fill="${fill}" opacity="${opacity}"/>`,
    )
    .join('\n')
}

/* ---------------------------------------------------------------- */
/* Portfolio pieces                                                  */
/* ---------------------------------------------------------------- */

const coffee = svg(
  800,
  600,
  `
  <rect width="800" height="600" fill="${C.espresso}"/>
  <circle cx="660" cy="80" r="260" fill="${C.coffee}" opacity="0.35"/>
  <circle cx="120" cy="560" r="180" fill="${C.terra}" opacity="0.28"/>
  <g transform="rotate(-5 400 300)">
    <rect x="140" y="70" width="520" height="460" rx="10" fill="${C.cream}"/>
    <rect x="164" y="94" width="472" height="412" rx="4" fill="none" stroke="${C.outline}" stroke-width="1"/>
    <circle cx="400" cy="256" r="128" fill="none" stroke="${C.coffee}" stroke-width="1.5"/>
    <circle cx="400" cy="256" r="108" fill="${C.peach}"/>
    <path d="M346 238 h84 v58 a42 42 0 0 1 -84 0z" fill="${C.coffee}"/>
    <path d="M430 250 h18 a20 20 0 0 1 0 40 h-18" fill="none" stroke="${C.coffee}" stroke-width="8"/>
    <path d="M366 218 q9 -15 0 -28 M391 218 q9 -15 0 -28 M416 218 q9 -15 0 -28" stroke="${C.terra}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M338 338 h124" stroke="${C.coffee}" stroke-width="2" opacity="0.4"/>
    ${text(400, 408, 'ROAST', { anchor: 'middle', size: 38, spacing: 14, fill: C.espresso, weight: 600 })}
    ${text(400, 434, 'SLOW · BANGKOK', { anchor: 'middle', size: 11, spacing: 5, fill: C.coffee, weight: 600 })}
    ${text(400, 476, 'EST. 2026', { anchor: 'middle', size: 10, spacing: 3, fill: C.ink, opacity: 0.5 })}
  </g>
  <rect x="34" y="34" width="732" height="532" fill="none" stroke="${C.cream}" stroke-width="1" opacity="0.18"/>
`,
)

const illustration = svg(
  800,
  600,
  `
  <rect width="800" height="600" fill="#EFE3CE"/>
  <rect x="38" y="38" width="724" height="524" fill="none" stroke="${C.coffee}" stroke-width="1.5" opacity="0.35"/>
  <circle cx="580" cy="170" r="92" fill="#D98E5F"/>
  <circle cx="580" cy="170" r="118" fill="none" stroke="#D98E5F" stroke-width="1" opacity="0.4"/>
  <path d="M0 452 Q190 330 380 436 T800 408 V600 H0Z" fill="${C.sage}"/>
  <path d="M0 508 Q240 398 470 506 T800 482 V600 H0Z" fill="${C.olive}"/>
  <path d="M0 560 Q220 500 440 552 T800 540 V600 H0Z" fill="#2E3D33"/>
  <g stroke="${C.olive}" stroke-width="3" fill="none" stroke-linecap="round">
    <path d="M150 470 q-8 -90 18 -142"/>
    <path d="M168 372 q-36 -18 -46 -52 q40 4 46 52z" fill="${C.sage}"/>
    <path d="M166 402 q38 -12 54 -46 q-44 -2 -54 46z" fill="${C.sage}"/>
    <path d="M650 500 q6 -76 -14 -120"/>
    <path d="M636 420 q-30 -16 -38 -44 q34 2 38 44z" fill="${C.sage}"/>
  </g>
  <g fill="${C.cream}">
    <rect x="330" y="388" width="96" height="70" rx="3"/>
    <path d="M320 392 L378 352 L436 392 Z" fill="${C.terra}"/>
    <rect x="358" y="418" width="22" height="40" fill="${C.olive}"/>
    <rect x="392" y="410" width="18" height="18" fill="${C.accent}"/>
  </g>
  <path d="M58 540 q60 -16 118 0" stroke="${C.cream}" stroke-width="2" fill="none" opacity="0.6"/>
  ${text(70, 118, 'SLOW', { size: 34, spacing: 12, fill: C.olive, weight: 600 })}
  ${text(70, 152, 'LIVING', { size: 34, spacing: 12, fill: C.olive, weight: 600 })}
  ${text(70, 180, 'EDITORIAL ILLUSTRATION · 2026', { size: 10, spacing: 3, fill: C.coffee })}
`,
)

const app = svg(
  800,
  600,
  `
  <rect width="800" height="600" fill="#E8DCCB"/>
  <circle cx="640" cy="120" r="230" fill="${C.accent}" opacity="0.35"/>
  <circle cx="120" cy="520" r="200" fill="${C.coffee}" opacity="0.18"/>
  <g transform="rotate(-8 300 300)">
    <rect x="120" y="100" width="228" height="424" rx="34" fill="${C.espresso}"/>
    <rect x="131" y="111" width="206" height="402" rx="26" fill="${C.paper}"/>
    <rect x="150" y="136" width="168" height="120" rx="12" fill="${C.sage}"/>
    <circle cx="176" cy="168" r="14" fill="${C.cream}" opacity="0.85"/>
    <path d="M150 232 q44 -34 84 -4 t84 -8 v36 h-168z" fill="${C.olive}" opacity="0.55"/>
    ${lines(150, 278, [100, 140, 116], { gap: 16, height: 7, opacity: 0.2 })}
    <rect x="150" y="336" width="168" height="66" rx="10" fill="${C.peach}"/>
    <circle cx="174" cy="368" r="14" fill="${C.terra}"/>
    ${lines(198, 358, [84, 52], { gap: 14, height: 6, opacity: 0.35 })}
    <rect x="150" y="420" width="168" height="34" rx="17" fill="${C.coffee}"/>
    ${text(234, 442, 'EXPLORE', { anchor: 'middle', size: 11, spacing: 3, fill: C.cream, weight: 600 })}
  </g>
  <g transform="rotate(7 560 330)">
    <rect x="452" y="150" width="222" height="400" rx="32" fill="${C.espresso}" opacity="0.92"/>
    <rect x="463" y="161" width="200" height="378" rx="24" fill="${C.cream}"/>
    <rect x="483" y="186" width="160" height="96" rx="10" fill="${C.terra}"/>
    <path d="M483 250 q40 -26 80 -2 t80 -10 v44 h-160z" fill="${C.coffee}"/>
    ${text(503, 212, 'NATURE', { size: 16, spacing: 2, fill: C.cream, weight: 600 })}
    ${text(503, 230, 'STAY', { size: 16, spacing: 2, fill: C.cream, weight: 600 })}
    ${lines(483, 302, [130, 96], { gap: 16, height: 7, opacity: 0.2 })}
    <rect x="483" y="346" width="76" height="58" rx="8" fill="${C.sage}" opacity="0.7"/>
    <rect x="567" y="346" width="76" height="58" rx="8" fill="${C.accent}" opacity="0.8"/>
    <rect x="483" y="426" width="160" height="36" rx="18" fill="${C.olive}"/>
    ${text(563, 449, 'BOOK NOW', { anchor: 'middle', size: 11, spacing: 3, fill: C.cream, weight: 600 })}
  </g>
  ${text(54, 552, 'STAY / MOBILE CONCEPT', { size: 11, spacing: 4, fill: C.ink, opacity: 0.6, weight: 600 })}
`,
)

const tea = svg(
  800,
  600,
  `
  <rect width="800" height="600" fill="#E7EADF"/>
  <circle cx="580" cy="170" r="210" fill="${C.cream}"/>
  <circle cx="580" cy="170" r="210" fill="none" stroke="${C.olive}" stroke-width="1" opacity="0.25"/>
  <g transform="translate(188 128)">
    <path d="M0 0 L150 0 L150 300 L0 300 Z" fill="${C.olive}"/>
    <path d="M150 0 L206 -28 L206 272 L150 300 Z" fill="#2E3D33"/>
    <rect x="24" y="46" width="102" height="118" fill="${C.cream}"/>
    <path d="M75 72 q-28 22 -12 52 q30 4 38 -26 q-8 -22 -26 -26z" fill="${C.olive}"/>
    <path d="M75 124 v-34" stroke="${C.olive}" stroke-width="2"/>
    ${text(75, 200, 'ORGANIC', { anchor: 'middle', size: 10, spacing: 2, fill: C.cream, weight: 600 })}
    ${text(75, 216, 'TEA', { anchor: 'middle', size: 15, spacing: 4, fill: C.cream, weight: 600 })}
    ${text(75, 260, 'CHIANG RAI', { anchor: 'middle', size: 8, spacing: 2, fill: C.cream, opacity: 0.8 })}
  </g>
  <g transform="translate(420 210)">
    <path d="M0 0 L132 0 L132 220 L0 220 Z" fill="${C.cream}"/>
    <path d="M132 0 L178 -24 L178 196 L132 220 Z" fill="#D8CEBB"/>
    <rect x="0" y="92" width="132" height="42" fill="${C.accent}"/>
    ${text(66, 120, 'SINGLE ORIGIN', { anchor: 'middle', size: 8, spacing: 2, fill: C.espresso, weight: 600 })}
    <circle cx="66" cy="52" r="22" fill="none" stroke="${C.olive}" stroke-width="1.5"/>
    <path d="M66 34 q18 18 0 36 q-18 -18 0 -36z" fill="${C.olive}" opacity="0.7"/>
    ${text(66, 186, 'PFOBOARD · 2026', { anchor: 'middle', size: 8, spacing: 2, fill: C.ink, opacity: 0.6 })}
  </g>
  <g stroke="${C.olive}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.65">
    <path d="M138 470 q-24 -54 6 -102"/>
    <path d="M144 388 q-32 -6 -44 -30 q30 -4 44 30z" fill="${C.sage}"/>
    <path d="M142 418 q28 -12 34 -40 q-30 2 -34 40z" fill="${C.sage}"/>
    <path d="M650 480 q18 -66 -10 -112"/>
    <path d="M640 388 q30 -4 44 -28 q-30 -6 -44 28z" fill="${C.sage}"/>
  </g>
  ${text(54, 552, 'PACKAGING SYSTEM / ORGANIC TEA', { size: 11, spacing: 4, fill: C.olive, opacity: 0.65, weight: 600 })}
  <rect x="34" y="34" width="732" height="532" fill="none" stroke="${C.olive}" stroke-width="1" opacity="0.15"/>
`,
)

const ceramics = svg(
  800,
  600,
  `
  <defs>
    <linearGradient id="clay" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#DCC9B4"/>
      <stop offset="1" stop-color="#C3A98F"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="40%" r="60%">
      <stop offset="0" stop-color="#FFF6E8" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#FFF6E8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#clay)"/>
  <rect width="800" height="600" fill="url(#glow)"/>
  <path d="M250 520 V250 a150 150 0 0 1 300 0 V520 Z" fill="${C.cream}" opacity="0.55"/>
  <ellipse cx="400" cy="520" rx="280" ry="34" fill="${C.coffee}" opacity="0.18"/>
  <g>
    <ellipse cx="330" cy="500" rx="90" ry="18" fill="${C.ink}" opacity="0.18"/>
    <path d="M300 500 q-16 -118 14 -170 q10 -18 26 -18 q18 0 26 20 q28 54 10 168z" fill="${C.cream}"/>
    <path d="M312 352 q28 -18 56 0" stroke="${C.sage}" stroke-width="10" fill="none"/>
    <path d="M304 420 q34 16 68 0" stroke="${C.coffee}" stroke-width="2" fill="none" opacity="0.35"/>
  </g>
  <g>
    <ellipse cx="488" cy="512" rx="100" ry="20" fill="${C.ink}" opacity="0.18"/>
    <path d="M430 512 q-8 -84 16 -112 q42 -22 84 0 q24 28 16 112z" fill="${C.olive}"/>
    <ellipse cx="488" cy="400" rx="42" ry="13" fill="#2E3D33"/>
    <path d="M446 470 q42 22 84 0" stroke="${C.cream}" stroke-width="2" opacity="0.4" fill="none"/>
  </g>
  <g>
    <ellipse cx="584" cy="516" rx="54" ry="12" fill="${C.ink}" opacity="0.16"/>
    <path d="M556 516 q-10 -46 6 -62 q22 -12 44 0 q16 16 6 62z" fill="${C.terra}"/>
    <ellipse cx="584" cy="454" rx="28" ry="9" fill="#8E4829"/>
  </g>
  <g fill="${C.ink}" opacity="0.16">
    <circle cx="260" cy="300" r="2"/><circle cx="290" cy="340" r="1.5"/><circle cx="540" cy="310" r="2"/>
    <circle cx="570" cy="360" r="1.5"/><circle cx="360" cy="250" r="1.5"/>
  </g>
  ${text(54, 552, 'HANDMADE CERAMICS · STUDIO LIGHT', { size: 11, spacing: 4, fill: C.ink, opacity: 0.6, weight: 600 })}
`,
)

const typography = svg(
  800,
  600,
  `
  <rect width="800" height="600" fill="${C.terra}"/>
  <circle cx="690" cy="90" r="180" fill="${C.accent}" opacity="0.35"/>
  <path d="M0 470 Q240 400 480 470 T800 450 V600 H0Z" fill="#8E4829" opacity="0.55"/>
  <g opacity="0.2" stroke="${C.cream}" stroke-width="1">
    <path d="M60 60 H140 M60 60 V140"/>
    <path d="M740 60 H660 M740 60 V140"/>
    <path d="M60 540 H140 M60 540 V460"/>
    <path d="M740 540 H660 M740 540 V460"/>
  </g>
  ${text(400, 340, 'สวัสดี', { anchor: 'middle', size: 190, spacing: 4, fill: C.cream, weight: 600 })}
  ${text(400, 388, 'สวัสดี', { anchor: 'middle', size: 190, spacing: 4, fill: 'none', weight: 600, opacity: 0.35 })}
  <rect x="270" y="418" width="260" height="6" rx="3" fill="${C.accent}"/>
  ${text(400, 470, 'THAI TYPE / CONTEMPORARY POSTER', { anchor: 'middle', size: 11, spacing: 5, fill: C.cream, weight: 600, opacity: 0.85 })}
  ${text(400, 500, 'PFOBOARD TYPE SERIES 01', { anchor: 'middle', size: 9, spacing: 3, fill: C.cream, opacity: 0.55 })}
`,
)

const bakery = svg(
  800,
  600,
  `
  <rect width="800" height="600" fill="#F0DFC8"/>
  <circle cx="610" cy="150" r="190" fill="${C.peach}" opacity="0.8"/>
  <circle cx="610" cy="150" r="190" fill="none" stroke="${C.coffee}" stroke-width="1" opacity="0.2"/>
  <ellipse cx="390" cy="440" rx="250" ry="48" fill="${C.coffee}" opacity="0.14"/>
  <circle cx="390" cy="400" r="152" fill="${C.paper}"/>
  <circle cx="390" cy="400" r="128" fill="none" stroke="${C.outline}" stroke-width="1"/>
  <g fill="${C.clay}">
    <path d="M278 402 q22 -96 112 -96 q90 0 112 96 q-58 -34 -112 -34 q-54 0 -112 34z"/>
    <path d="M310 360 q40 -52 80 -52 q40 0 80 52 q-40 -18 -80 -18 q-40 0 -80 18z" fill="#B87333"/>
  </g>
  <g stroke="#8E4829" stroke-width="2" fill="none" opacity="0.55">
    <path d="M330 376 q30 10 60 4"/>
    <path d="M390 340 q30 8 50 34"/>
    <path d="M450 380 q-28 14 -60 6"/>
  </g>
  <g stroke="${C.cream}" stroke-width="2" fill="none" opacity="0.6">
    <path d="M340 410 q50 18 100 0"/>
  </g>
  ${text(400, 508, 'BAKERY / AREE', { anchor: 'middle', size: 12, spacing: 6, fill: C.coffee, weight: 600 })}
  ${text(70, 92, 'HOME', { size: 30, spacing: 10, fill: C.coffee, weight: 600 })}
  ${text(70, 124, 'BAKED', { size: 30, spacing: 10, fill: C.terra, weight: 600 })}
  ${text(70, 152, 'SINCE 2026', { size: 9, spacing: 3, fill: C.ink, opacity: 0.55 })}
  <g stroke="${C.coffee}" stroke-width="2" fill="none" opacity="0.55">
    <path d="M680 500 q-4 -50 18 -80"/>
    <path d="M696 438 q-26 -4 -34 -24 q26 -2 34 24z" fill="${C.sage}"/>
  </g>
`,
)

const fashion = svg(
  800,
  600,
  `
  <defs>
    <pattern id="linen" width="14" height="14" patternUnits="userSpaceOnUse">
      <path d="M0 7 H14 M7 0 V14" stroke="#BDB5A5" stroke-width="0.6" opacity="0.55"/>
    </pattern>
  </defs>
  <rect width="800" height="600" fill="#D8D2C4"/>
  <rect width="800" height="600" fill="url(#linen)"/>
  <path d="M250 520 V230 a150 150 0 0 1 300 0 V520 Z" fill="${C.cream}" opacity="0.6"/>
  <ellipse cx="400" cy="530" rx="200" ry="26" fill="${C.ink}" opacity="0.15"/>
  <circle cx="400" cy="182" r="46" fill="${C.coffee}"/>
  <path d="M400 228 q-64 26 -84 100 q-18 78 12 152 q34 26 72 26 q38 0 72 -26 q30 -74 12 -152 q-20 -74 -84 -100z" fill="${C.cream}"/>
  <path d="M330 300 q34 26 70 26 q36 0 70 -26" stroke="${C.coffee}" stroke-width="2" fill="none" opacity="0.4"/>
  <path d="M348 330 q-10 90 6 152 M452 330 q10 90 -6 152" stroke="${C.coffee}" stroke-width="1.5" fill="none" opacity="0.3"/>
  <path d="M400 254 v250" stroke="${C.outline}" stroke-width="1" stroke-dasharray="4 6" opacity="0.7"/>
  <g>
    <rect x="78" y="448" width="82" height="82" rx="2" fill="${C.terra}"/>
    <rect x="170" y="448" width="82" height="82" rx="2" fill="${C.accent}"/>
    <rect x="78" y="356" width="82" height="82" rx="2" fill="${C.olive}"/>
    <rect x="170" y="356" width="82" height="82" rx="2" fill="${C.cream}"/>
  </g>
  ${text(84, 320, 'LINEN', { size: 13, spacing: 6, fill: C.coffee, weight: 600 })}
  ${text(84, 340, 'COLLECTION', { size: 9, spacing: 3, fill: C.ink, opacity: 0.55 })}
  ${text(700, 92, 'S/S', { size: 26, spacing: 4, fill: C.coffee, weight: 600 })}
  ${text(700, 118, '2026', { size: 12, spacing: 4, fill: C.ink, opacity: 0.6 })}
`,
)

/* ---------------------------------------------------------------- */
/* Auth showcases (vertical)                                         */
/* ---------------------------------------------------------------- */

const showcaseLogin = svg(
  800,
  1000,
  `
  <rect width="800" height="1000" fill="${C.espresso}"/>
  <circle cx="700" cy="140" r="330" fill="${C.coffee}" opacity="0.45"/>
  <circle cx="80" cy="880" r="260" fill="${C.terra}" opacity="0.35"/>
  <path d="M90 970 V640 a310 310 0 0 1 620 0 V970 Z" fill="${C.cream}" opacity="0.08"/>
  <g transform="rotate(-8 400 480)">
    <rect x="150" y="160" width="380" height="500" rx="8" fill="${C.cream}"/>
    <rect x="172" y="182" width="336" height="456" fill="none" stroke="${C.outline}" stroke-width="1"/>
    <circle cx="340" cy="330" r="96" fill="${C.peach}"/>
    <circle cx="340" cy="330" r="96" fill="none" stroke="${C.coffee}" stroke-width="1.5"/>
    <path d="M304 312 h72 v46 a36 36 0 0 1 -72 0z" fill="${C.coffee}"/>
    <path d="M376 322 h14 a16 16 0 0 1 0 32 h-14" fill="none" stroke="${C.coffee}" stroke-width="7"/>
    <path d="M318 296 q8 -12 0 -24 M340 296 q8 -12 0 -24 M362 296 q8 -12 0 -24" stroke="${C.terra}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${text(340, 470, 'ROAST', { anchor: 'middle', size: 30, spacing: 12, fill: C.espresso, weight: 600 })}
    ${text(340, 496, 'SLOW · BANGKOK', { anchor: 'middle', size: 9, spacing: 4, fill: C.coffee, weight: 600 })}
    ${lines(230, 530, [220, 180], { gap: 16, height: 5, opacity: 0.18 })}
  </g>
  <g transform="rotate(9 600 460)">
    <rect x="460" y="300" width="280" height="380" rx="8" fill="${C.terra}"/>
    ${text(600, 430, 'สวัสดี', { anchor: 'middle', size: 96, fill: C.cream, weight: 600, spacing: 2 })}
    <rect x="530" y="462" width="140" height="4" rx="2" fill="${C.accent}"/>
    ${text(600, 510, 'THAI TYPE / 01', { anchor: 'middle', size: 9, spacing: 4, fill: C.cream, opacity: 0.8, weight: 600 })}
    <circle cx="600" cy="600" r="34" fill="none" stroke="${C.cream}" stroke-width="1" opacity="0.4"/>
  </g>
  <g stroke="${C.sage}" stroke-width="3" fill="none" opacity="0.7">
    <path d="M718 940 q-26 -180 16 -300"/>
    <path d="M730 720 q-56 -18 -74 -66 q56 0 74 66z" fill="${C.sage}"/>
    <path d="M726 792 q54 -22 66 -74 q-58 6 -66 74z" fill="${C.sage}"/>
  </g>
  ${text(132, 92, 'PFOBOARD', { size: 14, spacing: 8, fill: C.cream, weight: 600 })}
  ${text(132, 120, 'SELECTED THAI CREATIVES', { size: 9, spacing: 4, fill: C.cream, opacity: 0.65 })}
  <rect x="34" y="34" width="732" height="932" fill="none" stroke="${C.cream}" stroke-width="1" opacity="0.15"/>
`,
)

const showcaseRegister = svg(
  800,
  1000,
  `
  <rect width="800" height="1000" fill="${C.cream}"/>
  <circle cx="640" cy="200" r="300" fill="${C.terra}"/>
  <circle cx="640" cy="200" r="300" fill="none" stroke="${C.accent}" stroke-width="1" opacity="0.5"/>
  <path d="M0 760 Q200 660 400 740 T800 710 V1000 H0Z" fill="${C.olive}" opacity="0.9"/>
  <path d="M0 850 Q240 770 460 840 T800 820 V1000 H0Z" fill="#2E3D33"/>
  <g transform="translate(120 300) rotate(-6)">
    <path d="M0 0 H230 V330 H0Z" fill="${C.olive}"/>
    <path d="M230 0 L286 -30 V300 L230 330Z" fill="#2E3D33"/>
    <rect x="34" y="46" width="162" height="150" fill="${C.cream}"/>
    <path d="M115 78 q-36 28 -16 68 q40 4 50 -34 q-10 -28 -34 -34z" fill="${C.sage}"/>
    ${text(115, 240, 'ORGANIC', { anchor: 'middle', size: 12, spacing: 3, fill: C.cream, weight: 600 })}
    ${text(115, 264, 'TEA CO.', { anchor: 'middle', size: 18, spacing: 5, fill: C.cream, weight: 600 })}
  </g>
  <g transform="translate(430 380) rotate(5)">
    <path d="M0 0 H200 V280 H0Z" fill="${C.paper}"/>
    <path d="M200 0 L248 -26 V254 L200 280Z" fill="#E2D6C8"/>
    <rect x="0" y="112" width="200" height="54" fill="${C.terra}"/>
    ${text(100, 146, 'SLOW ROAST', { anchor: 'middle', size: 11, spacing: 3, fill: C.cream, weight: 600 })}
    <circle cx="100" cy="66" r="30" fill="none" stroke="${C.coffee}" stroke-width="1.5"/>
    <path d="M100 44 q22 22 0 44 q-22 -22 0 -44z" fill="${C.coffee}" opacity="0.65"/>
    ${text(100, 228, 'PFOBOARD STUDIO', { anchor: 'middle', size: 8, spacing: 2, fill: C.ink, opacity: 0.55 })}
  </g>
  <g transform="translate(560 620)">
    <rect width="76" height="76" fill="${C.terra}"/>
    <rect x="88" width="76" height="76" fill="${C.accent}"/>
    <rect y="88" width="76" height="76" fill="${C.coffee}"/>
    <rect x="88" y="88" width="76" height="76" fill="${C.paper}"/>
  </g>
  ${text(178, 130, 'START', { size: 42, spacing: 12, fill: C.coffee, weight: 600 })}
  ${text(178, 176, 'YOUR STUDIO', { size: 42, spacing: 6, fill: C.terra, weight: 600 })}
  ${text(178, 210, 'PORTFOLIO · SERVICES · ESCROW', { size: 10, spacing: 3, fill: C.ink, opacity: 0.6 })}
  <g stroke="${C.olive}" stroke-width="2.5" fill="none" opacity="0.75">
    <path d="M96 900 q-10 -90 24 -160"/>
    <path d="M112 800 q-40 -12 -52 -46 q40 0 52 46z" fill="${C.sage}"/>
  </g>
  <rect x="34" y="34" width="732" height="932" fill="none" stroke="${C.coffee}" stroke-width="1" opacity="0.2"/>
`,
)

/* ---------------------------------------------------------------- */
/* Wide hero collage                                                 */
/* ---------------------------------------------------------------- */

const hero = svg(
  1200,
  800,
  `
  <defs>
    <linearGradient id="desk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F6EDDD"/>
      <stop offset="1" stop-color="#E4D3BC"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#desk)"/>
  <circle cx="930" cy="220" r="300" fill="${C.terra}" opacity="0.9"/>
  <circle cx="930" cy="220" r="250" fill="none" stroke="${C.accent}" stroke-width="1" opacity="0.6"/>
  <circle cx="170" cy="700" r="240" fill="${C.olive}" opacity="0.14"/>
  <g transform="rotate(-7 350 430)">
    <rect x="130" y="160" width="380" height="500" rx="8" fill="${C.espresso}"/>
    <rect x="152" y="182" width="336" height="456" fill="none" stroke="${C.cream}" stroke-width="1" opacity="0.2"/>
    <circle cx="320" cy="330" r="92" fill="${C.peach}"/>
    <path d="M286 312 h68 v44 a34 34 0 0 1 -68 0z" fill="${C.coffee}"/>
    <path d="M354 322 h14 a16 16 0 0 1 0 32 h-14" fill="none" stroke="${C.coffee}" stroke-width="7"/>
    <path d="M300 296 q8 -12 0 -24 M320 296 q8 -12 0 -24 M340 296 q8 -12 0 -24" stroke="${C.terra}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${text(320, 466, 'ROAST', { anchor: 'middle', size: 30, spacing: 12, fill: C.cream, weight: 600 })}
    ${text(320, 492, 'SLOW · BANGKOK', { anchor: 'middle', size: 9, spacing: 4, fill: C.accent, weight: 600 })}
    ${text(320, 590, 'BRANDING / 2026', { anchor: 'middle', size: 8, spacing: 3, fill: C.cream, opacity: 0.5 })}
  </g>
  <g transform="rotate(6 700 380)">
    <rect x="500" y="250" width="330" height="440" rx="8" fill="${C.terra}"/>
    ${text(665, 400, 'งาน', { anchor: 'middle', size: 92, fill: C.cream, weight: 600, spacing: 2 })}
    ${text(665, 480, 'คราฟต์', { anchor: 'middle', size: 62, fill: C.cream, weight: 600, spacing: 2 })}
    <rect x="575" y="516" width="180" height="4" rx="2" fill="${C.accent}"/>
    ${text(665, 560, 'THAI TYPE / POSTER', { anchor: 'middle', size: 9, spacing: 4, fill: C.cream, opacity: 0.8, weight: 600 })}
  </g>
  <g transform="rotate(-3 950 560)">
    <path d="M800 430 H1030 V700 H800Z" fill="${C.olive}"/>
    <path d="M1030 430 L1080 404 V674 L1030 700Z" fill="#2E3D33"/>
    <rect x="826" y="466" width="178" height="150" fill="${C.cream}"/>
    <path d="M915 500 q-34 26 -14 64 q38 4 46 -32 q-8 -26 -32 -32z" fill="${C.sage}"/>
    ${text(915, 660, 'ORGANIC TEA', { anchor: 'middle', size: 11, spacing: 3, fill: C.cream, weight: 600 })}
    ${text(915, 680, 'CHIANG RAI', { anchor: 'middle', size: 8, spacing: 2, fill: C.cream, opacity: 0.75 })}
  </g>
  <ellipse cx="600" cy="730" rx="430" ry="40" fill="${C.coffee}" opacity="0.1"/>
  <circle cx="1090" cy="720" r="54" fill="${C.paper}"/>
  <circle cx="1090" cy="720" r="36" fill="${C.coffee}"/>
  <circle cx="1090" cy="720" r="26" fill="${C.ink}"/>
  <g stroke="${C.olive}" stroke-width="3" fill="none" opacity="0.5">
    <path d="M70 690 q-20 -140 20 -240"/>
    <path d="M86 540 q-52 -18 -66 -60 q52 0 66 60z" fill="${C.sage}"/>
    <path d="M80 600 q48 -20 58 -66 q-52 6 -58 66z" fill="${C.sage}"/>
  </g>
  ${text(70, 110, 'PFOBOARD STUDIO / BANGKOK', { size: 10, spacing: 4, fill: C.coffee, weight: 600, opacity: 0.7 })}
  <rect x="40" y="40" width="1120" height="720" fill="none" stroke="${C.coffee}" stroke-width="1" opacity="0.16"/>
`,
)

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="14" fill="#8B5E3C"/>
  <text x="32" y="45" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="38" font-weight="700" fill="#FFFBFF">P</text>
</svg>
`

const files = {
  'work-brand-coffee.svg': coffee,
  'work-illustration.svg': illustration,
  'work-app.svg': app,
  'work-tea.svg': tea,
  'work-ceramics.svg': ceramics,
  'work-typography.svg': typography,
  'work-bakery.svg': bakery,
  'work-fashion.svg': fashion,
  'showcase-login.svg': showcaseLogin,
  'showcase-register.svg': showcaseRegister,
  'hero-studio.svg': hero,
  '../favicon.svg': favicon,
}

for (const [name, content] of Object.entries(files)) {
  const target = resolve(OUT, name)
  mkdirSync(resolve(target, '..'), { recursive: true })
  writeFileSync(target, content, 'utf8')
  console.log(`✓ ${name}`)
}
