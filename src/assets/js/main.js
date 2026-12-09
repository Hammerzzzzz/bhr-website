// Brewer Harding & Rowe — progressive enhancements. The site works without JS.
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hide broken images so the initials / colour fallback shows instead.
  const markBroken = (img) => img.classList.add('is-broken');
  $$('img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0) markBroken(img);
    img.addEventListener('error', () => markBroken(img), { once: true });
  });

  // Mobile navigation
  const toggle = $('[data-nav-toggle]');
  const nav = $('#site-nav');
  if (toggle && nav) {
    const set = (open) => { toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); };
    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a') && !e.target.closest('.has-menu > a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    $$('.has-menu > a', nav).forEach((a) => a.addEventListener('click', (e) => {
      if (matchMedia('(max-width: 1100px)').matches) { e.preventDefault(); a.parentElement.classList.toggle('is-open'); }
    }));
  }
  // Mark the current section in the nav
  const path = location.pathname;
  $$('.nav__list > li > a').forEach((a) => {
    const href = a.getAttribute('href');
    if (href !== '/' && path.startsWith(href)) a.setAttribute('aria-current', 'page');
  });

  // Scroll reveal
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 60}ms`; io.observe(el); });
  } else reveals.forEach((el) => el.classList.add('is-in'));

  // Count-up numbers
  $$('[data-count]').forEach((el) => {
    const end = +el.dataset.count;
    if (reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    io.observe(el);
  });

  // Service finder (accessible tabs)
  const finder = $('[data-finder]');
  if (finder) {
    const tabs = $$('[role="tab"]', finder);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
      const sel = $('[data-callback] select[name="area"]');
      const title = $('strong', tab).textContent;
      if (sel && [...sel.options].some((o) => o.value === title)) sel.value = title;
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  }

  // People filters (area + office)
  const scope = $('[data-filter-scope]');
  if (scope) {
    let area = '*', office = '*';
    const items = $$('[data-filter-list] > *', scope);
    const empty = $('[data-empty]', scope);
    const apply = () => {
      let shown = 0;
      items.forEach((el) => {
        const ok = (area === '*' || el.dataset.depts.split(' ').includes(area)) && (office === '*' || el.dataset.office === office);
        el.hidden = !ok; if (ok) { shown++; el.classList.add('is-in'); }
      });
      empty.hidden = shown > 0;
    };
    const wire = (attr, setter) => $$(`[data-${attr}]`, scope).forEach((b) => b.addEventListener('click', () => {
      $$(`[data-${attr}]`, scope).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      setter(b.dataset[attr]); apply();
    }));
    wire('filter', (v) => (area = v));
    wire('office', (v) => (office = v));
    const pre = new URLSearchParams(location.search).get('area');
    if (pre) $(`[data-filter="${CSS.escape(pre)}"]`, scope)?.click();
  }

  // News filter
  const ns = $('[data-news-scope]');
  if (ns) {
    const cards = $$('[data-news-list] > *', ns);
    $$('[data-cat]', ns).forEach((b) => b.tagName === 'BUTTON' && b.addEventListener('click', () => {
      $$('button[data-cat]', ns).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cards.forEach((c) => { c.hidden = !(b.dataset.cat === '*' || c.dataset.cat === b.dataset.cat); if (!c.hidden) c.classList.add('is-in'); });
    }));
  }


  // Hero: For me / For my business tabs
  const quick = $('[data-quick]');
  if (quick) {
    const tabs = $$('[role="tab"]', quick);
    const pick = (t, focus) => {
      tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(tabs[(i + 1) % tabs.length], true); } });
    });
  }

  // Quick exit (family pages): leave immediately and replace this page in history
  const exit = $('[data-exit]');
  if (exit) {
    const go = (e) => { if (e) e.preventDefault(); window.open('https://www.google.co.uk', '_blank', 'noopener'); location.replace('https://www.bbc.co.uk/weather'); };
    $('a', exit).addEventListener('click', go);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('.nav.is-open')) go(); });
  }

  // Callback day: earliest is today, weekdays only
  $$('[data-weekday]').forEach((inp) => {
    const d = new Date(); inp.min = d.toISOString().slice(0, 10);
    inp.addEventListener('change', () => {
      const day = new Date(inp.value + 'T12:00:00').getDay();
      const bad = inp.value && (day === 0 || day === 6);
      inp.setCustomValidity(bad ? 'Please choose a weekday (Monday to Friday).' : '');
      inp.setAttribute('aria-invalid', String(bad));
      const st = $('.form__status', inp.form);
      if (st) { st.textContent = bad ? 'We call back on weekdays — please choose Monday to Friday.' : ''; st.classList.toggle('is-error', bad); }
    });
  });

  // Conveyancing quote calculator
  const calc = $('[data-calc]');
  const feeData = $('#fee-data');
  if (calc && feeData) {
    const F = JSON.parse(feeData.textContent);
    const form = $('[data-calc-form]', calc);
    const out = $('[data-calc-out]', calc);
    const gbp = (n) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const rng = (a, b) => (Math.abs(a - b) < 0.005 ? gbp(a) : `${gbp(a)} – ${gbp(b)}`);
    const num = (v) => { const n = parseFloat(String(v || '').replace(/[^0-9.]/g, '')); return isFinite(n) ? n : 0; };
    const band = (kind, price) => {
      for (const [max, fee] of F.bands[kind]) if (price <= max) return fee;
      return Math.round(price * F.overTopPct[kind] * 100) / 100;
    };
    let summary = '';
    const update = () => {
      const fd = new FormData(form);
      const type = fd.get('type');
      $$('[data-show]', form).forEach((el) => { el.hidden = !el.dataset.show.split(' ').includes(type); });
      const people = num(fd.get('people')) || 1;
      const L = []; // [label, min, max, vatable, kind]
      const fee = (l, a, b = a) => L.push([l, a, b, true, 'fee']);
      const chg = (l, a, b = a) => L.push([l, a, b, true, 'charge']);
      const dis = (l, a, b = a, vat = false) => L.push([l, a, b, vat, 'dis']);
      let missing = false, big = false;
      if (type === 'purchase' || type === 'both') {
        const p = num(fd.get('purchasePrice')); if (!p) missing = true; if (p > 1500000) big = true;
        if (p) fee('Legal fee — purchase', band('purchase', p));
        if (fd.get('purchaseTenure') === 'leasehold') fee('Leasehold supplement — purchase', ...F.leasehold.purchase);
        if (fd.get('newBuild')) fee('New build supplement', ...F.extras.newBuild);
        if (fd.get('shared')) fee('Shared ownership supplement', ...F.extras.sharedOwnership);
        if (fd.get('gifted')) fee('Gifted deposit', ...F.extras.giftedDeposit);
        chg('Same-day bank transfer on completion', F.charges.sameDayTransfer);
        chg('Stamp Duty Land Tax return', F.charges.sdltReturn);
        dis('Property searches (approx., inc. VAT)', ...F.disbursements.purchaseSearches);
        dis('Land Registry official search', F.disbursements.officialSearchPurchase, F.disbursements.officialSearchPurchase, true);
        dis(`Bankruptcy searches (${people})`, F.disbursements.bankruptcySearchPerPerson * people, F.disbursements.bankruptcySearchPerPerson * people, true);
      }
      if (type === 'sale' || type === 'both') {
        const p = num(fd.get('salePrice')); if (!p) missing = true; if (p > 1500000) big = true;
        if (p) fee('Legal fee — sale', band('sale', p));
        if (fd.get('saleTenure') === 'leasehold') fee('Leasehold supplement — sale', ...F.leasehold.sale);
        if (fd.get('redeem')) chg('Same-day transfer to pay off your mortgage', F.charges.sameDayTransfer);
        chg('Verifying the buyer’s solicitor and bank details', F.charges.bankVerifySale);
        dis('Land Registry official copies', F.disbursements.officialCopySale, F.disbursements.officialCopySale, true);
      }
      if (type === 'remortgage') {
        const p = num(fd.get('remortgagePrice')); if (!p) missing = true;
        fee('Legal fee — re-mortgage', ...F.remortgage);
        chg('Same-day transfer to your current lender', F.charges.sameDayTransfer);
        dis('Property searches (approx., inc. VAT)', ...F.disbursements.remortgageSearches);
        dis('Land Registry official copies and search', F.disbursements.officialCopySale + F.disbursements.officialSearchPurchase, F.disbursements.officialCopySale + F.disbursements.officialSearchPurchase, true);
        dis(`Bankruptcy searches (${people})`, F.disbursements.bankruptcySearchPerPerson * people, F.disbursements.bankruptcySearchPerPerson * people, true);
      }
      chg(`Electronic ID checks (${people})`, F.charges.idCheckPerPerson * people);
      const totalEl = $('[data-total]', out), lines = $('[data-lines]', out), notes = $('[data-notes]', out);
      if (missing) { totalEl.textContent = 'Enter a price'; lines.innerHTML = ''; notes.textContent = ''; summary = ''; return; }
      const sum = (k, i) => L.filter((x) => x[4] === k).reduce((t, x) => t + x[i], 0);
      const vatMin = L.filter((x) => x[3]).reduce((t, x) => t + x[1], 0) * F.vat;
      const vatMax = L.filter((x) => x[3]).reduce((t, x) => t + x[2], 0) * F.vat;
      const tMin = L.reduce((t, x) => t + x[1], 0) + vatMin, tMax = L.reduce((t, x) => t + x[2], 0) + vatMax;
      totalEl.textContent = rng(tMin, tMax);
      const row = (l, a, b, cls = '') => `<div class="${cls}"><dt>${l}</dt><dd>${rng(a, b)}</dd></div>`;
      lines.innerHTML =
        `<p class="calc__group">Our fees</p>` + L.filter((x) => x[4] === 'fee').map((x) => row(x[0], x[1], x[2])).join('') +
        `<p class="calc__group">Transaction charges</p>` + L.filter((x) => x[4] === 'charge').map((x) => row(x[0], x[1], x[2])).join('') +
        `<p class="calc__group">Third-party costs</p>` + L.filter((x) => x[4] === 'dis').map((x) => row(x[0], x[1], x[2])).join('') +
        row('VAT at 20% (on our fees, charges and Land Registry items)', vatMin, vatMax, 'is-sub');
      notes.textContent = big ? 'For prices over £1.5m our fee is a percentage of the price — please call us to confirm.' : (type === 'remortgage' ? 'Re-mortgage fees depend on the amount borrowed and your lender’s requirements.' : '');
      summary = `Instant quote: ${$('input[name="type"]:checked', form).nextElementSibling.textContent}` +
        ((type === 'purchase' || type === 'both') ? `, purchase £${num(fd.get('purchasePrice')).toLocaleString('en-GB')} (${fd.get('purchaseTenure')})` : '') +
        ((type === 'sale' || type === 'both') ? `, sale £${num(fd.get('salePrice')).toLocaleString('en-GB')} (${fd.get('saleTenure')})` : '') +
        (type === 'remortgage' ? `, value £${num(fd.get('remortgagePrice')).toLocaleString('en-GB')}` : '') +
        `, ${people} ${people > 1 ? 'people' : 'person'}. Estimate ${rng(tMin, tMax)} inc. VAT.`;
    };
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    $$('.money input', form).forEach((i) => i.addEventListener('blur', () => { const n = num(i.value); if (n) i.value = n.toLocaleString('en-GB'); }));
    $('[data-calc-send]', out).addEventListener('click', () => {
      const msg = $('#callback textarea[name="message"]');
      if (msg && summary) msg.value = summary;
    });
    update();
  }

  // Callback form: posts to a form service when configured, otherwise opens an email.
  $$('[data-callback]').forEach((form) => {
    const status = $('.form__status', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.classList.remove('is-error');
      let bad = null;
      $$('[required]', form).forEach((f) => {
        const ok = f.type === 'checkbox' ? f.checked : f.value.trim() !== '';
        f.setAttribute('aria-invalid', String(!ok));
        if (!ok && !bad) bad = f;
      });
      const dayEl = $('[data-weekday]', form);
      if (!bad && dayEl && dayEl.getAttribute('aria-invalid') === 'true') bad = dayEl;
      if (bad) { status.textContent = bad === dayEl ? 'We call back on weekdays — please choose Monday to Friday.' : 'Please complete the highlighted fields.'; status.classList.add('is-error'); bad.focus(); return; }
      const data = Object.fromEntries(new FormData(form));
      if (data.company) return; // honeypot
      delete data.company;
      const endpoint = form.dataset.endpoint;
      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      try {
        if (endpoint) {
          const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, page: location.href, _subject: `Callback request: ${data.area}` }) });
          if (!res.ok) throw new Error(res.status);
        } else {
          const when = `${data.day ? new Date(data.day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Any weekday'}, ${data.slot}`;
          const body = `Callback request from the website\n\nName: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email || '-'}\nArea: ${data.area}\nOffice: ${data.office}\nPreferred: ${when}\n\n${data.message || ''}\n\nPage: ${location.href}`;
          location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Callback request: ' + data.area)}&body=${encodeURIComponent(body)}`;
        }
        form.classList.add('is-sent');
        const whenTxt = data.day ? ` on ${new Date(data.day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}` : '';
        status.textContent = `Thank you, ${data.name.split(' ')[0]} — a member of our ${data.area} team will call you back${whenTxt}${data.slot && data.slot !== 'Any time' ? ' between ' + data.slot.replace(' – ', ' and ') : ''}. If it’s urgent, please ring your nearest office.`;
      } catch {
        status.textContent = 'Sorry, something went wrong sending your request. Please call us on 01271 342271.';
        status.classList.add('is-error');
      } finally { btn.disabled = false; }
    });
  });

  // Prefill the callback area from links like #callback on a service page is handled server-side;
  // hide the mobile call bar while the form is on screen.
  const bar = $('[data-callbar]');
  const cb = $('#callback');
  if (bar && cb && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => bar.classList.toggle('is-hidden', en.isIntersecting)).observe(cb);
  }
})();
