// Brewer Harding & Rowe — identity graphics.
//
// One grammar, many expressions. Every composition is built on the same
// 6 × 4 grid of 200 px modules using four primitives — square, quarter circle,
// half circle and triangle — set at large scale, cropped by the frame and
// colour-blocked from the brand palette. Each area of law has its own
// composition and lead colour, so the set reads as one family.
// Rule: every edge, centre and radius snaps to a whole or half module (100 px),
// and every frame shows whole modules: cards and heroes use 3:2 (6 × 4),
// banners 3:1 (the middle 6 × 2), so the grid is never cut mid-cell.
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
    ],
  },
  // Two lives joined — the overlap is what a Will protects.
  'wills-trusts': {
    ground: C.mist,
    draw: () => [
      `<defs><clipPath id="w-clip"><circle cx="800" cy="400" r="300"/></clipPath></defs>`,
      circle(800, 400, 300, C.sea),
      circle(500, 400, 300, C.navy),
      `<g clip-path="url(#w-clip)">${circle(500, 400, 300, C.amber)}</g>`,
      quarter(1200, 0, 200, -1, 1, C.navy),
    ],
  },
  // Two halves, apart but in balance.
  'divorce-family': {
    ground: C.navy,
    draw: () => [
      halfV(500, 400, 300, -1, C.sea),
      halfV(700, 400, 300, 1, C.sky),
      circle(600, 400, 50, C.amber),
      quarter(0, 800, 200, 1, -1, C.deep),
    ],
  },
  // Two sides meeting at a point of resolution.
  'dispute-resolution': {
    ground: C.mist,
    draw: () => [
      tri([[0, 100], [0, 700], [500, 400]], C.navy),
      tri([[1200, 100], [1200, 700], [700, 400]], C.amber),
      circle(600, 400, 50, C.sea),
    ],
  },
  // Rings of growth — what passes from one generation to the next.
  'probate-estate-administration': {
    ground: C.navy,
    draw: () => [
      quarter(1200, 800, 800, -1, -1, C.teal),
      quarter(1200, 800, 600, -1, -1, C.navy),
      quarter(1200, 800, 400, -1, -1, C.sea),
      quarter(1200, 800, 200, -1, -1, C.navy),
      quarter(1200, 800, 100, -1, -1, C.amber),
    ],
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
      quarter(0, 800, 300, 1, -1, C.amber),
      quarter(1200, 800, 200, -1, -1, C.sea),
    ],
  },
  // Rising steps — working life and progression.
  'employment-law': {
    ground: C.navy,
    draw: () => [
      rect(200, 600, 200, 200, C.deep),
      rect(400, 500, 200, 300, C.teal),
      rect(600, 400, 200, 400, C.sea),
      rect(800, 300, 200, 500, C.sea),
      rect(1000, 200, 200, 600, C.amber),
      quarter(200, 0, 200, -1, 1, C.sky),
    ],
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
    ],
  },
  // Fields, hill and sun — farms, estates and rural land.
  agriculture: {
    ground: C.navy,
    draw: () => [
      circle(1000, 200, 100, C.amber),
      tri([[0, 600], [300, 300], [600, 600]], C.teal),
      rect(0, 600, 600, 200, C.sea),
      rect(600, 500, 600, 300, C.teal),
      rect(600, 600, 600, 100, C.sea),
    ],
  },
};

export const patternSlugs = Object.keys(compositions);

// animate: tag each shape so the page can build it in, in order.
export function patternSVG(slug, { animate = false, id = '' } = {}) {
  const comp = compositions[slug];
  if (!comp) throw new Error(`No composition for ${slug}`);
  const light = comp.ground === C.mist;
  let i = 0;
  const shapes = comp.draw().map((el) => {
    if (!animate || el.startsWith('<defs')) return el;
    return el.replace(/^<(\w+)/, (m, tag) => `<${tag} class="pt" style="--i:${i++}"`);
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"${animate ? ' aria-hidden="true" focusable="false"' : ''}>
<rect width="${W}" height="${H}" fill="${comp.ground}"/>
${grid(light)}
${id ? shapes.replace(/w-clip/g, `w-clip-${id}`) : shapes}
</svg>
`;
}
