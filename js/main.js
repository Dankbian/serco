(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.getElementById('nav'), burger = document.getElementById('burger');
  document.getElementById('yr').textContent = new Date().getFullYear();

  /* menú móvil */
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  document.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

  /* sección activa */
  const links = [...document.querySelectorAll('.menu a')];
  const so = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(s => so.observe(s));

  /* revelado + contadores */
  const count = el => {
    const to = +el.dataset.count, from = +(el.dataset.from || 0), t0 = performance.now(), d = 1600;
    (function f(t) { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); })(t0);
  };
  const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) {
    e.target.classList.add('in'); e.target.querySelectorAll('[data-count]').forEach(count); ro.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach(el => ro.observe(el));


  /* efecto de decodificación del texto al entrar a cada sección */
  const GLYPHS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789#%&/<>*+=';
  function decode(el, fast) {
    if (reduce) return;
    if (!el._nodes) {
      el._nodes = [];
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.nodeValue.trim()) el._nodes.push([w.currentNode, w.currentNode.nodeValue]);
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    }
    cancelAnimationFrame(el._raf);
    const total = el._nodes.reduce((n, [, t]) => n + t.length, 0);
    const dur = fast ? Math.min(650, 250 + total * 9) : Math.min(1400, 450 + total * 22), t0 = performance.now();
    let last = 0;
    (function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      if (t - last > 40 || p === 1) {
        last = t; let idx = 0;
        el._nodes.forEach(([node, txt]) => {
          let out = '';
          for (const ch of txt) {
            const done = idx / total < p * 1.15 - .15;
            if (done || ch === ' ' || ch === '\n' || p === 1) out += ch;
            else { const g = GLYPHS[Math.random() * GLYPHS.length | 0]; out += ch === ch.toLowerCase() ? g.toLowerCase() : g; }
            idx++;
          }
          node.nodeValue = out;
        });
      }
      if (p < 1) el._raf = requestAnimationFrame(frame);
    })(t0);
  }
  const decObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { const fast = e.target.id !== 'inicio'; e.target.querySelectorAll('[data-decode]').forEach((el, i) => setTimeout(() => decode(el, fast), fast ? 60 + i * 60 : 120 + i * 140)); }
  }), { threshold: .35 });
  document.querySelectorAll('section').forEach(sec => decObs.observe(sec));

  /* parallax por scroll */
  const par = [...document.querySelectorAll('[data-speed]')];
  const heroWrap = document.querySelector('.hero .wrap');
  const heroStage = document.getElementById('heroStage');
  let ticking = false, mx = 0, my = 0;
  function apply() {
    nav.classList.toggle('scrolled', scrollY > 30);
    if (reduce) return;
    par.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      const off = r.top + r.height / 2 - innerHeight / 2, max = el.offsetHeight * .09;
      el.style.transform = `translate3d(0,${Math.max(-max, Math.min(max, -off * el.dataset.speed)).toFixed(1)}px,0)`;
    });
    const p = Math.min(scrollY / innerHeight, 1);
    heroWrap.style.transform = `translate3d(0,${(p * 160).toFixed(1)}px,0)`;
    heroWrap.style.opacity = 1 - p * 1.3;
    heroStage.style.transform = `translate3d(${mx * -18}px,${my * -12 + p * 120}px,0) scale(${1 + p * .08})`;
    heroStage.style.filter = `blur(${(p * 6).toFixed(1)}px)`;
    ticking = false;
  }
  const req = () => { if (!ticking) { requestAnimationFrame(apply); ticking = true; } };
  addEventListener('scroll', req, { passive: true });
  if (!reduce && matchMedia('(pointer:fine)').matches)
    addEventListener('mousemove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; req(); });
  apply();

  /* grano de película */
  const gr = document.getElementById('grain'), gx = gr.getContext('2d'), gi = gx.createImageData(gr.width, gr.height);
  let gf = 0;
  (function grain() {
    if (++gf % 3 === 0) { const d = gi.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      gx.putImageData(gi, 0, 0); }
    if (!reduce) requestAnimationFrame(grain);
  })();

  /* videos del hero: transición con cortina dorada */
  const clips = [...heroStage.querySelectorAll('.clip')];
  const vids = clips.map(c => c.querySelector('video'));
  const wipe = document.getElementById('wipe');
  const DUR = 9000; let cur = 0, timer;
  function show(i, first) {
    if (i === cur && !first) return;
    const prev = cur; cur = i;
    vids[i].currentTime = 0; vids[i].play().catch(() => {});
    clips.forEach((c, k) => { c.classList.remove('on', 'out'); if (k === prev && !first) c.classList.add('out'); });
    void clips[i].offsetWidth; clips[i].classList.add('on');
    if (!first) { wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go');
      setTimeout(() => { clips[prev].classList.remove('out'); vids[prev].pause(); }, 1500); }
    clearTimeout(timer); timer = setTimeout(() => show((cur + 1) % clips.length), DUR);
  }
  show(0, true);

  /* pausar videos fuera de pantalla */
  const vo = new IntersectionObserver(es => es.forEach(e => {
    const active = e.target.querySelector('.clip.on video');
    if (!active) return;
    e.isIntersecting ? active.play().catch(() => {}) : active.pause();
  }));
  document.querySelectorAll('.stage').forEach(s => vo.observe(s));

  /* propuesta: brillo que sigue al cursor */
  document.querySelectorAll('.vitem').forEach(v => v.addEventListener('pointermove', e => {
    const r = v.getBoundingClientRect();
    v.style.setProperty('--mx', (e.clientX - r.left) + 'px'); v.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* mapa: resaltar ciudades */
  document.querySelectorAll('.chips li[data-city]').forEach(li => {
    const node = document.querySelector(`.city[data-city="${li.dataset.city}"]`);
    if (!node) return;
    li.addEventListener('mouseenter', () => node.classList.add('hl'));
    li.addEventListener('mouseleave', () => node.classList.remove('hl'));
  });
})();
