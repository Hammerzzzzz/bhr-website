// Brewer Harding & Rowe — identity graphics.
//
// One grammar, many expressions. Every composition is built on the same
// 6 × 4 grid of 200 px modules using four primitives — square, quarter circle,
// half circle and triangle — set at large scale, cropped by the frame and
// colour-blocked from the brand palette. Each area of law has its own
// composition and lead colour, so the set reads as one family.
//
// Palette: navy and seafoam from the logo; amber, sky and teal from the
// firm's existing site; mist as the light ground.

const W = 1200, H = 800, U = 200;
const C = {
  navy: '#003966', deep: '#00223F', sea: '#86C3B9', teal: '#3FA79A',
  sky: '#29ABE2', amber: '#FAAF40', mist: '#E2F0ED', white: '#FFFFFF',
};

const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const circle = (cx, cy, r, c, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"${extra}/>`;
const tri = (pts, c) => `<path d="M${pts.map((p) => p.join(',')).join(' L')} Z" fill="${c}"/>`;
// Quarter circle with its corner at (x, y), opening towards (dx, dy) = ±1.
const quarter = (x, y, r, dx, dy, c) => {
  const sweep = dx * dy > 0 ? 1 : 0;
  return `<path d="M${x},${y} L${x + r * dx},${y} A${r},${r} 0 0 ${sweep} ${x},${y + r * dy} Z" fill="${c}"/>`;
};
// Half disc with its flat edge on a vertical line at x, bulging to side (-1 left, 1 right).
const halfV = (x, cy, r, side, c) => `<path d="M${x},${cy - r} A${r},${r} 0 0 ${side > 0 ? 1 : 0} ${x},${cy + r} Z" fill="${c}"/>`;

const grid = (light) => {
  let s = '';
  for (let x = U; x < W; x += U) s += `<path d="M${x},0 V${H}"/>`;
  for (let y = U; y < H; y += U) s += `<path d="M0,${y} H${W}"/>`;
  return `<g stroke="${light ? C.navy : C.white}" stroke-width="1" opacity="${light ? 0.07 : 0.06}">${s}</g>`;
};

const compositions = {
  // A house, reduced to roof and walls, cropped by the frame.
  'conveyancing-property': {
    ground: C.navy,
    draw: () => [
      tri([[0, 800], [200, 600], [400, 800]], C.sky),
      rect(600, 400, 600, 400, C.sea),
      tri([[600, 400], [900, 100], [1200, 400]], C.amber),
      rect(800, 600, 200, 200, C.navy),
    ].join(''),
  },
  // Two lives joined — the overlap is what a Will protects.
  'wills-trusts': {
    ground: C.mist,
    draw: () => [
      `<defs><clipPath id="w-clip"><circle cx="760" cy="400" r="300"/></clipPath></defs>`,
      circle(760, 400, 300, C.sea),
      circle(460, 400, 300, C.navy),
      `<g clip-path="url(#w-clip)">${circle(460, 400, 300, C.amber)}</g>`,
      quarter(1200, 0, 200, -1, 1, C.navy),
    ].join(''),
  },
  // Two halves, apart but in balance.
  'divorce-family': {
    ground: C.navy,
    draw: () => [
      halfV(520, 400, 300, -1, C.sea),
      halfV(680, 400, 300, 1, C.sky),
      circle(600, 400, 36, C.amber),
      quarter(0, 800, 200, 1, -1, C.deep),
    ].join(''),
  },
  // Two sides meeting at a point of resolution.
  'dispute-resolution': {
    ground: C.mist,
    draw: () => [
      tri([[0, 60], [0, 740], [560, 400]], C.navy),
      tri([[1200, 60], [1200, 740], [640, 400]], C.amber),
      `<rect x="572" y="372" width="56" height="56" fill="${C.sea}" transform="rotate(45 600 400)"/>`,
    ].join(''),
  },
  // Rings of growth — what passes from one generation to the next.
  'probate-estate-administration': {
    ground: C.navy,
    draw: () => [
      quarter(1200, 800, 880, -1, -1, C.teal),
      quarter(1200, 800, 700, -1, -1, C.navy),
      quarter(1200, 800, 520, -1, -1, C.sea),
      quarter(1200, 800, 340, -1, -1, C.navy),
      quarter(1200, 800, 160, -1, -1, C.amber),
    ].join(''),
  },
  // A cross built from modules, with care at its centre.
  'medical-negligence': {
    ground: C.mist,
    draw: () => [
      rect(600, 0, 200, 200, C.navy),
      rect(400, 200, 200, 200, C.navy),
      rect(600, 200, 200, 200, C.sky),
      rect(800, 200, 200, 200, C.navy),
      rect(600, 400, 200, 200, C.navy),
      quarter(0, 800, 260, 1, -1, C.amber),
      quarter(1200, 800, 200, -1, -1, C.sea),
    ].join(''),
  },
  // Rising steps — working life and progression.
  'employment-law': {
    ground: C.navy,
    draw: () => [
      rect(200, 680, 200, 120, C.deep),
      rect(400, 560, 200, 240, C.teal),
      rect(600, 440, 200, 360, C.sea),
      rect(800, 320, 200, 480, C.sea),
      rect(1000, 200, 200, 600, C.amber),
      quarter(200, 0, 200, -1, 1, C.sky),
    ].join(''),
  },
  // Building blocks — structure that lets a business grow.
  'business-law': {
    ground: C.mist,
    draw: () => [
      rect(600, 200, 400, 400, C.navy),
      rect(400, 400, 200, 200, C.sea),
      quarter(400, 400, 200, 1, -1, C.sky),
      rect(1000, 0, 200, 200, C.amber),
      rect(600, 600, 200, 200, C.teal),
    ].join(''),
  },
};

export const patternSlugs = Object.keys(compositions);

export function patternSVG(slug) {
  const comp = compositions[slug];
  if (!comp) throw new Error(`No composition for ${slug}`);
  const light = comp.ground === C.mist;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<rect width="${W}" height="${H}" fill="${comp.ground}"/>
${grid(light)}
${comp.draw()}
</svg>
`;
}
