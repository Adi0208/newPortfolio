/* Robotics portfolio interactions */
(function () {

  /* ---------- Boot sequence ---------- */
  const BOOT_LINES = [
    { t: '> SYS.INIT', ok: 'OK' },
    { t: '> LOAD WEBGL CONTEXT', ok: 'OK' },
    { t: '> CALIBRATE JOINT[0..5]', ok: 'OK' },
    { t: '> ESTABLISH TELEMETRY UPLINK', ok: 'ACK' },
    { t: '> AUTH USER ::: ADITYA.KG', ok: 'OK' },
    { t: '> RENDERING ENVIRONMENT', signal: 'STREAMING' },
  ];
  const log = document.getElementById('boot-log');
  if (log) {
    BOOT_LINES.forEach((line, i) => {
      const ln = document.createElement('span');
      ln.className = 'ln';
      ln.innerHTML = `${line.t} <span class="${line.signal ? 'signal' : 'ok'}">[${line.signal || line.ok}]</span>`;
      log.appendChild(ln);
      setTimeout(() => ln.classList.add('in'), 100 + i * 220);
    });
  }
  window.addEventListener('load', () => {
    setTimeout(() => document.querySelector('.boot')?.classList.add('hidden'), 1900);
  });

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  /* ---------- Counters ---------- */
  const counterObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseFloat(el.dataset.count);
      const dur = 1400;
      const start = performance.now();
      const ease = (t) => 1 - Math.pow(1 - t, 3);
      function step(now) {
        const p = Math.min((now - start) / dur, 1);
        el.textContent = Math.floor(target * ease(p));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target;
      }
      requestAnimationFrame(step);
      counterObs.unobserve(el);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach((el) => counterObs.observe(el));

  /* Stats meter trigger */
  const meterObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        meterObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('.stat').forEach((el) => meterObs.observe(el));

  /* ---------- Live HUD telemetry ---------- */
  const cx = document.getElementById('hud-coord-x');
  const cy = document.getElementById('hud-coord-y');
  const fps = document.getElementById('hud-fps');
  const sec = document.getElementById('hud-sec');
  let lastT = performance.now(), frames = 0, fpsVal = 60;
  document.addEventListener('mousemove', (e) => {
    if (cx) cx.textContent = String(Math.round(e.clientX)).padStart(4, '0');
    if (cy) cy.textContent = String(Math.round(e.clientY)).padStart(4, '0');
  });
  function fpsTick() {
    const now = performance.now();
    frames++;
    if (now - lastT >= 500) {
      fpsVal = Math.round((frames * 1000) / (now - lastT));
      if (fps) fps.textContent = String(fpsVal).padStart(2, '0');
      frames = 0; lastT = now;
    }
    requestAnimationFrame(fpsTick);
  }
  fpsTick();

  /* Section indicator */
  const sections = ['#hero', '#about', '#stats', '#stack', '#xp', '#work', '#creds', '#contact']
    .map((s) => document.querySelector(s))
    .filter(Boolean);
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sectObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const id = e.target.id.toUpperCase();
      if (sec) sec.textContent = id;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-40% 0px -50% 0px' });
  sections.forEach((s) => sectObs.observe(s));

  /* ---------- Tweaks ---------- */
  const PALETTES = {
    azure:    { sig: '#3b82f6', sec: '#22d3ee' },
    deep:     { sig: '#2563eb', sec: '#0891b2' },
    safety:   { sig: '#ff5722', sec: '#44ccff' },
    radio:    { sig: '#ffc400', sec: '#a3e635' },
    plasma:   { sig: '#ec4899', sec: '#a78bfa' },
  };
  const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
    "palette": "azure",
    "theme": "dark"
  }/*EDITMODE-END*/;
  let state = { ...TWEAK_DEFAULTS };

  function applyPalette(name) {
    const p = PALETTES[name] || PALETTES.azure;
    document.documentElement.style.setProperty('--signal', p.sig);
    document.documentElement.style.setProperty('--signal-2', p.sec);
    if (window.__rbx) {
      window.__rbx.setAccent(p.sig);
      window.__rbx.setSecondary(p.sec);
    }
  }
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const lbl = document.getElementById('theme-lbl');
    const ico = document.querySelector('#theme-tog .ico');
    if (lbl) lbl.textContent = theme === 'light' ? 'LIGHT' : 'DARK';
    if (ico) ico.textContent = theme === 'light' ? '\u25D1' : '\u25D0';
    if (window.__rbx) window.__rbx.setTheme(theme);
  }
  applyPalette(state.palette);
  applyTheme(state.theme);

  document.getElementById('theme-tog')?.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme(state.theme);
    persist();
    buildPanel();
  });

  const panel = document.querySelector('.tweaks');
  function persist() {
    try { window.parent?.postMessage({ type: '__edit_mode_set_keys', edits: state }, '*'); } catch (e) {}
  }
  function buildPanel() {
    const swatches = Object.entries(PALETTES).map(([k, p]) =>
      `<button class="sw ${state.palette === k ? 'active' : ''}" data-pal="${k}" style="background: linear-gradient(135deg, ${p.sig}, ${p.sec})" title="${k}"></button>`
    ).join('');
    const themes = ['dark', 'light'].map((v) =>
      `<button data-theme-v="${v}" class="${state.theme === v ? 'active' : ''}">${v}</button>`
    ).join('');
    panel.innerHTML = `
      <div class="tweaks-head"><span>// TWEAKS</span><button data-close>×</button></div>
      <div class="tweaks-row">
        <label>SIGNAL PALETTE</label>
        <div class="swatches">${swatches}</div>
      </div>
      <div class="tweaks-row">
        <label>THEME</label>
        <div class="seg">${themes}</div>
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
    panel.querySelectorAll('[data-theme-v]').forEach((b) =>
      b.addEventListener('click', () => {
        state.theme = b.dataset.themeV;
        applyTheme(state.theme);
        persist();
        buildPanel();
      })
    );
    panel.querySelector('[data-close]')?.addEventListener('click', () => {
      panel.classList.remove('open');
      window.parent?.postMessage({ type: '__edit_mode_dismissed' }, '*');
    });
  }
  window.addEventListener('message', (ev) => {
    if (ev.data?.type === '__activate_edit_mode') panel.classList.add('open');
    else if (ev.data?.type === '__deactivate_edit_mode') panel.classList.remove('open');
  });
  buildPanel();
  window.parent?.postMessage({ type: '__edit_mode_available' }, '*');
})();
