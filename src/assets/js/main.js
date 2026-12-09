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
      if (bad) { status.textContent = 'Please complete the highlighted fields.'; status.classList.add('is-error'); bad.focus(); return; }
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
          const body = `Callback request from the website\n\nName: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email || '-'}\nArea: ${data.area}\nOffice: ${data.office}\nBest time: ${data.time}\n\n${data.message || ''}\n\nPage: ${location.href}`;
          location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Callback request: ' + data.area)}&body=${encodeURIComponent(body)}`;
        }
        form.classList.add('is-sent');
        status.textContent = `Thank you, ${data.name.split(' ')[0]} — a member of our ${data.area} team will call you back${data.time && data.time !== 'Any time' ? ' in the ' + data.time.toLowerCase() : ''}. If it’s urgent, please ring your nearest office.`;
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
