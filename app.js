/* Portfolio interactions: counters, tilts, reveal, tweaks */
(function () {
  // ---------- Loader ----------
  window.addEventListener('load', () => {
    setTimeout(() => {
      document.querySelector('.loader')?.classList.add('hidden');
    }, 1200);
  });

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  // ---------- Animated counters ----------
  const counterObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseFloat(el.dataset.count);
      const dur = 1600;
      const start = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      function step(now) {
        const p = Math.min((now - start) / dur, 1);
        const v = Math.floor(target * ease(p));
        el.textContent = v.toString();
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target.toString();
      }
      requestAnimationFrame(step);
      counterObs.unobserve(el);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach((el) => counterObs.observe(el));

  // ---------- 3D tilt on cards ----------
  function attachTilt(el, max = 8) {
    let raf = null;
    function onMove(e) {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const intensity = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tilt')) || 1;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${-y * max * intensity}deg) rotateY(${x * max * intensity}deg) translateZ(0)`;
      });
    }
    function reset() {
      cancelAnimationFrame(raf);
      el.style.transform = '';
    }
    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', reset);
  }
  document.querySelectorAll('[data-tilt]').forEach((el) => attachTilt(el));

  // ---------- Nav active link ----------
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);
  const navObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const id = '#' + e.target.id;
      navLinks.forEach((a) => a.style.color = a.getAttribute('href') === id ? 'var(--text)' : '');
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  sections.forEach((s) => navObs.observe(s));

  // ---------- Tweaks panel ----------
  const PALETTES = {
    cosmic:   { accent: '#7c5cff', accent2: '#22d3ee', accent3: '#ff6bb8' },
    citrus:   { accent: '#ff7a45', accent2: '#ffd166', accent3: '#ff4d8d' },
    matrix:   { accent: '#4ade80', accent2: '#a3e635', accent3: '#22d3ee' },
    rose:     { accent: '#f472b6', accent2: '#a78bfa', accent3: '#22d3ee' },
  };
  const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
    "palette": "cosmic",
    "intensity": "full"
  }/*EDITMODE-END*/;
  let state = { ...TWEAK_DEFAULTS };

  function applyPalette(name) {
    const p = PALETTES[name] || PALETTES.cosmic;
    document.documentElement.style.setProperty('--accent', p.accent);
    document.documentElement.style.setProperty('--accent-2', p.accent2);
    document.documentElement.style.setProperty('--accent-3', p.accent3);
    if (window.__heroScene) window.__heroScene.setColors(p.accent, p.accent2);
  }
  function applyIntensity(level) {
    const map = { off: 0, subtle: 0.5, full: 1 };
    const v = map[level] ?? 1;
    document.documentElement.style.setProperty('--tilt', String(v));
    if (window.__heroScene) window.__heroScene.setIntensity(v);
  }
  applyPalette(state.palette);
  applyIntensity(state.intensity);

  // Build panel
  const panel = document.querySelector('.tweaks');
  function buildPanel() {
    const swatches = Object.entries(PALETTES).map(([k, p]) =>
      `<button class="sw ${state.palette === k ? 'active' : ''}" data-pal="${k}" title="${k}" style="background: linear-gradient(135deg, ${p.accent}, ${p.accent2})"></button>`
    ).join('');
    const segs = ['off', 'subtle', 'full'].map((v) =>
      `<button data-int="${v}" class="${state.intensity === v ? 'active' : ''}">${v}</button>`
    ).join('');
    panel.innerHTML = `
      <div class="tweaks-head"><span>Tweaks</span><button data-close>×</button></div>
      <div class="tweaks-row">
        <label>Palette</label>
        <div class="swatches">${swatches}</div>
      </div>
      <div class="tweaks-row">
        <label>3D intensity</label>
        <div class="seg">${segs}</div>
      </div>
    `;
    panel.querySelectorAll('[data-pal]').forEach((b) =>
      b.addEventListener('click', () => {
        state.palette = b.dataset.pal;
        applyPalette(state.palette);
        persist();
        buildPanel();
      })
    );
    panel.querySelectorAll('[data-int]').forEach((b) =>
      b.addEventListener('click', () => {
        state.intensity = b.dataset.int;
        applyIntensity(state.intensity);
        persist();
        buildPanel();
      })
    );
    panel.querySelector('[data-close]')?.addEventListener('click', () => {
      panel.classList.remove('open');
      window.parent?.postMessage({ type: '__edit_mode_dismissed' }, '*');
    });
  }
  function persist() {
    try { window.parent?.postMessage({ type: '__edit_mode_set_keys', edits: state }, '*'); } catch (e) {}
  }

  // Edit-mode protocol
  window.addEventListener('message', (ev) => {
    const t = ev.data?.type;
    if (t === '__activate_edit_mode') { panel.classList.add('open'); }
    else if (t === '__deactivate_edit_mode') { panel.classList.remove('open'); }
  });
  buildPanel();
  window.parent?.postMessage({ type: '__edit_mode_available' }, '*');
})();
