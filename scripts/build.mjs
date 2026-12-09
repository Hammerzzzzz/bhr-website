// Static site build for Brewer Harding & Rowe.
// Zero dependencies: reads src/data/*.json and src/content/**/*.md,
// writes a complete static site to dist/.   Run: node scripts/build.mjs

import { readFile, writeFile, mkdir, readdir, cp, rm, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdown, parseFrontMatter, esc, slugify } from './lib/markdown.mjs';
import { patternSVG } from './lib/patterns.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(root, 'dist');
const json = async (p) => JSON.parse(await readFile(join(root, p), 'utf8'));
const exists = (p) => access(p).then(() => true, () => false);

const site = await json('src/data/site.json');
const services = await json('src/data/services.json');
const team = await json('src/data/team.json');
const testimonials = await json('src/data/testimonials.json');
const fees = await json('src/data/fees.json');
const BASE = (process.env.SITE_URL || site.url).replace(/\/$/, '');
const BUILD_ID = Date.now().toString(36);
const NOINDEX = process.env.NOINDEX === 'true'; // preview deploys: keep out of search engines

// ---------- derived data ----------
for (const p of team) {
  p.slug = slugify(p.name);
  p.url = `/people/${p.slug}/`;
  p.first = p.name.split(' ')[0];
  p.initials = p.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
  p.services = p.depts.map((d) => services.find((s) => s.slug === d)).filter(Boolean);
}
const byId = Object.fromEntries(team.map((p) => [p.id, p]));
for (const s of services) {
  s.url = `/services/${s.slug}/`;
  s.people = s.team.map((id) => byId[id]).filter(Boolean);
  s.partners = s.people.filter((p) => p.partner);
  s.leadText = (s.partners.length ? s.partners : s.people.slice(0, 1)).map((p) => p.name).join(' & ');
}
const svc = Object.fromEntries(services.map((s) => [s.slug, s]));
const officeBy = Object.fromEntries(site.offices.map((o) => [o.name, o]));
const tel = (n) => 'tel:' + n.replace(/\s+/g, '');
const fmtDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// ---------- news ----------
const newsDir = join(root, 'src/content/news');
const news = [];
for (const f of (await readdir(newsDir)).filter((f) => f.endsWith('.md'))) {
  const { data, body } = parseFrontMatter(await readFile(join(newsDir, f), 'utf8'));
  const md = markdown(body);
  news.push({ ...data, slug: f.replace(/\.md$/, ''), url: `/news/${f.replace(/\.md$/, '')}/`, html: md.html, author: byId[data.author], words: body.split(/\s+/).length });
}
news.sort((a, b) => b.date.localeCompare(a.date));
const newsCats = [...new Set(news.map((n) => n.service))];

const page = async (name) => {
  const { data, body } = parseFrontMatter(await readFile(join(root, 'src/content/pages', name + '.md'), 'utf8'));
  return { ...data, ...markdown(body, { headingIds: true }) };
};

// ---------- icons ----------
const icon = (name, cls = '') => {
  const p = {
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    quote: '<path d="M7 17c-2 0-3-1.5-3-4 0-3 2-6 5-7l.6 1.2C8 8 7.2 9.4 7 11h2v6zm9 0c-2 0-3-1.5-3-4 0-3 2-6 5-7l.6 1.2C17 8 16.2 9.4 16 11h2v6z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  }[name];
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
};

// ---------- components ----------
const photo = (p, size = 'Thumb', cls = '') =>
  `<span class="avatar ${cls}" data-initials="${esc(p.initials)}"><img src="/images/Experts/${p.id}_${size}.jpg" alt="${esc(p.name)}" loading="lazy" decoding="async" width="${size === 'Thumb' ? 240 : 600}" height="${size === 'Thumb' ? 240 : 720}"></span>`;

const pattern = (s, cls = '') => `<span class="pattern ${cls}"><img src="/patterns/${s.slug}.svg" alt="" loading="lazy" decoding="async"></span>`;

const eyebrow = (t, dark = false) => `<p class="eyebrow${dark ? ' eyebrow--dark' : ''}">${esc(t)}</p>`;

const btn = (href, label, kind = 'primary', extra = '') =>
  `<a class="btn btn--${kind}" href="${href}"${extra}>${label}</a>`;

const personCard = (p) => `
<a class="person reveal" href="${p.url}" data-depts="${p.depts.join(' ')}">
  ${photo(p)}
  <span class="person__body"><span class="person__name">${esc(p.name)}</span><span class="person__role">${esc(p.role)}${p.services[0] ? ' · ' + esc(p.services[0].short) : ''}</span><span class="person__office">${icon('pin')} ${esc(p.office)}</span></span>
</a>`;

const quoteCard = (q, by) => `<figure class="quote reveal">${icon('quote', 'quote__mark')}<blockquote>${esc(q)}</blockquote>${by ? `<figcaption>${esc(by)}</figcaption>` : ''}</figure>`;

const newsCard = (n) => `
<a class="news-card reveal" href="${n.url}" data-cat="${esc(n.service)}">
  <span class="news-card__meta"><span class="tag">${esc(n.service)}</span><time datetime="${n.date}">${fmtDate(n.date)}</time></span>
  <span class="news-card__title">${esc(n.title)}</span>
  <span class="news-card__summary">${esc(n.summary)}</span>
  <span class="news-card__by">${n.author ? photo(n.author, 'Thumb', 'avatar--xs') + esc(n.author.name) : ''}<span class="news-card__read">${Math.max(1, Math.round(n.words / 220))} min read ${icon('arrow')}</span></span>
</a>`;

const officeCard = (o) => {
  const people = team.filter((p) => p.office === o.name);
  const teams = [...new Set(people.flatMap((p) => p.services.map((s) => s.short)))];
  const q = encodeURIComponent(`Brewer Harding & Rowe, ${o.street}, ${o.town} ${o.postcode}`);
  return `
<article class="office reveal" id="${o.slug}">
  <div class="office__top"><h3>${esc(o.name)}</h3>${o.note ? `<span class="tag tag--light">${esc(o.note)}</span>` : ''}</div>
  <address>${esc(o.street)}<br>${esc(o.town)}, ${esc(o.county)}<br>${esc(o.postcode)}</address>
  <p class="office__hours">${icon('clock')} ${o.hours ? esc(o.hours) : 'Opening hours: [ADD OPENING HOURS]'}</p>
  ${teams.length ? `<p class="office__teams"><strong>${people.length} people</strong> · ${esc(teams.join(', '))}</p>` : ''}
  <div class="office__actions">
    ${btn(tel(o.phone), `${icon('phone')} ${esc(o.phone)}`, 'dark')}
    <a class="link-arrow" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Directions ${icon('arrow')}</a>
  </div>
</article>`;
};

const callbackForm = (selected = '', { heading = 'Talk to us about your requirements.', dark = true } = {}) => `
<section class="callback ${dark ? 'callback--dark' : ''}" id="callback" aria-labelledby="callback-title">
  <div class="callback__intro">
    <h2 id="callback-title">${esc(heading)}</h2>
    <p>Leave your details and the right specialist will call you back. Would you rather talk now? Call <a href="${tel(site.mainPhone)}">${esc(site.mainPhone)}</a> or email <a href="mailto:${site.email}">${esc(site.email)}</a>.</p>
    <ul class="ticks">
      <li>${icon('check')} A free initial discussion for many matters</li>
      <li>${icon('check')} Fixed fees wherever possible</li>
      <li>${icon('check')} Your enquiry is handled in confidence</li>
    </ul>
  </div>
  <form class="form" data-callback data-endpoint="${esc(site.formEndpoint || '')}" data-email="${esc(site.email)}" novalidate>
    <div class="form__grid">
      <label>Your name<input name="name" autocomplete="name" required></label>
      <label>Phone number<input name="phone" type="tel" autocomplete="tel" required></label>
      <label><span>Email <span class="opt">(optional)</span></span><input name="email" type="email" autocomplete="email"></label>
      <label>Preferred office<select name="office">${site.offices.map((o) => `<option>${esc(o.name)}</option>`).join('')}<option>No preference</option></select></label>
      <label class="span-2">I need help with<select name="area">${services.map((s) => `<option value="${esc(s.title)}"${s.slug === selected ? ' selected' : ''}>${esc(s.title)}</option>`).join('')}<option value="Farming & rural land"${selected === 'agriculture' ? ' selected' : ''}>Farming &amp; rural land</option><option value="Something else">Something else</option></select></label>
      <label><span>Preferred day <span class="opt">(Mon–Fri)</span></span><input name="day" type="date" data-weekday></label>
      <label>Preferred time<select name="slot"><option>Any time</option><option>9am – 11am</option><option>11am – 1pm</option><option>1pm – 3pm</option><option>3pm – 5pm</option></select></label>
      <label class="span-2"><span>Brief details of your enquiry <span class="opt">(optional)</span></span><textarea name="message" rows="3"></textarea></label>
      <label class="hp" aria-hidden="true">Leave blank<input name="company" tabindex="-1" autocomplete="off"></label>
      <label class="check span-2"><input type="checkbox" name="consent" required><span>I agree to Brewer Harding &amp; Rowe contacting me about my enquiry, as set out in the <a href="/privacy/">Privacy notice</a>.</span></label>
    </div>
    <button class="btn btn--primary btn--block" type="submit">Request a callback ${icon('arrow')}</button>
    <p class="form__status" role="status" aria-live="polite"></p>
  </form>
</section>`;

const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${[{ t: 'Home', u: '/' }, ...items]
  .map((c, i, a) => (i === a.length - 1 ? `<li aria-current="page">${esc(c.t)}</li>` : `<li><a href="${c.u}">${esc(c.t)}</a></li>`))
  .join('')}</ol></nav>`;

const pageHero = ({ eyebrowText, title, lede, crumbsItems = [], aside = '', cls = '' }) => `
<header class="page-hero ${cls}">
  <div class="page-hero__inner">
    <div class="page-hero__text rise">
      ${crumbs(crumbsItems)}
      ${eyebrowText ? eyebrow(eyebrowText, true) : ''}
      <h1>${title}</h1>
      ${lede ? `<p class="lede">${esc(lede)}</p>` : ''}
    </div>
    ${aside}
  </div>
</header>`;

const R = site.reviews;
const reviewsBand = ({ dark = false, compact = false } = {}) => `
<section class="reviews${dark ? ' reviews--dark' : ''}${compact ? ' reviews--compact' : ''}" aria-labelledby="reviews-title-${compact ? 'c' : 'f'}">
  <div class="reviews__head">
    <div>${eyebrow('Independent client reviews', dark)}<h2 id="reviews-title-${compact ? 'c' : 'f'}">Rated by our clients on ${esc(R.source)}</h2></div>
    <a class="link-arrow" href="${R.url}" target="_blank" rel="noopener">Read all reviews on ${esc(R.source)} ${icon('arrow')}</a>
  </div>
  <div class="reviews__scores">${R.scores.map((x) => `<div class="score"><span class="score__value">${esc(x.value)}</span><span class="score__label">${esc(x.label)}</span></div>`).join('')}</div>
  ${R.widget ? `<div class="reviews__widget">${R.widget}</div>` : `<div class="reviews__quotes">${R.quotes.slice(0, compact ? 3 : 6).map((x) => `<figure class="rquote"><span class="stars" aria-label="Five star review">★★★★★</span><blockquote>${esc(x.q)}</blockquote><figcaption>${esc(x.by)} · ${esc(x.date)}</figcaption></figure>`).join('')}</div>`}
  <p class="reviews__note">Scores from ${esc(R.source)}, as at ${esc(R.asAt)}.</p>
</section>`;

const faqLinks = (t) => esc(t)
  .replace('instant quote calculator', '<a href="/conveyancing-quote/">instant quote calculator</a>')
  .replace('full price guide', '<a href="/costs/conveyancing/">full price guide</a>')
  .replace('step-by-step guide', '<a href="/someone-has-died/">step-by-step guide</a>')
  .replace('farming and rural land page', '<a href="/agriculture/">farming and rural land page</a>');
const faqBlock = (items) => `<section class="faq reveal" aria-labelledby="faq-title"><h2 id="faq-title">Common questions</h2>${items.map((f, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(f.q)}${icon('chev')}</summary><p>${faqLinks(f.a)}</p></details>`).join('')}</section>`;
const faqLd = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });

const quickExit = () => `<div class="exit" data-exit><a class="exit__btn" href="https://www.bbc.co.uk/weather" rel="noreferrer">${icon('close')} Leave this site quickly</a><p class="exit__tip">Or press <kbd>Esc</kbd>. To hide your visit, use private browsing or clear your history.</p></div>`;

// For you / For your business
const forYou = ['conveyancing-property', 'wills-trusts', 'divorce-family', 'probate-estate-administration', 'dispute-resolution', 'medical-negligence', 'employment-law'];
const bizLinks = [
  ['/services/business-law/', 'Business law', 'Buying and selling businesses, contracts and structures'],
  ['/services/business-law/#commercial-conveyancing', 'Commercial property', 'Buying, selling and letting business premises'],
  ['/services/employment-law/', 'Employment law for employers', 'Contracts, grievances and the 2025 reforms'],
  ['/agriculture/', 'Farming & rural land', 'Farms, estates, renewables and succession'],
  ['/services/dispute-resolution/', 'Business disputes', 'Contract and property disputes, resolved practically'],
];

// ---------- layout ----------
const nav = () => `
<a class="skip" href="#main">Skip to content</a>
<div class="utility"><div class="wrap utility__inner">
  <span>${esc(site.tagline)}</span>
  <span class="utility__phones">${site.offices.map((o) => `<a href="${tel(o.phone)}">${esc(o.name)} <strong>${esc(o.phone)}</strong></a>`).join('')}</span>
</div></div>
<header class="site-header" data-header>
  <div class="wrap"><div class="navbar">
    <a class="brand" href="/">
      <img class="brand__logo" src="/images/logo-header.svg" alt="Brewer Harding &amp; Rowe Solicitors — home" width="70" height="62">
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-nav-toggle><span class="sr">Menu</span>${icon('menu', 'i-open')}${icon('close', 'i-close')}</button>
    <nav id="site-nav" class="nav" aria-label="Main">
      <ul class="nav__list">
        <li class="has-menu"><a href="/services/" aria-haspopup="true">Services ${icon('chev')}</a>
          <div class="mega mega--split"><div class="mega__cols">
            <div><p class="mega__label">For you</p>${forYou.map((k) => `<a href="${svc[k].url}"><strong>${esc(svc[k].title)}</strong><span>${esc(svc[k].strap)}</span></a>`).join('')}</div>
            <div><p class="mega__label">For your business</p>${bizLinks.map(([u, t, d]) => `<a href="${u}"><strong>${esc(t)}</strong><span>${esc(d)}</span></a>`).join('')}
              <div class="mega__tools"><a href="/conveyancing-quote/"><strong>Instant conveyancing quote</strong><span>An itemised estimate in under a minute</span></a><a href="/someone-has-died/"><strong>When someone has died</strong><span>First steps, in order</span></a></div>
            </div>
          </div></div>
        </li>
        <li><a href="/people/">People</a></li>
        <li><a href="/offices/">Offices</a></li>
        <li class="has-menu"><a href="/about/" aria-haspopup="true">About ${icon('chev')}</a>
          <div class="mega mega--small"><div class="mega__grid mega__grid--1">
            <a href="/about/"><strong>Our firm</strong><span>200+ years in North Devon</span></a>
            <a href="/accreditation/"><strong>Accreditation</strong><span>Lexcel, CQS, STEP and more</span></a>
            <a href="/testimonials/"><strong>Testimonials</strong><span>What our clients say</span></a>
            <a href="/community/"><strong>Community</strong><span>Our social responsibility</span></a>
            <a href="/careers/"><strong>Careers</strong><span>Join our growing team</span></a>
          </div></div>
        </li>
        <li><a href="/news/">Insights</a></li>
        <li><a href="/contact/">Contact</a></li>
      </ul>
      <a class="btn btn--primary btn--sm" href="#callback" data-cta>Request a callback</a>
    </nav>
  </div></div>
</header>`;

const footer = () => `
<footer class="site-footer">
  <div class="wrap">
    <div class="footer__cta reveal">
      <div><h2>Need legal advice? We’re here to help.</h2><p>Speak to a specialist at your nearest office.</p></div>
      <div class="footer__phones">${site.offices.map((o) => `<a href="${tel(o.phone)}"><span>${esc(o.name)}</span><strong>${esc(o.phone)}</strong></a>`).join('')}</div>
    </div>
    <div class="footer__cols">
      <div class="footer__brand">
        <img class="footer__logo" src="/images/footer-logo.svg" alt="Brewer Harding &amp; Rowe Solicitors" width="80" height="96" loading="lazy">
        <p>${site.offices.map((o) => `${esc(o.name)}: ${esc(o.street)}, ${esc(o.postcode)}`).join('<br>')}</p>
        <p><a href="mailto:${site.email}">${icon('mail')} ${esc(site.email)}</a></p>
        <p class="social"><a href="${site.social.facebook}" target="_blank" rel="noopener">Facebook</a> · <a href="${site.social.linkedin}" target="_blank" rel="noopener">LinkedIn</a></p>
      </div>
      <div><h3>Services</h3><ul>${services.map((s) => `<li><a href="${s.url}">${esc(s.title)}</a></li>`).join('')}<li><a href="/agriculture/">Farming &amp; rural land</a></li></ul></div>
      <div><h3>Firm</h3><ul>
        <li><a href="/about/">About us</a></li><li><a href="/people/">Our people</a></li><li><a href="/offices/">Offices</a></li><li><a href="/news/">Insights</a></li><li><a href="/testimonials/">Testimonials</a></li><li><a href="/community/">Community</a></li><li><a href="/careers/">Careers</a></li></ul></div>
      <div><h3>Information</h3><ul>
        <li><a href="/accreditation/">Accreditation</a></li><li><a href="/policies/">Regulation &amp; complaints</a></li><li><a href="/privacy/">Privacy notice</a></li><li><a href="/terms/">Website terms</a></li>
        <li><a href="/conveyancing-quote/">Instant conveyancing quote</a></li><li><a href="/someone-has-died/">When someone has died</a></li><li><a href="/costs/conveyancing/">Conveyancing costs</a></li><li><a href="/costs/probate/">Probate costs</a></li><li><a href="/costs/employment/">Employment costs</a></li></ul></div>
    </div>
    <div class="footer__legal">
      <p>Brewer Harding &amp; Rowe is the trading name of ${esc(site.legalName)}, a Limited Liability Partnership registered in England &amp; Wales (No. ${site.registration.llp}). Registered office: ${esc(site.registration.registeredOffice)}. Authorised and regulated by the Solicitors Regulation Authority (SRA No. ${site.registration.sra}). VAT reg. ${site.registration.vat}. The term “Partner” denotes a member of the LLP.</p>
      <div class="sra-badge"><!-- Start of SRA Digital Badge code --><div style="max-width:200px;max-height:120px;margin:0 auto;"><div style="position:relative;padding-bottom:59.1%;height:auto;overflow:hidden;"><iframe title="SRA digital badge" frameborder="0" scrolling="no" allowTransparency="true" src="https://cdn.yoshki.com/iframe/55849r.html" style="border:0px;margin:0px;padding:0px;background-color:transparent;top:0px;left:0px;width:100%;height:100%;position:absolute;"></iframe></div></div><!-- End of SRA Digital Badge code --></div>
    </div>
  </div>
</footer>
<div class="callbar" data-callbar>
  <a href="${tel(site.mainPhone)}">${icon('phone')} Call us</a>
  <a href="#callback" class="callbar__primary">Request a callback</a>
</div>`;

const ldOrg = () => ({
  '@context': 'https://schema.org',
  '@type': 'LegalService',
  name: site.legalName,
  url: BASE,
  email: site.email,
  telephone: site.mainPhone,
  sameAs: Object.values(site.social),
  department: site.offices.map((o) => ({
    '@type': 'LegalService',
    name: `${site.name} — ${o.name}`,
    telephone: o.phone,
    address: { '@type': 'PostalAddress', streetAddress: o.street, addressLocality: o.town, addressRegion: o.county, postalCode: o.postcode, addressCountry: 'GB' },
  })),
});

const layout = ({ title, description, path, body, ld = [], bodyClass = '' }) => `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${NOINDEX ? '<meta name="robots" content="noindex, nofollow">\n' : ''}
<link rel="canonical" href="${BASE}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${BASE}${path}">
<meta name="theme-color" content="#003966">
<link rel="icon" type="image/png" sizes="32x32" href="/images/favicon/favicon-32x32.png">
<link rel="apple-touch-icon" href="/images/favicon/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fira+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/main.css?v=${BUILD_ID}">
${[ldOrg(), ...ld].map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n')}
</head>
<body class="${bodyClass}">
${nav()}
<main id="main">
${body}
</main>
${footer()}
<script src="/assets/js/main.js?v=${BUILD_ID}" defer></script>
</body>
</html>`;


// ---------- pages ----------
const out = [];
const emit = (path, html) => out.push({ path, html });

// HOME
{
  const heroServices = ['conveyancing-property', 'wills-trusts', 'divorce-family', 'business-law'].map((k) => svc[k]);
  const partners = team.filter((p) => p.partner);
  const body = `
<section class="hero">
  <div class="hero__inner hero__inner--type">
    <div class="hero__text rise">
      <p class="pill"><span class="pulse" aria-hidden="true"></span>Solicitors in Barnstaple, Bideford &amp; Braunton</p>
      <h1>Clear, practical legal advice when you’re
        <span class="rotator" aria-hidden="true"><span class="rotator__track">${[...heroServices, heroServices[0]].map((s) => `<span>${esc(s.hook)}.</span>`).join('')}</span></span>
        <span class="sr">moving home, making a Will, separating or growing a business.</span>
      </h1>
    </div>
    <div class="hero__row">
      <div class="hero__intro rise">
        <p class="lede">Our 72 people across three North Devon offices give straightforward advice to local families, farms and businesses, with fixed fees agreed at the outset wherever possible.</p>
        <div class="actions">${btn('#callback', `Request a callback ${icon('arrow')}`)}${btn(tel(site.mainPhone), `${icon('phone')} Call ${site.mainPhone}`, 'ghost')}</div>
      </div>
      <div class="quick rise" data-quick>
        <div class="quick__tabs" role="tablist" aria-label="Who needs help?">
          <button role="tab" id="qt-you" aria-controls="qp-you" aria-selected="true" type="button">For me</button>
          <button role="tab" id="qt-biz" aria-controls="qp-biz" aria-selected="false" tabindex="-1" type="button">For my business</button>
        </div>
        <ul role="tabpanel" id="qp-you" aria-labelledby="qt-you">${[
          ['/conveyancing-quote/', 'Buying or selling a property'], ['/services/wills-trusts/', 'Making a Will or Lasting Power of Attorney'],
          ['/services/divorce-family/', 'Separation or divorce'], ['/someone-has-died/', 'Someone has died'],
          ['/services/dispute-resolution/', 'Resolving a dispute'], ['/services/medical-negligence/', 'A medical negligence claim'],
          ['/services/employment-law/', 'A problem at work'], ['/costs/conveyancing/', 'Checking our prices'],
        ].map(([u, l]) => `<li><a href="${u}">${esc(l)}${icon('arrow')}</a></li>`).join('')}</ul>
        <ul role="tabpanel" id="qp-biz" aria-labelledby="qt-biz" hidden>${[
          ['/services/business-law/', 'Buying or selling a business'], ['/services/business-law/#commercial-conveyancing', 'Commercial property'],
          ['/services/employment-law/', 'Employment advice for employers'], ['/agriculture/', 'Farms, estates & rural land'],
          ['/services/business-law/#company-and-business-law', 'Contracts & partnership agreements'], ['/agriculture/#succession-planning-and-inheritance-tax', 'Succession planning'],
          ['/agriculture/#renewable-energy', 'Renewable energy & land deals'], ['/services/dispute-resolution/', 'A business dispute'],
        ].map(([u, l]) => `<li><a href="${u}">${esc(l)}${icon('arrow')}</a></li>`).join('')}</ul>
      </div>
    </div>
    <ul class="proof">
      <li><a class="proof__item" href="/about/"><svg class="proof__glyph" viewBox="0 0 40 40" aria-hidden="true"><path d="M0,40 L0,0 A40,40 0 0 1 40,40 Z" fill="#86C3B9"/><circle cx="30" cy="10" r="10" fill="#29ABE2"/></svg><span class="proof__big">Since the 1700s</span><span class="proof__text">Founded in Combe Martin and trusted by local families for generations.</span><span class="proof__link">Our history ${icon('arrow')}</span></a></li>
      <li><a class="proof__item" href="/offices/"><svg class="proof__glyph" viewBox="0 0 40 40" aria-hidden="true"><path d="M0,40 L20,20 L40,40 Z" fill="#FAAF40"/><rect x="0" y="0" width="20" height="20" fill="#86C3B9"/></svg><span class="proof__big">3 offices, 72 people</span><span class="proof__text">Barnstaple, Bideford and Braunton — always a specialist close by.</span><span class="proof__link">Find your office ${icon('arrow')}</span></a></li>
      <li><a class="proof__item" href="/costs/conveyancing/"><svg class="proof__glyph" viewBox="0 0 40 40" aria-hidden="true"><rect x="0" y="20" width="20" height="20" fill="#86C3B9"/><rect x="20" y="0" width="20" height="40" fill="#FAAF40"/></svg><span class="proof__big">Published prices</span><span class="proof__text">Clear fees for conveyancing, probate and employment matters, with fixed fees wherever possible.</span><span class="proof__link">See our prices ${icon('arrow')}</span></a></li>
      <li><a class="proof__item" href="/accreditation/"><svg class="proof__glyph" viewBox="0 0 40 40" aria-hidden="true"><path d="M20,0 A20,20 0 0 0 20,40 Z" fill="#86C3B9"/><path d="M20,0 A20,20 0 0 1 20,40 Z" fill="#29ABE2"/></svg><span class="proof__big">Independently accredited</span><span class="proof__text">Lexcel, Conveyancing Quality Scheme, Family Law Quality Scheme and STEP.</span><span class="proof__link">Our accreditations ${icon('arrow')}</span></a></li>
    </ul>
  </div>
</section>

<div class="marquee" aria-label="Accreditations"><div class="marquee__track">${[...site.accreditations, ...site.accreditations].map((a, i) => `<span${i >= site.accreditations.length ? ' aria-hidden="true"' : ''}>${esc(a.name)}</span>`).join('')}</div></div>

<section class="section wrap" id="finder" aria-labelledby="finder-title">
  <div class="section__head reveal">
    <div>${eyebrow('Our services')}<h2 id="finder-title">Explore how we can help</h2></div>
    <p>Choose an area of law to see what’s involved, who you’ll work with and how to take the next step.</p>
  </div>
  <div class="finder" data-finder>
    <div class="finder__tabs" role="tablist" aria-label="Areas of law">
      ${services.map((s, i) => `<button class="finder__tab" role="tab" id="tab-${s.slug}" aria-controls="panel-${s.slug}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-key="${s.slug}"><span>${esc(s.group)}</span><strong>${esc(s.title)}</strong></button>`).join('')}
    </div>
    <div class="finder__panels">
      ${services.map((s, i) => `
      <div class="finder__panel" role="tabpanel" id="panel-${s.slug}" aria-labelledby="tab-${s.slug}"${i ? ' hidden' : ''}>
        ${pattern(s, 'finder__img')}
        <div class="finder__body">
          <p class="eyebrow eyebrow--dark">${esc(s.group)}</p>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.lede)}</p>
          <ul class="cols">${s.list.slice(0, 6).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <p class="note"><strong>Good to know</strong> ${esc(s.highlight)}</p>
          <div class="finder__foot">
            <span class="faces">${s.people.slice(0, 4).map((p) => photo(p, 'Thumb', 'avatar--sm')).join('')}<span>Led by <strong>${esc(s.leadText)}</strong></span></span>
            <span class="actions">${btn(s.url, `${esc(s.cta)} ${icon('arrow')}`)}</span>
          </div>
        </div>
      </div>`).join('')}
    </div>
  </div>
</section>

<section class="band band--tint"><div class="wrap section">
  <div class="split">
    <div class="reveal">${eyebrow('Why Brewer Harding & Rowe')}<h2>Rooted in North Devon for more than 200 years.</h2>
      <p class="muted">Richard Harding founded the firm in Combe Martin at the end of the 18th century. Through the Stallard years and the mergers that brought Brewers and Triggs Read &amp; Dart into the firm, one thing hasn’t changed: practical solutions and clear advice, whether you’re a long-standing local family or a new client.</p>
      ${btn('/about/', `Our story ${icon('arrow')}`, 'text')}
    </div>
    <div class="bento">
      <div class="bento__item reveal"><span class="big" data-count="72">72</span><p>people across Barnstaple, Bideford and Braunton — so there’s always someone local.</p></div>
      <div class="bento__item reveal"><span class="big">Fixed</span><p>fees for residential conveyancing and Wills, and fixed fee probate. <a href="/costs/conveyancing/">See our prices</a>.</p></div>
      <div class="bento__item reveal"><span class="big" data-count="8">8</span><p>specialist areas of law, from home moves and family matters to farms and businesses.</p></div>
      <div class="bento__item bento__item--dark reveal"><span class="big big--sm">BHR Family Protect</span><p>Combine a Will with a Lasting Power of Attorney and/or a Trust, for less.</p><a class="link-arrow" href="/services/wills-trusts/">Find out more ${icon('arrow')}</a></div>
    </div>
  </div>
</div></section>

<section class="section wrap">
  <h2 class="reveal">What happens when you get in touch</h2>
  <ol class="steps">
    <li class="reveal"><span>01</span><strong>Tell us what you need</strong><p>Call your nearest office or request a callback online — it takes under a minute.</p></li>
    <li class="reveal"><span>02</span><strong>Speak to a specialist</strong><p>We put you in touch with the right person in the right team.</p></li>
    <li class="reveal"><span>03</span><strong>Know the cost</strong><p>We explain our fees before any work begins, with a fixed fee wherever possible.</p></li>
    <li class="reveal"><span>04</span><strong>We see it through</strong><p>You’ll get regular updates in plain English until your matter is complete.</p></li>
  </ol>
</section>

<section class="band band--dark"><div class="wrap section">
  <div class="section__head reveal"><div>${eyebrow('Our partners', true)}<h2>The partners leading our teams</h2></div>${btn('/people/', `Meet all ${team.length} of our team ${icon('arrow')}`, 'ghost')}</div>
  <div class="people-grid people-grid--dark">${partners.map(personCard).join('')}</div>
</div></section>

<div class="wrap section">${reviewsBand()}</div>

<section class="band band--tint"><div class="wrap section">
  <div class="section__head reveal"><div>${eyebrow('Insights')}<h2>Latest from our lawyers</h2></div>${btn('/news/', `All articles ${icon('arrow')}`, 'text')}</div>
  <div class="news-grid">${news.slice(0, 3).map(newsCard).join('')}</div>
</div></section>

<section class="section wrap" id="offices">
  <div class="section__head reveal"><div>${eyebrow('Find us')}<h2>Three offices. One firm.</h2></div></div>
  <div class="offices">${site.offices.map(officeCard).join('')}</div>
</section>

<div class="wrap section section--tight">${callbackForm()}</div>`;
  emit('/', layout({ title: 'Brewer Harding & Rowe Solicitors | Barnstaple, Bideford & Braunton, North Devon', description: 'North Devon solicitors since the 18th century. Conveyancing, Wills, probate, family, disputes, medical negligence, employment and business law from offices in Barnstaple, Bideford and Braunton.', path: '/', body, bodyClass: 'home' }));
}

// SERVICES INDEX
emit('/services/', layout({
  title: 'Legal services | Brewer Harding & Rowe Solicitors',
  description: 'Personal, business and agricultural legal services from North Devon solicitors Brewer Harding & Rowe.',
  path: '/services/',
  body: `${pageHero({ eyebrowText: 'Services', title: 'How we can help', lede: 'Experience and expertise across personal, business and agricultural law — so the right person deals with your case.', crumbsItems: [{ t: 'Services' }] })}
  <section class="section wrap">
  <div class="section__head reveal"><div>${eyebrow('For you')}<h2>Personal legal services</h2></div></div>
  <div class="service-grid">${forYou.map((k) => svc[k]).map((s) => `
    <a class="service-card reveal" href="${s.url}">${pattern(s, 'service-card__img')}
      <span class="service-card__body"><span class="eyebrow">${esc(s.group)}</span><strong>${esc(s.title)}</strong><span>${esc(s.strap)}</span><span class="link-arrow">Learn more ${icon('arrow')}</span></span></a>`).join('')}</div>
  <div class="section__head reveal" style="margin-top:80px"><div>${eyebrow('For your business')}<h2>Business &amp; rural services</h2></div></div>
  <div class="service-grid">${[svc['business-law'], svc['employment-law'], svc['dispute-resolution']].map((s) => `
    <a class="service-card reveal" href="${s.url}">${pattern(s, 'service-card__img')}<span class="service-card__body"><span class="eyebrow">For business</span><strong>${esc(s.title)}</strong><span>${esc(s.strap)}</span><span class="link-arrow">Learn more ${icon('arrow')}</span></span></a>`).join('')}
    <a class="service-card reveal" href="/agriculture/"><span class="pattern service-card__img"><img src="/patterns/agriculture.svg" alt="" loading="lazy"></span><span class="service-card__body"><span class="eyebrow">For business</span><strong>Farming &amp; rural land</strong><span>Farm and land sales, renewables, diversification and succession</span><span class="link-arrow">Learn more ${icon('arrow')}</span></span></a>
  </div></section>
  <div class="wrap section section--tight">${callbackForm()}</div>`,
}));

// SERVICE PAGES
for (const s of services) {
  const costs = s.costGuide ? `/costs/${s.costGuide}/` : null;
  const related = services.filter((x) => x !== s && x.group === s.group).concat(services.filter((x) => x !== s && x.group !== s.group)).slice(0, 3);
  const body = `
${pageHero({
  eyebrowText: s.group, title: esc(s.title), lede: s.strap, crumbsItems: [{ t: 'Services', u: '/services/' }, { t: s.title }], cls: 'page-hero--service',
  aside: `<div class="svc-card rise"><div class="svc-card__art">${patternSVG(s.slug, { animate: true, id: 'hero' })}</div><div class="svc-card__body"><span class="eyebrow eyebrow--dark">${esc(s.offer)}</span><p>${esc(s.highlight)}</p>${btn(s.slug === 'conveyancing-property' ? '/conveyancing-quote/' : '#callback', `${esc(s.cta)} ${icon('arrow')}`)}</div></div>`,
})}
<div class="wrap section with-aside">
  <article class="prose-wrap">
    <p class="intro reveal">${esc(s.lede)}</p>
    <div class="help reveal"><h2>We can help with</h2><ul class="checklist">${s.list.map((t) => `<li>${icon('check')}${esc(t)}</li>`).join('')}</ul></div>
    <div class="prose">${s.sections.map((x) => `<section class="reveal" id="${slugify(x.h)}"><h2>${esc(x.h)}</h2>${x.p.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`).join('')}</div>
    ${s.results ? `<div class="results reveal"><h2>Recent case wins</h2><ul>${s.results.map((r) => `<li>${icon('shield')}<span>${esc(r)}</span></li>`).join('')}</ul></div>` : ''}
    ${s.faqs ? faqBlock(s.faqs) : ''}
    ${costs || s.download || s.slug === 'probate-estate-administration' ? `<div class="resources reveal">${s.slug === 'conveyancing-property' ? `<a class="resource resource--accent" href="/conveyancing-quote/">${icon('doc')}<span><strong>Get an instant conveyancing quote</strong><span>An itemised estimate in under a minute</span></span>${icon('arrow')}</a>` : ''}${s.slug === 'probate-estate-administration' ? `<a class="resource resource--accent" href="/someone-has-died/">${icon('doc')}<span><strong>When someone has died: first steps</strong><span>What to do, in order</span></span>${icon('arrow')}</a>` : ''}${costs ? `<a class="resource" href="${costs}">${icon('doc')}<span><strong>Costs &amp; services information</strong><span>Our prices, what’s included and typical timescales</span></span>${icon('arrow')}</a>` : ''}${s.download ? `<a class="resource" href="/${s.download.file}" target="_blank" rel="noopener">${icon('doc')}<span><strong>${esc(s.download.label)}</strong><span>PDF guide</span></span>${icon('arrow')}</a>` : ''}</div>` : ''}
  </article>
  <aside class="aside">
    <div class="aside__card">
      <p class="eyebrow eyebrow--dark">Talk to the team</p>
      <p class="aside__lead">Led by <strong>${esc(s.leadText)}</strong></p>
      <div class="faces faces--lg">${s.people.slice(0, 5).map((p) => photo(p, 'Thumb', 'avatar--sm')).join('')}</div>
      ${btn('#callback', `${esc(s.cta)} ${icon('arrow')}`, 'primary', ' data-block')}
      ${btn(tel(s.partners[0] ? s.partners[0].tel : site.mainPhone), `${icon('phone')} ${esc(s.partners[0] ? s.partners[0].tel : site.mainPhone)}`, 'ghost-dark', ' data-block')}
      <p class="aside__small">Or call your nearest office: ${site.offices.map((o) => `<a href="${tel(o.phone)}">${esc(o.name)}</a>`).join(' · ')}</p>
    </div>
    <a class="aside__rating" href="${R.url}" target="_blank" rel="noopener"><span class="stars" aria-hidden="true">★★★★★</span><strong>${esc(R.scores[1].value)}</strong> of clients would recommend us<span>on ${esc(R.source)} ${icon('arrow')}</span></a>
  </aside>
</div>

<section class="band band--tint"><div class="wrap section">
  <div class="section__head reveal"><div>${eyebrow('Your team')}<h2>Meet the ${esc(s.short.toLowerCase())} team</h2></div></div>
  <div class="people-grid">${s.people.map(personCard).join('')}</div>
</div></section>

${s.testimonials.length ? `<section class="section wrap"><div class="section__head reveal"><div>${eyebrow('Our clients say')}<h2>In their words</h2></div></div><div class="quotes">${s.testimonials.map((q) => quoteCard(q, `${s.title} client`)).join('')}</div></section>` : ''}

<div class="wrap section section--tight">${callbackForm(s.slug, { heading: `Talk to our ${s.short.toLowerCase()} team.` })}</div>
${s.slug === 'divorce-family' ? quickExit() : ''}

<section class="section wrap"><h2 class="reveal">Related services</h2><div class="service-grid service-grid--3">${related.map((r) => `<a class="service-card reveal" href="${r.url}">${pattern(r, 'service-card__img')}<span class="service-card__body"><span class="eyebrow">${esc(r.group)}</span><strong>${esc(r.title)}</strong><span class="link-arrow">Learn more ${icon('arrow')}</span></span></a>`).join('')}</div></section>`;
  emit(s.url, layout({
    title: `${s.title} Solicitors in North Devon | Brewer Harding & Rowe`,
    description: `${s.strap}. ${s.highlight}`,
    path: s.url, body,
    ld: [{ '@context': 'https://schema.org', '@type': 'Service', name: s.title, provider: { '@type': 'LegalService', name: site.legalName }, areaServed: 'North Devon', description: s.lede }, ...(s.faqs ? [faqLd(s.faqs)] : [])],
  }));
}

// PEOPLE INDEX
emit('/people/', layout({
  title: 'Our people | Brewer Harding & Rowe Solicitors',
  description: `Meet the ${team.length} solicitors, conveyancers and legal professionals at Brewer Harding & Rowe in Barnstaple, Bideford and Braunton.`,
  path: '/people/',
  body: `${pageHero({ eyebrowText: 'Our people', title: 'Find an expert', lede: 'Experienced local lawyers who explain things clearly and see your matter through. Filter by area of law or office.', crumbsItems: [{ t: 'People' }] })}
  <section class="section wrap" data-filter-scope>
    <div class="filters" role="group" aria-label="Filter by area of law">
      <button class="chip" aria-pressed="true" data-filter="*">Everyone <span>${team.length}</span></button>
      ${services.map((s) => `<button class="chip" aria-pressed="false" data-filter="${s.slug}">${esc(s.short)} <span>${team.filter((p) => p.depts.includes(s.slug)).length}</span></button>`).join('')}
    </div>
    <div class="filters filters--sub" role="group" aria-label="Filter by office">
      <button class="chip chip--sm" aria-pressed="true" data-office="*">All offices</button>
      ${site.offices.map((o) => `<button class="chip chip--sm" aria-pressed="false" data-office="${o.name}">${esc(o.name)}</button>`).join('')}
    </div>
    <div class="people-grid" data-filter-list>${team.map((p) => personCard(p).replace('class="person reveal"', `class="person reveal" data-office="${p.office}"`)).join('')}</div>
    <p class="empty" data-empty hidden>No one matches that combination — try another office.</p>
  </section>`,
}));

// PERSON PAGES
for (const p of team) {
  const colleagues = team.filter((x) => x !== p && x.depts.some((d) => p.depts.includes(d))).slice(0, 4);
  const office = officeBy[p.office];
  const body = `
<header class="page-hero page-hero--person"><div class="page-hero__inner">
  <div class="page-hero__text rise">
    ${crumbs([{ t: 'People', u: '/people/' }, { t: p.name }])}
    ${eyebrow(p.role, true)}
    <h1>${esc(p.name)}</h1>
    <p class="tags">${p.services.map((s) => `<a class="tag tag--light" href="${s.url}">${esc(s.title)}</a>`).join('')}<span class="tag tag--light">${icon('pin')} ${esc(p.office)} office</span></p>
    <div class="actions">${btn(tel(p.tel), `${icon('phone')} ${esc(p.tel)}`)}${btn(`mailto:${p.email || site.email}?subject=${encodeURIComponent('For the attention of ' + p.name)}`, `${icon('mail')} Email ${esc(p.first)}`, 'ghost')}</div>
  </div>
  <div class="profile-photo rise">${photo(p, 'Profile', 'avatar--profile')}</div>
</div></header>
<div class="wrap section with-aside">
  <article class="prose">
    ${p.bio.map((t) => `<p class="reveal">${esc(t)}</p>`).join('')}
    ${p.list ? `<ul class="checklist reveal">${p.list.map((t) => `<li>${icon('check')}${esc(t)}</li>`).join('')}</ul>` : ''}
    ${(p.bio2 || []).map((t) => `<p class="reveal">${esc(t)}</p>`).join('')}
    ${p.quotes && p.quotes.length ? `<h2 class="reveal">What clients say about ${esc(p.first)}</h2><div class="quotes quotes--stack">${p.quotes.map((q) => quoteCard(q)).join('')}</div>` : ''}
  </article>
  <aside class="aside"><div class="aside__card">
    <p class="eyebrow eyebrow--dark">Contact ${esc(p.first)}</p>
    <dl class="kv"><dt>Direct line</dt><dd><a href="${tel(p.tel)}">${esc(p.tel)}</a></dd><dt>Office</dt><dd>${office ? `${esc(office.street)}, ${esc(office.town)} ${esc(office.postcode)}` : esc(p.office)}</dd><dt>Email</dt><dd><a href="mailto:${p.email || site.email}">${esc(p.email || site.email)}</a></dd></dl>
    ${btn('#callback', `Request a callback ${icon('arrow')}`, 'primary', ' data-block')}
  </div></aside>
</div>
${colleagues.length ? `<section class="band band--tint"><div class="wrap section"><h2 class="reveal">Colleagues in the same team</h2><div class="people-grid">${colleagues.map(personCard).join('')}</div></div></section>` : ''}
<div class="wrap section section--tight">${callbackForm(p.depts[0] || '', { heading: `Speak to ${p.first} or the team.` })}</div>`;
  emit(p.url, layout({
    title: `${p.name}, ${p.role} | Brewer Harding & Rowe Solicitors`,
    description: `${p.name} is a ${p.role}${p.services[0] ? ' in ' + p.services.map((s) => s.title).join(' and ') : ''} at Brewer Harding & Rowe's ${p.office} office.`,
    path: p.url, body,
    ld: [{ '@context': 'https://schema.org', '@type': 'Person', name: p.name, jobTitle: p.role, telephone: p.tel, worksFor: { '@type': 'LegalService', name: site.legalName }, image: `${BASE}/images/Experts/${p.id}_Profile.jpg` }],
  }));
}

// OFFICES
emit('/offices/', layout({
  title: 'Our offices | Barnstaple, Bideford & Braunton | Brewer Harding & Rowe',
  description: 'Find Brewer Harding & Rowe solicitors in Barnstaple, Bideford and Braunton, North Devon.',
  path: '/offices/',
  body: `${pageHero({ eyebrowText: 'Offices', title: 'Three offices. One firm.', lede: 'Our team is based across North Devon, and represents clients across a very wide area.', crumbsItems: [{ t: 'Offices' }] })}
  <section class="section wrap"><div class="offices">${site.offices.map(officeCard).join('')}</div></section>
  <div class="wrap section section--tight">${callbackForm()}</div>`,
}));

// NEWS
emit('/news/', layout({
  title: 'Insights & legal news | Brewer Harding & Rowe Solicitors',
  description: 'Our thoughts on the latest legal developments that may affect you, your family or your business.',
  path: '/news/',
  body: `${pageHero({ eyebrowText: 'Insights', title: 'Latest news', lede: 'Our thoughts on the latest legal developments that may affect you, your family or your business, as well as updates from across the firm.', crumbsItems: [{ t: 'Insights' }] })}
  <section class="section wrap" data-news-scope>
    <div class="filters" role="group" aria-label="Filter by topic"><button class="chip" aria-pressed="true" data-cat="*">All</button>${newsCats.map((c) => `<button class="chip" aria-pressed="false" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="news-grid" data-news-list>${news.map(newsCard).join('')}</div>
  </section>`,
}));
for (const n of news) {
  const more = news.filter((x) => x !== n).slice(0, 3);
  const relSvc = services.find((s) => s.title === n.service) || (n.service === 'Property' ? svc['conveyancing-property'] : n.author && n.author.services[0]);
  const body = `
<header class="page-hero page-hero--article"><div class="page-hero__inner page-hero__inner--narrow"><div class="page-hero__text rise">
  ${crumbs([{ t: 'Insights', u: '/news/' }, { t: n.title }])}
  <p class="meta"><span class="tag tag--light">${esc(n.service)}</span><time datetime="${n.date}">${fmtDate(n.date)}</time><span>${Math.max(1, Math.round(n.words / 220))} min read</span></p>
  <h1>${esc(n.title)}</h1>
  ${n.author ? `<a class="byline" href="${n.author.url}">${photo(n.author, 'Thumb', 'avatar--sm')}<span><strong>${esc(n.author.name)}</strong><span>${esc(n.author.role)}</span></span></a>` : ''}
</div></div></header>
<div class="wrap section with-aside">
  <article class="prose prose--article">${n.html}</article>
  <aside class="aside"><div class="aside__card">
    <p class="eyebrow eyebrow--dark">Need advice on this?</p>
    ${n.author ? `<p class="aside__lead">Speak to <strong>${esc(n.author.name)}</strong></p>${btn(tel(n.author.tel), `${icon('phone')} ${esc(n.author.tel)}`, 'ghost-dark', ' data-block')}` : ''}
    ${btn('#callback', `Request a callback ${icon('arrow')}`, 'primary', ' data-block')}
    ${relSvc ? `<a class="link-arrow" href="${relSvc.url}">About our ${esc(relSvc.title)} services ${icon('arrow')}</a>` : ''}
  </div></aside>
</div>
<section class="band band--tint"><div class="wrap section"><h2 class="reveal">More insights</h2><div class="news-grid">${more.map(newsCard).join('')}</div></div></section>
<div class="wrap section section--tight">${callbackForm(relSvc ? relSvc.slug : '')}</div>
${n.service === 'Divorce & Family' ? quickExit() : ''}`;
  emit(n.url, layout({
    title: `${n.title} | Brewer Harding & Rowe`, description: n.summary, path: n.url, body,
    ld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: n.title, datePublished: n.date, author: n.author ? { '@type': 'Person', name: n.author.name } : undefined, publisher: { '@type': 'Organization', name: site.legalName } }],
  }));
}

// QUOTE CALCULATOR
{
  const cs = svc['conveyancing-property'];
  const radio = (name, opts) => opts.map(([v, l], i) => `<label class="seg__opt"><input type="radio" name="${name}" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('');
  const body = `${pageHero({ eyebrowText: 'Instant quote', title: 'Conveyancing quote calculator', lede: 'An itemised estimate of our fees and the main third-party costs, in under a minute. No email address needed.', crumbsItems: [{ t: 'Services', u: '/services/' }, { t: 'Conveyancing & Property', u: cs.url }, { t: 'Quote' }] })}
<div class="wrap section">
  <div class="calc" data-calc>
    <form class="calc__form" data-calc-form novalidate>
      <fieldset class="seg"><legend>What are you doing?</legend>${radio('type', [['purchase', 'Buying'], ['sale', 'Selling'], ['both', 'Buying &amp; selling'], ['remortgage', 'Re-mortgaging']])}</fieldset>
      <div class="calc__row" data-show="purchase both"><label>Purchase price<span class="money"><span>£</span><input name="purchasePrice" inputmode="numeric" autocomplete="off" placeholder="e.g. 325,000"></span></label>
        <fieldset class="seg seg--sm"><legend>Tenure</legend>${radio('purchaseTenure', [['freehold', 'Freehold'], ['leasehold', 'Leasehold']])}</fieldset></div>
      <div class="calc__row" data-show="sale both"><label>Sale price<span class="money"><span>£</span><input name="salePrice" inputmode="numeric" autocomplete="off" placeholder="e.g. 280,000"></span></label>
        <fieldset class="seg seg--sm"><legend>Tenure</legend>${radio('saleTenure', [['freehold', 'Freehold'], ['leasehold', 'Leasehold']])}</fieldset></div>
      <div class="calc__row" data-show="remortgage"><label>Property value<span class="money"><span>£</span><input name="remortgagePrice" inputmode="numeric" autocomplete="off" placeholder="e.g. 300,000"></span></label></div>
      <div class="calc__row"><fieldset class="seg seg--sm"><legend>How many people are named?</legend>${radio('people', [['1', 'One'], ['2', 'Two'], ['3', 'Three or more']])}</fieldset></div>
      <fieldset class="checks" data-show="purchase both"><legend>About the purchase</legend>
        <label class="check"><input type="checkbox" name="newBuild"><span>It’s a new build</span></label>
        <label class="check"><input type="checkbox" name="shared"><span>It’s shared ownership</span></label>
        <label class="check"><input type="checkbox" name="gifted"><span>Part of the deposit is a gift</span></label>
      </fieldset>
      <fieldset class="checks" data-show="sale both"><legend>About the sale</legend>
        <label class="check"><input type="checkbox" name="redeem" checked><span>There’s a mortgage to pay off</span></label>
      </fieldset>
    </form>
    <aside class="calc__result" aria-live="polite" data-calc-out>
      <p class="eyebrow eyebrow--dark">Your estimate</p>
      <div class="calc__total"><span data-total>Enter a price</span><small data-total-note>including VAT</small></div>
      <dl class="calc__lines" data-lines></dl>
      <p class="calc__small" data-notes></p>
      <a class="btn btn--primary btn--block" href="#callback" data-calc-send>Send me this as a written quote ${icon('arrow')}</a>
      <p class="calc__small">This is an estimate based on our <a href="/costs/conveyancing/">published prices</a>, not a binding quote. It excludes Stamp Duty Land Tax (<a href="https://www.tax.service.gov.uk/calculate-stamp-duty-land-tax/" target="_blank" rel="noopener">HMRC calculator</a>), Land Registry fees and any freeholder or management company charges. For properties over £1.5m, commercial, agricultural, buy to let or auction purchases, please call us.</p>
    </aside>
  </div>
</div>
<script type="application/json" id="fee-data">${JSON.stringify(fees)}</script>
<div class="wrap section section--tight">${callbackForm('conveyancing-property', { heading: 'Get your written quote.' })}</div>`;
  emit('/conveyancing-quote/', layout({ title: 'Instant conveyancing quote | Brewer Harding & Rowe Solicitors, North Devon', description: 'Get an instant, itemised conveyancing estimate for buying, selling or re-mortgaging, based on our published fixed fees.', path: '/conveyancing-quote/', body }));
}

// TESTIMONIALS
emit('/testimonials/', layout({
  title: 'Client testimonials | Brewer Harding & Rowe Solicitors',
  description: 'What our clients say about Brewer Harding & Rowe solicitors in North Devon.',
  path: '/testimonials/',
  body: `${pageHero({ eyebrowText: 'Testimonials', title: 'What our clients say', lede: 'Feedback from clients across every area of the firm — in their own words.', crumbsItems: [{ t: 'About', u: '/about/' }, { t: 'Testimonials' }] })}
  <div class="wrap section">${reviewsBand()}</div>
  <section class="section wrap" style="padding-top:0"><h2 class="reveal" style="margin-bottom:32px">More from our clients</h2><div class="masonry">${testimonials.map((q) => quoteCard(q)).join('')}</div></section>
  <div class="wrap section section--tight">${callbackForm()}</div>`,
}));

// CONTACT
emit('/contact/', layout({
  title: 'Contact us | Brewer Harding & Rowe Solicitors',
  description: 'Contact Brewer Harding & Rowe in Barnstaple, Bideford or Braunton, or request a callback online.',
  path: '/contact/',
  body: `${pageHero({ eyebrowText: 'Contact us', title: 'North Devon’s approachable law firm', lede: 'Call your nearest office, email us, or leave your details and the right specialist will call you back.', crumbsItems: [{ t: 'Contact' }] })}
  <div class="wrap section section--tight">${callbackForm('', { heading: 'Request a callback' })}</div>
  <section class="section wrap"><div class="offices">${site.offices.map(officeCard).join('')}</div></section>`,
}));

// MARKDOWN PAGES
const mdPages = [
  ['about', '/about/', [{ t: 'About' }]],
  ['careers', '/careers/', [{ t: 'Careers' }]],
  ['accreditation', '/accreditation/', [{ t: 'About', u: '/about/' }, { t: 'Accreditation' }]],
  ['policies', '/policies/', [{ t: 'Regulation & complaints' }]],
  ['agriculture', '/agriculture/', [{ t: 'Services', u: '/services/' }, { t: 'Farming & rural land' }]],
  ['someone-has-died', '/someone-has-died/', [{ t: 'Services', u: '/services/' }, { t: 'When someone has died' }]],
  ['community', '/community/', [{ t: 'About', u: '/about/' }, { t: 'Community & social responsibility' }]],
  ['privacy', '/privacy/', [{ t: 'Privacy notice' }]],
  ['terms', '/terms/', [{ t: 'Website terms' }]],
  ['costs-conveyancing', '/costs/conveyancing/', [{ t: 'Services', u: '/services/' }, { t: 'Conveyancing costs' }]],
  ['costs-probate', '/costs/probate/', [{ t: 'Services', u: '/services/' }, { t: 'Probate costs' }]],
  ['costs-employment', '/costs/employment/', [{ t: 'Services', u: '/services/' }, { t: 'Employment costs' }]],
];
for (const [name, path, cr] of mdPages) {
  const pg = await page(name);
  const s = pg.service ? svc[pg.service] : null;
  let extra = '';
  if (name === 'about') {
    extra = `<section class="band band--tint"><div class="wrap section"><div class="stats">${site.stats.map((x) => `<div class="reveal"><span class="big">${esc(x.value)}</span><p>${esc(x.label)}</p></div>`).join('')}</div></div></section>
    <section class="section wrap"><div class="section__head reveal"><div>${eyebrow('Our partners')}<h2>The people behind the firm</h2></div>${btn('/people/', `Meet everyone ${icon('arrow')}`, 'text')}</div><div class="people-grid">${team.filter((p) => p.partner).map(personCard).join('')}</div></section>`;
  }
  if (name === 'agriculture') {
    const ag = ['TobyBarnes', 'GregCloke', 'StuartTansley', 'HollyDurrant', 'JustinWallace', 'RichardAllin'].map((id) => byId[id]);
    extra = `<section class="band band--tint"><div class="wrap section"><div class="section__head reveal"><div>${eyebrow('Your team')}<h2>Rural specialists across our teams</h2></div></div><div class="people-grid">${ag.map(personCard).join('')}</div></div></section>`;
  }
  if (name === 'accreditation') {
    extra = `<section class="band band--tint"><div class="wrap section"><div class="accred">${site.accreditations.map((a) => `<div class="accred__item reveal"><span class="accred__logo"><img src="/images/${a.logo}" alt="" loading="lazy"></span><strong>${esc(a.name)}</strong><p>${esc(a.text)}</p></div>`).join('')}</div></div></section>`;
  }
  if (name === 'careers') {
    extra = `<section class="band band--tint"><div class="wrap section"><div class="careers-imgs">${['Careers_Solicitors.png', 'Careers_SupportStaff.png', 'Careers_Training.png'].map((f) => `<span class="careers-img reveal"><img src="/images/${f}" alt="" loading="lazy"></span>`).join('')}</div>
      <div class="cta-strip reveal"><div><h2>Interested in joining us?</h2><p>Contact our Practice Manager, Wendy Johnson.</p></div><div class="actions">${btn('mailto:wendy.johnson@bhrlaw.co.uk?subject=Careers%20enquiry', `${icon('mail')} Email Wendy`)}${btn('tel:01237427522', `${icon('phone')} 01237 427522`, 'ghost-dark')}</div></div></div></section>`;
  }
  const toc = pg.toc.length > 3 ? `<nav class="toc" aria-label="On this page"><p class="eyebrow eyebrow--dark">On this page</p><ol>${pg.toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ol></nav>` : '';
  const aside = s
    ? `<aside class="aside">${toc}<div class="aside__card"><p class="eyebrow eyebrow--dark">Get a quote</p><p class="aside__lead">Talk to our <strong>${esc(s.short.toLowerCase())}</strong> team for costs for your matter.</p>${btn('#callback', `Request a callback ${icon('arrow')}`, 'primary', ' data-block')}<a class="link-arrow" href="${s.url}">About ${esc(s.title)} ${icon('arrow')}</a></div></aside>`
    : toc ? `<aside class="aside">${toc}</aside>` : '';
  const heroAside = name === 'agriculture' ? `<div class="svc-card rise"><div class="svc-card__art">${patternSVG('agriculture', { animate: true, id: 'ag' })}</div><div class="svc-card__body"><span class="eyebrow eyebrow--dark">Agricultural Law Association members</span><p>Farm and land sales, renewables, diversification and succession — from one local firm.</p>${btn('#callback', `Talk to our rural team ${icon('arrow')}`)}</div></div>` : '';
  const body = `${pageHero({ eyebrowText: pg.eyebrow, title: esc(pg.title), lede: pg.lede, crumbsItems: cr, aside: heroAside })}
  <div class="wrap section ${aside ? 'with-aside' : 'narrow'}"><article class="prose">${pg.html}</article>${aside}</div>
  ${extra}
  ${['privacy', 'terms', 'policies'].includes(name) ? '' : `<div class="wrap section section--tight">${callbackForm(name === 'agriculture' ? 'agriculture' : s ? s.slug : '')}</div>`}`;
  emit(path, layout({ title: `${pg.title} | Brewer Harding & Rowe Solicitors`, description: pg.lede, path, body }));
}

// 404
emit('/404.html', layout({
  title: 'Page not found | Brewer Harding & Rowe', description: 'Page not found.', path: '/404.html',
  body: `${pageHero({ eyebrowText: '404', title: 'Sorry, we can’t find that page', lede: 'It may have moved when we updated our website. Try one of our services below, or call us on 01271 342271.' })}
  <section class="section wrap"><div class="service-grid">${services.map((s) => `<a class="service-card reveal" href="${s.url}"><span class="service-card__body"><strong>${esc(s.title)}</strong><span class="link-arrow">Go ${icon('arrow')}</span></span></a>`).join('')}</div></section>`,
}));

// ---------- write ----------
await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
if (await exists(join(root, 'public'))) await cp(join(root, 'public'), DIST, { recursive: true });
await cp(join(root, 'src/assets'), join(DIST, 'assets'), { recursive: true });
await mkdir(join(DIST, 'patterns'), { recursive: true });
// Header logo: the firm's stacked logo without "solicitors" (repeated in the
// page itself), on a navy square tightened around the wordmark with equal margins.
{
  const src = join(root, 'public/images/footer-logo.svg');
  if (await exists(src)) {
    const svgText = await readFile(src, 'utf8');
    const word = (svgText.match(/<path\b[^>]*fill="#fff"[^>]*\/>/) || [])[0];
    if (word) {
      await writeFile(join(DIST, 'images/logo-header.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 77.26 68.76"><path fill="#003768" stroke="#fff" stroke-miterlimit="10" stroke-width=".763" d="M.38.38h76.49v68H.38z"/>${word}</svg>`);
    } else console.warn('header logo: wordmark path not found in footer-logo.svg');
  } else console.warn('header logo: public/images/footer-logo.svg missing (run npm run images)');
}
for (const slug of [...services.map((x) => x.slug), 'agriculture']) await writeFile(join(DIST, 'patterns', `${slug}.svg`), patternSVG(slug));
for (const { path, html } of out) {
  const file = path.endsWith('.html') ? join(DIST, path) : join(DIST, path, 'index.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}
const urls = out.filter((o) => !o.path.endsWith('.html')).map((o) => o.path);
await writeFile(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${BASE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(join(DIST, 'robots.txt'), NOINDEX ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);

console.log(`build: ${out.length} pages → dist/`);
