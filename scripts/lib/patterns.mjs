// Brewer Harding & Rowe — ownable pattern system.
// One visual grammar (navy ground, faint dot grid, seafoam line work, a single
// amber accent) with a distinct motif for each area of law. Output is SVG,
// written to /patterns/<slug>.svg at build time. Designed on a 1200×800 canvas
// and used with "slice" cropping, so it fills cards, banners and panels alike.

const W = 1200, H = 800;
const NAVY = '#003966', SEA = '#86C3B9', AMBER = '#FAAF40';

// Small deterministic RNG so each pattern is stable between builds.
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const f = (n) => Math.round(n * 10) / 10;

const dots = () => {
  let s = '';
  for (let y = 20; y < H; y += 40) for (let x = 20; x < W; x += 40) s += `<circle cx="${x}" cy="${y}" r="1.4"/>`;
  return `<g fill="#fff" opacity=".09">${s}</g>`;
};
const stroke = (op, w = 2) => `fill="none" stroke="${SEA}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"`;

const motifs = {
  // Pitched roofs in rows — homes and property.
  'conveyancing-property'() {
    let s = '';
    for (let r = 0, y = 60; y < H + 60; y += 110, r++) {
      let d = '';
      const off = r % 2 ? 60 : 0;
      for (let x = -120 + off; x < W + 120; x += 120) d += `${d ? 'L' : 'M'}${x},${y + 60} L${x + 60},${y}`;
      s += `<path d="${d}" ${stroke(0.18 + (r % 3) * 0.12, 2.5)}/>`;
    }
    const x = 780, y = 390;
    s += `<path d="M${x},${y + 90} L${x},${y + 30} L${x + 60},${y - 20} L${x + 120},${y + 30} L${x + 120},${y + 90} Z" fill="none" stroke="${AMBER}" stroke-width="4" stroke-linejoin="round"/>`;
    s += `<rect x="${x + 46}" y="${y + 48}" width="28" height="42" rx="3" fill="none" stroke="${AMBER}" stroke-width="4"/>`;
    return s;
  },
  // Interlocking rings — continuity across generations.
  'wills-trusts'() {
    let s = '';
    for (let y = 0; y <= H + 100; y += 110) for (let x = 0; x <= W + 100; x += 110) {
      const op = 0.12 + ((x / 110 + y / 110) % 4) * 0.07;
      s += `<circle cx="${x}" cy="${y}" r="78" ${stroke(f(op))}/>`;
    }
    s += `<circle cx="770" cy="440" r="78" fill="none" stroke="${AMBER}" stroke-width="4"/>`;
    return s;
  },
  // Paired arcs facing each other — two sides, handled with care.
  'divorce-family'() {
    let s = '';
    for (let r = 0, y = 70; y < H + 60; y += 120, r++) for (let c = 0, x = (r % 2 ? 110 : 30); x < W + 80; x += 160, c++) {
      const op = f(0.16 + ((r + c) % 3) * 0.1);
      s += `<path d="M${x + 40},${y - 40} A40,40 0 0 0 ${x + 40},${y + 40}" ${stroke(op, 2.5)}/>`;
      s += `<path d="M${x + 80},${y - 40} A40,40 0 0 1 ${x + 80},${y + 40}" ${stroke(op, 2.5)}/>`;
    }
    s += `<path d="M790,350 A40,40 0 0 0 790,430" fill="none" stroke="${AMBER}" stroke-width="4" stroke-linecap="round"/><path d="M830,350 A40,40 0 0 1 830,430" fill="none" stroke="${AMBER}" stroke-width="4" stroke-linecap="round"/>`;
    return s;
  },
  // Two sides converging on a central line — reaching resolution.
  'dispute-resolution'() {
    let s = '';
    const cx = 640;
    for (let i = 0, y = -60; y < H + 200; y += 46, i++) {
      const op = f(0.12 + (i % 4) * 0.08);
      s += `<path d="M0,${y} L${cx - 30},${y + 150}" ${stroke(op)}/>`;
      s += `<path d="M${W},${y} L${cx + 30},${y + 150}" ${stroke(op)}/>`;
    }
    s += `<path d="M${cx},40 L${cx},${H - 40}" ${stroke(0.5, 2.5)}/>`;
    s += `<circle cx="${cx}" cy="420" r="16" fill="${AMBER}"/>`;
    return s;
  },
  // Growth rings — legacy and the passing of an estate.
  'probate-estate-administration'() {
    const r = rng(7);
    let s = '';
    const cx = 980, cy = 560;
    for (let i = 1; i < 34; i++) {
      const rad = i * 32;
      let d = '';
      for (let a = 0; a <= 360; a += 10) {
        const k = rad + (r() - 0.5) * 7;
        const x = cx + k * Math.cos((a * Math.PI) / 180), y = cy + k * Math.sin((a * Math.PI) / 180);
        d += `${a ? 'L' : 'M'}${f(x)},${f(y)}`;
      }
      s += i === 9
        ? `<path d="${d}Z" fill="none" stroke="${AMBER}" stroke-width="4" stroke-linejoin="round"/>`
        : `<path d="${d}Z" ${stroke(f(0.1 + (i % 3) * 0.09))}/>`;
    }
    return s;
  },
  // A measured grid of crosses — care, checked carefully.
  'medical-negligence'() {
    let s = '';
    for (let y = 60; y < H; y += 80) for (let x = 60; x < W; x += 80) {
      const big = (x / 80 + y / 80) % 7 === 0;
      const k = big ? 18 : 9;
      s += `<path d="M${x - k},${y} L${x + k},${y} M${x},${y - k} L${x},${y + k}" ${stroke(big ? 0.55 : 0.22, big ? 3 : 2)}/>`;
    }
    s += `<path d="M740,420 L820,420 M780,380 L780,460" fill="none" stroke="${AMBER}" stroke-width="6" stroke-linecap="round"/>`;
    return s;
  },
  // Rising steps — careers and working life.
  'employment-law'() {
    let s = '';
    for (let r = 0, y0 = H + 40; y0 > -200; y0 -= 120, r++) {
      let d = `M-40,${y0}`;
      let y = y0, x = -40;
      while (x < W + 80) { x += 80; d += ` L${x},${y}`; y -= 40; d += ` L${x},${y}`; if (y < -40) { y += 360; d += ` M${x},${y}`; } }
      s += `<path d="${d}" ${stroke(f(0.14 + (r % 3) * 0.1), 2.5)}/>`;
    }
    s += `<path d="M700,480 L780,480 L780,440 L860,440 L860,400 L940,400" fill="none" stroke="${AMBER}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    return s;
  },
  // Building blocks of different sizes — structure and growth.
  'business-law'() {
    const r = rng(42);
    let s = '';
    const g = 80;
    const used = new Set();
    for (let y = 0; y < H; y += g) for (let x = 0; x < W; x += g) {
      if (used.has(`${x},${y}`)) continue;
      const size = r() > 0.82 && !used.has(`${x + g},${y}`) ? 2 : 1;
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) used.add(`${x + i * g},${y + j * g}`);
      const fill = r() > 0.78;
      s += `<rect x="${x + 10}" y="${y + 10}" width="${size * g - 20}" height="${size * g - 20}" rx="10" ${fill ? `fill="${SEA}" opacity="${f(0.1 + r() * 0.12)}"` : stroke(f(0.14 + r() * 0.22))}/>`;
    }
    s += `<rect x="730" y="410" width="140" height="140" rx="12" fill="none" stroke="${AMBER}" stroke-width="4"/>`;
    return s;
  },
};

export const patternSlugs = Object.keys(motifs);

export function patternSVG(slug) {
  const m = motifs[slug];
  if (!m) throw new Error(`No pattern for ${slug}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<rect width="${W}" height="${H}" fill="${NAVY}"/>
${dots()}
${m()}
</svg>
`;
}
