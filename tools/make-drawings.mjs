// Generates assets/art/<name>.svg: glass-and-glow "renders" drawn for dark teal panels.
// Run: node tools/make-drawings.mjs. Every drawing: viewBox 0 0 320 240, exactly one loop-* class,
// ids prefixed per drawing so several can sit inline on one page.
import { writeFileSync } from 'node:fs';

const out = (name, s) => writeFileSync(new URL(`../assets/art/${name}.svg`, import.meta.url), s.replace(/\s*\n\s*/g, ''));

// ---------- shared defs ----------
const defs = (p, extra = '') => `<defs>
<filter id="${p}g" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="${p}s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.5"/></filter>
<radialGradient id="${p}h"><stop offset="0" stop-color="#7ff5e6" stop-opacity=".5"/><stop offset="1" stop-color="#7ff5e6" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9fff6" stop-opacity=".34"/><stop offset="1" stop-color="#5fd6c8" stop-opacity=".05"/></linearGradient>
<radialGradient id="${p}b" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#effffc"/><stop offset=".3" stop-color="#8ef0e2"/><stop offset=".72" stop-color="#1f9aa8"/><stop offset="1" stop-color="#0b4f58"/></radialGradient>
<radialGradient id="${p}r"><stop offset="0" stop-color="#fff4d6"/><stop offset=".3" stop-color="#ff7a52" stop-opacity=".95"/><stop offset="1" stop-color="#d33a3a" stop-opacity="0"/></radialGradient>
${extra}</defs>`;

const RED_FILL = (p) => `<radialGradient id="${p}d" cx=".36" cy=".34" r=".8"><stop offset="0" stop-color="#ffd9cf"/><stop offset=".38" stop-color="#ec4f43"/><stop offset="1" stop-color="#7d1820"/></radialGradient>`;

const svg = (p, body, extra) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" fill="none" stroke-linecap="round" stroke-linejoin="round">${defs(p, extra)}${body}</svg>`;

// soft halo behind the subject + floor glow + a few bokeh dots
const stage = (p, cx = 160, cy = 116, r = 110) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${p}h)"/>
<ellipse cx="160" cy="226" rx="96" ry="7" fill="#7ff5e6" opacity=".22" filter="url(#${p}s)"/>
<g fill="#dffffa"><circle cx="44" cy="58" r="1.6" opacity=".5"/><circle cx="286" cy="40" r="1.2" opacity=".6"/><circle cx="270" cy="196" r="1.8" opacity=".35"/><circle cx="58" cy="182" r="1.2" opacity=".5"/></g>`;

// glossy tube: dark rim, lit body, thin specular line
const tube = (d, w, { dark = '#0d5a60', mid = '#4fd1c3', hi = '#eafffb' } = {}) => `<path d="${d}" stroke="${dark}" stroke-width="${w}"/>
<path d="${d}" stroke="${mid}" stroke-width="${w * 0.66}" transform="translate(-1 -1.5)"/>
<path d="${d}" stroke="${hi}" stroke-width="${Math.max(2, w * 0.14)}" stroke-opacity=".7" transform="translate(-2.5 -4)"/>`;

// translucent glass tube (thermometer, leg)
const glassTube = (d, w) => `<path d="${d}" stroke="#bffcf3" stroke-opacity=".28" stroke-width="${w + 4}"/><path d="${d}" stroke="#0a3236" stroke-opacity=".55" stroke-width="${w}"/>`;

// ---------- head + brain (faces right) ----------
const HEAD = 'M132 222c2-16-2-28-12-40-16-20-22-46-16-72 8-38 40-62 78-60 38 2 64 30 66 64 1 10-1 18 2 26l13 22c2 4-1 7-5 7h-7l1 9c0 4-3 6-6 7 3 3 2 8-2 10 2 6-1 12-8 13-9 2-18 0-26 2l-2 12Z';
const BRAIN = 'M122 118c-12-14-6-36 12-40 2-16 22-26 38-18 10-12 34-10 42 4 18-2 30 14 26 30 12 10 6 30-8 32-2 12-16 18-28 12-8 10-26 10-34 2-10 8-28 6-32-6-10 0-18-6-16-16Z';
const SULCI = 'M150 80c8 6 8 16 0 22M178 66c-4 12 2 22 14 24M210 78c-8 6-8 16 0 22M226 104c-10 0-16 8-14 18M140 112c10-4 20 0 24 8M176 104c6 8 18 10 26 4M168 128c4-8 14-10 22-6';

// `inside` is drawn in brain coordinates (before the brain's translate)
const head = (p, inside = '', { dim = '' } = {}) => `<path d="${HEAD}" fill="url(#${p}l)" stroke="#bffcf3" stroke-opacity=".5" stroke-width="1.6"/>
<path d="M248 114c1 10-1 18 2 26l13 22" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
<g transform="translate(-10 4)">
<path d="M156 136c2 14 0 30-6 46" stroke="#1f9aa8" stroke-width="12"/><path d="M156 136c2 14 0 30-6 46" stroke="#8ef0e2" stroke-width="5" transform="translate(-1.5 0)"/>
<ellipse cx="140" cy="138" rx="17" ry="11" fill="url(#${p}b)" opacity=".85"/>
<path d="${BRAIN}" fill="#3fd9c9" opacity=".55" filter="url(#${p}g)"/>
<path d="${BRAIN}" fill="url(#${p}b)"/>
<path d="${SULCI}" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
${dim}
<ellipse cx="160" cy="76" rx="26" ry="8" fill="#fff" opacity=".45" filter="url(#${p}s)" transform="rotate(-14 160 76)"/>
${inside}
</g>`;

const hot = (p, x, y, r, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}r)" opacity="${o}"/>`;

// ---------- drawings ----------
const D = {};

D.stroke = svg('st', `${stage('st')}${head('st', `
<path d="M150 134c10-14 20-26 34-34s22-12 30-22M184 100c-2-10 2-18 10-24M200 92c8 2 14 8 16 16" stroke="#ff9d8c" stroke-width="2" stroke-opacity=".85"/>
${hot('st', 198, 92, 30, 0.9)}
<g class="loop-pulse"><circle cx="198" cy="92" r="13" stroke="#ff6a4d" stroke-width="2.5"/><circle cx="198" cy="92" r="5" fill="#fff3e0"/></g>`)}`);

D.epilepsy = svg('ep', `${stage('ep')}${head('ep', `
<g class="loop-glow"><path d="M140 72l16 16-8 4 18 18-6 4 16 16M206 70l-10 14 8 2-12 16 8 2-8 14" stroke="#ffd75e" stroke-width="7" opacity=".7" filter="url(#eps)"/>
<path d="M140 72l16 16-8 4 18 18-6 4 16 16M206 70l-10 14 8 2-12 16 8 2-8 14" stroke="#fffbe0" stroke-width="2.6"/>
<g fill="#fff6c2"><circle cx="128" cy="96" r="2.4"/><circle cx="222" cy="122" r="2.4"/><circle cx="184" cy="74" r="2"/></g></g>`)}`);

D.migraine = svg('mg', `${stage('mg')}${head('mg', `${hot('mg', 220, 92, 40, 0.95)}<circle cx="220" cy="92" r="6" fill="#fff3e0"/>`)}
<g class="loop-pulse" stroke="#ff8a6a" stroke-width="3"><path d="M262 66a34 34 0 0 1 4 50" opacity=".9"/><path d="M276 56a50 50 0 0 1 6 72" opacity=".55"/><path d="M290 48a66 66 0 0 1 6 90" opacity=".3"/></g>`);

D.dementia = svg('dm', `${stage('dm')}${head('dm', `<path d="M140 76c-6-14 4-22 14-24M128 92c-14-4-22-14-18-26" stroke="#bffcf3" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="2 6"/>`, {
  dim: `<path d="M122 118c-12-14-6-36 12-40 2-16 22-26 38-18" fill="#0a2e33" opacity=".55" filter="url(#dms)"/>`,
})}
<g class="loop-drift" style="--tx:-26px;--ty:-22px" fill="url(#dmb)" stroke="#e6fffb" stroke-opacity=".7" stroke-width="1.2">
<path d="M104 54l9-5 9 5v10l-9 5-9-5Z"/><path d="M84 76l7-4 7 4v8l-7 4-7-4Z" opacity=".8"/><path d="M118 30l6-3.5 6 3.5v7l-6 3.5-6-3.5Z" opacity=".6"/><path d="M76 44l5-3 5 3v6l-5 3-5-3Z" opacity=".45"/></g>`);

// hand, fingers up, trembling
const FINGERS = ['M138 128 132 66', 'M154 124V56', 'M170 124l4-62', 'M186 130l8-50', 'M132 172c-10-10-22-24-30-52'];
D.parkinsons = svg('pk', `${stage('pk', 160, 124)}
<g stroke="#9ff3e8" stroke-width="3" stroke-opacity=".7"><path d="M92 88c-9 11-9 27 0 38M78 78c-13 16-13 42 0 58"/><path d="M228 88c9 11 9 27 0 38M242 78c13 16 13 42 0 58"/></g>
<g class="loop-tremble">
${tube('M160 236v-40', 36)}
<rect x="126" y="118" width="68" height="88" rx="28" fill="#3fd9c9" opacity=".5" filter="url(#pkg)"/>
${FINGERS.map((d) => tube(d, 17)).join('')}
<rect x="126" y="118" width="68" height="88" rx="28" fill="url(#pkb)"/>
<path d="M140 150c12 6 28 6 40 0" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
<ellipse cx="146" cy="136" rx="12" ry="6" fill="#fff" opacity=".45" filter="url(#pks)"/></g>`);

// spine + pelvis + leg, glowing nerve
const VERT = [[118, 36], [121, 56], [125, 76], [129, 96], [132, 116]];
D.sciatica = svg('sc', `${stage('sc', 150, 120)}
${glassTube('M150 150c20 16 36 28 50 40-2 16-4 30-4 44', 42)}
<ellipse cx="148" cy="146" rx="40" ry="20" fill="url(#scl)" stroke="#bffcf3" stroke-opacity=".5" stroke-width="1.4"/>
${VERT.map(([x, y]) => `<rect x="${x - 16}" y="${y - 7}" width="32" height="14" rx="6" fill="url(#scb)"/><path d="M${x - 12} ${y + 9}h24" stroke="#e9fffb" stroke-opacity=".7" stroke-width="2"/>`).join('')}
<rect x="118" y="126" width="32" height="16" rx="7" fill="url(#scb)"/>
<path d="M136 136c8 8 14 14 20 18 14 10 30 22 44 36-2 14-3 26-3 40" stroke="#ff7a5c" stroke-width="9" opacity=".6" filter="url(#scs)"/>
<path d="M136 136c8 8 14 14 20 18 14 10 30 22 44 36-2 14-3 26-3 40" stroke="#ffd2c2" stroke-width="2.6"/>
${hot('sc', 136, 134, 24)}
<g class="loop-travel" style="--tx:60px;--ty:92px"><circle cx="138" cy="138" r="6" fill="#fff3e0"/><circle cx="138" cy="138" r="12" fill="url(#scr)"/></g>`);

D['restless-legs'] = svg('rl', `${stage('rl', 150, 140)}
<path d="M266 34a24 24 0 1 0 22 36 20 20 0 1 1-22-36Z" fill="#fff3c4" opacity=".55" filter="url(#rlg)"/>
<path d="M266 34a24 24 0 1 0 22 36 20 20 0 1 1-22-36Z" fill="#fff6d8"/>
<g fill="#fffbe8"><circle cx="220" cy="30" r="1.8"/><circle cx="238" cy="64" r="1.3"/><circle cx="300" cy="102" r="1.5"/></g>
<path d="M20 206h280" stroke="#bffcf3" stroke-opacity=".3" stroke-width="2"/>
<g transform="translate(-8 26)" opacity=".75"><path d="M18 146 128 106c8-2 14 0 20 4l80 40c8-4 18-10 26-12 6 0 8 6 3 10l-24 20c-6 4-12 4-18 1l-66-26c-10-4-18-6-26-6L18 168Z" fill="url(#rlk)"/></g>
<path d="M18 146 128 106c8-2 14 0 20 4l80 40c8-4 18-10 26-12 6 0 8 6 3 10l-24 20c-6 4-12 4-18 1l-66-26c-10-4-18-6-26-6L18 168Z" fill="#3fd9c9" opacity=".45" filter="url(#rlg)"/>
<path d="M18 146 128 106c8-2 14 0 20 4l80 40c8-4 18-10 26-12 6 0 8 6 3 10l-24 20c-6 4-12 4-18 1l-66-26c-10-4-18-6-26-6L18 168Z" fill="url(#rlk)"/>
<path d="M22 147 128 108c8-2 14 0 20 4l80 40" stroke="#eafffb" stroke-opacity=".7" stroke-width="2.4"/>
<path d="M150 132c20 6 40 14 56 24" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
<g class="loop-glow"><path d="M164 112l6-8 4 10 6-8M196 128l6-8 4 10 6-8M176 92l6-8 4 10 6-8" stroke="#ffd75e" stroke-width="2.4"/>
<g fill="#fff6c2"><circle cx="158" cy="98" r="2.4"/><circle cx="222" cy="122" r="2.4"/><circle cx="186" cy="134" r="2"/></g></g>`,
`<linearGradient id="rlk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9fff4"/><stop offset=".45" stop-color="#3cc3b5"/><stop offset="1" stop-color="#0b4f58"/></linearGradient>`);

D['muscle-pain'] = svg('mu', `${stage('mu', 140, 120)}
${tube('M58 156 174 160', 36)}${tube('M174 160 194 76', 30)}
<circle cx="198" cy="58" r="22" fill="url(#mub)"/>
<path d="M188 44c6-4 14-4 20 0" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
<ellipse cx="118" cy="140" rx="48" ry="24" fill="#3fd9c9" opacity=".45" filter="url(#mug)"/>
<ellipse cx="118" cy="140" rx="48" ry="24" fill="url(#mub)"/>
<path d="M78 140c18-12 58-12 80 0M82 148c18-8 54-8 72 0M84 132c18-8 50-8 70 0" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/>
${hot('mu', 124, 136, 30)}
<g class="loop-pulse"><circle cx="124" cy="136" r="12" stroke="#ff6a4d" stroke-width="2.5"/><circle cx="124" cy="136" r="5" fill="#fff3e0"/></g>`);

D.fever = svg('fv', `${stage('fv', 160, 120)}
<g stroke="#ff9a6a" stroke-width="3" opacity=".6"><path d="M96 168c-8-10 8-20 0-30s8-20 0-30"/><path d="M76 150c-8-10 8-20 0-30s8-20 0-30" opacity=".6"/></g>
<path d="M222 96c6 8 8 13 8 17a8 8 0 0 1-16 0c0-4 2-9 8-17ZM242 134c5 6 6 10 6 13a6 6 0 0 1-12 0c0-3 1-7 6-13Z" fill="url(#fvl)" stroke="#bffcf3" stroke-opacity=".7" stroke-width="1.4"/>
${glassTube('M160 192V44', 30)}
<circle cx="160" cy="200" r="28" fill="#0a3236" fill-opacity=".55" stroke="#bffcf3" stroke-opacity=".5" stroke-width="2"/>
<g stroke="#bffcf3" stroke-opacity=".55" stroke-width="2"><path d="M182 60h8M182 78h12M182 96h8M182 114h12M182 132h8M182 150h12"/></g>
<circle cx="160" cy="200" r="30" fill="url(#fvr)" opacity=".8"/>
<circle cx="160" cy="200" r="17" fill="url(#fvd)"/>
<g class="loop-rise"><rect x="152" y="86" width="16" height="112" rx="8" fill="#ff5a4a" opacity=".55" filter="url(#fvs)"/><rect x="155" y="90" width="10" height="108" rx="5" fill="url(#fvm)"/></g>
<rect x="150.5" y="52" width="2.5" height="120" rx="1.2" fill="#fff" opacity=".55"/>
<ellipse cx="152" cy="192" rx="5" ry="7" fill="#fff" opacity=".6" filter="url(#fvs)"/>`,
`${RED_FILL('fv')}<linearGradient id="fvm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a86"/><stop offset=".5" stop-color="#ff4a3a"/><stop offset="1" stop-color="#a81e26"/></linearGradient>`);

const LUNG_L = 'M150 100c-30-6-58 20-66 60-6 30 2 54 24 56 20 2 36-8 42-24 4-12 4-60 0-92Z';
const LUNG_R = 'M170 100c30-6 58 20 66 60 6 30-2 54-24 56-20 2-36-8-42-24-4-12-4-60 0-92Z';
D.cough = svg('cg', `${stage('cg', 160, 140)}
<g class="loop-breathe">
<path d="${LUNG_L}${LUNG_R}" fill="#3fd9c9" opacity=".5" filter="url(#cgg)"/>
<path d="${LUNG_L}${LUNG_R}" fill="url(#cgb)" opacity=".92"/>
<path d="M150 104c-14 10-22 24-26 40M136 124c-12 4-20 12-26 22M128 150c-8 8-12 18-12 30M170 104c14 10 22 24 26 40M184 124c12 4 20 12 26 22M192 150c8 8 12 18 12 30" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
<ellipse cx="118" cy="128" rx="10" ry="16" fill="#fff" opacity=".4" filter="url(#cgs)" transform="rotate(24 118 128)"/>
<ellipse cx="206" cy="128" rx="8" ry="14" fill="#fff" opacity=".3" filter="url(#cgs)" transform="rotate(-24 206 128)"/></g>
${tube('M160 26v70', 16)}
${tube('M160 96c-4 6-10 8-20 10M160 96c4 6 10 8 20 10', 10)}
<path d="M154 40h12M154 54h12M154 68h12M154 82h12" stroke="#e9fffb" stroke-opacity=".7" stroke-width="2"/>
<g fill="#ff9a6a"><circle cx="138" cy="136" r="3"/><circle cx="186" cy="146" r="3"/><circle cx="128" cy="170" r="2.4"/><circle cx="196" cy="176" r="2.4"/></g>
<g fill="url(#cgl)" stroke="#bffcf3" stroke-opacity=".6" stroke-width="1.4"><circle cx="190" cy="34" r="9"/><circle cx="208" cy="22" r="6"/><circle cx="222" cy="12" r="4"/></g>`);

const hex = (x, y, r) => {
  const pts = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pts.join('L')}Z`;
};
const DROP = 'M150 40c26 40 52 72 52 104a52 52 0 0 1-104 0c0-32 26-64 52-104Z';
D.diabetes = svg('db', `${stage('db', 160, 124)}
<path d="M234 80 256 128 222 170M234 80 76 76" stroke="#bffcf3" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="3 5"/>
<path d="${DROP}" fill="#ff5a4a" opacity=".45" filter="url(#dbg)"/>
<path d="${DROP}" fill="url(#dbd)"/>
<ellipse cx="124" cy="128" rx="9" ry="24" fill="#fff" opacity=".55" filter="url(#dbs)" transform="rotate(18 124 128)"/>
<circle cx="134" cy="170" r="4" fill="#fff" opacity=".5"/>
<path d="${hex(160, 146, 16)}" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
<g class="loop-glow" fill="url(#dbl)" stroke="#e6fffb" stroke-opacity=".8" stroke-width="1.6"><path d="${hex(234, 80, 18)}"/><path d="${hex(256, 128, 12)}"/><path d="${hex(222, 170, 14)}"/><path d="${hex(76, 76, 12)}"/></g>`,
RED_FILL('db'));

const HEART = 'M160 196c-44-30-82-60-82-102 0-26 20-44 42-44 18 0 32 10 40 26 8-16 22-26 40-26 22 0 42 18 42 44 0 42-38 72-82 102Z';
D['heart-ecg'] = svg('hr', `${stage('hr', 160, 116)}
<g class="loop-pulse"><path d="${HEART}" fill="#ff5a4a" opacity=".45" filter="url(#hrg)"/><path d="${HEART}" fill="url(#hrd)"/>
<ellipse cx="116" cy="88" rx="14" ry="22" fill="#fff" opacity=".55" filter="url(#hrs)" transform="rotate(30 116 88)"/>
<path d="M190 70c10 2 18 10 20 20" stroke="#fff" stroke-opacity=".5" stroke-width="3"/></g>
<path d="M14 124h88l10-22 14 48 14-62 12 36h154" stroke="#7ff5e6" stroke-width="8" opacity=".45" filter="url(#hrs)"/>
<path d="M14 124h88l10-22 14 48 14-62 12 36h154" stroke="#dffffa" stroke-width="3"/>`,
RED_FILL('hr'));

D.clinic = svg('cl', `${stage('cl', 170, 120)}
${tube('M118 30c0 40 14 70 42 80M202 30c0 40-14 70-42 80', 8)}
<g fill="#dffffa"><circle cx="118" cy="28" r="6"/><circle cx="202" cy="28" r="6"/></g>
${tube('M160 110c0 50 10 78 42 78 22 0 26-20 26-40', 9)}
<g class="loop-glow"><circle cx="228" cy="150" r="40" fill="url(#clh)"/><circle cx="228" cy="150" r="34" stroke="#9ff3e8" stroke-opacity=".6" stroke-width="1.5"/></g>
<circle cx="228" cy="150" r="24" fill="url(#clm)" stroke="#e9fffb" stroke-opacity=".8" stroke-width="2"/>
<circle cx="228" cy="150" r="13" fill="#0a3236" fill-opacity=".5" stroke="#bffcf3" stroke-opacity=".6" stroke-width="1.5"/>
<ellipse cx="220" cy="140" rx="7" ry="4" fill="#fff" opacity=".7" filter="url(#cls)"/>
<path d="M78 150h16v-16h16v16h16v16h-16v16H94v-16H78Z" fill="url(#cll)" stroke="#bffcf3" stroke-opacity=".7" stroke-width="1.6"/>
<path d="M82 154h14" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>`,
`<radialGradient id="clm" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#a9d9de"/><stop offset="1" stop-color="#3c6f78"/></radialGradient>`);

for (const [name, s] of Object.entries(D)) out(name, s);
console.log(Object.keys(D).length, 'drawings');
