/* ==========================================================================
   Soto-Buendia · "Partida doble" — comportamiento (JS vanilla, sin librerías)
   Todo lo atado al scroll vive en UN solo bucle rAF. Si algo falla, el
   contenido sigue visible: los estados ocultos solo existen bajo html.js
   y siempre hay respaldo por geometría.
   ========================================================================== */

// Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos).
const WHATSAPP_NUMBER = "525544560643";

(function () {
  'use strict';

  const html = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let vw = window.innerWidth, vh = window.innerHeight, sy = window.scrollY, dirty = true;

  /* ---------- WhatsApp ---------- */
  const wa = texto => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(texto);
  function setWA(el, texto) {
    el.setAttribute('href', wa(texto || el.getAttribute('data-wa') || ''));
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  }
  if (!WHATSAPP_NUMBER) {
    html.classList.add('sin-wa');
  } else {
    $$('[data-wa]').forEach(a => setWA(a));
  }

  /* ---------- Cargador ---------- */
  (function cargador() {
    const el = $('#cargador');
    if (!el) return;
    const num = $('#carga-n'), txt = $('#carga-txt');
    const t0 = performance.now(), DUR = 1800;
    let salido = false;
    function frame(now) {
      if (salido) return;
      const t = clamp((now - t0) / DUR);
      const n = Math.round(easeInOut(t) * 100);
      num.textContent = String(n).padStart(3, '0');
      txt.textContent = t < .4 ? 'Abriendo libros…' : t < .85 ? 'Cuadrando cifras…' : 'Todo cuadra ✓';
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    function salir() {
      if (salido) return;
      salido = true;
      num.textContent = '100';
      txt.textContent = 'Todo cuadra ✓';
      el.classList.add('salir');
      html.classList.add('listo');
      setTimeout(() => { el.classList.add('fuera'); }, 700);
    }
    setTimeout(salir, 1900);
  })();

  /* ---------- Estado abierto/cerrado (hora de CDMX) ---------- */
  function estadoAhora() {
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
      const get = t => (p.find(x => x.type === t) || {}).value;
      const d = get('weekday');
      const h = (parseInt(get('hour'), 10) % 24) + parseInt(get('minute'), 10) / 60;
      if (['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(d)) return h >= 9 && h < 18;
      if (d === 'Sat') return h >= 9 && h < 14;
      return false;
    } catch (e) { return true; }
  }
  function pintarEstado() {
    const abierto = estadoAhora();
    $$('[data-estado]').forEach(i => i.classList.toggle('cerrado', !abierto));
    $$('[data-estado-txt]').forEach(s => { s.textContent = abierto ? 'Abierto ahora' : 'Cerrado ahora'; });
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ---------- Menú móvil ---------- */
  (function menu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    function set(open) {
      html.classList.toggle('menu-open', open);
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', String(!open));
    }
    b.addEventListener('click', () => set(!html.classList.contains('menu-open')));
    $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) set(false); });
  })();

  /* ---------- Nav activa ---------- */
  (function navActiva() {
    const links = $$('.nav-d a');
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) {
          links.forEach(l => l.classList.remove('act'));
          const l = map.get(e.target.id);
          if (l) l.classList.add('act');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  })();

  /* ---------- Revelado al scroll (IO + respaldo por geometría) ---------- */
  const pendientes = new Set($$('.reveal'));
  function revelar(el) { el.classList.add('is-in'); pendientes.delete(el); }
  function revelarPorGeometria() {
    pendientes.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * .95 && r.bottom > -40) revelar(el);
    });
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { revelar(e.target); io.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    pendientes.forEach(el => io.observe(el));
  }
  if (reduce) pendientes.forEach(revelar);
  setTimeout(revelarPorGeometria, 2000);
  setTimeout(revelarPorGeometria, 4000);
  window.addEventListener('load', () => setTimeout(revelarPorGeometria, 2100));

  /* ---------- Hero: lienzo de partículas (vórtice yin-yang) ---------- */
  const hero = (function () {
    const cv = $('#hero-canvas'), stage = $('#hv-stage'), heroEl = $('#inicio');
    if (!cv || !cv.getContext) return { draw() {} };
    const ctx = cv.getContext('2d');
    let size = 0, dpr = 1, R = 0, parts = [], rot = 0, mx = 0, my = 0, mIn = false, visible = true, pulseT = -1, lastPulse = performance.now() + 2500;
    function resize() {
      size = cv.clientWidth || 300;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = cv.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = size * .46;
      const N = vw < 768 ? 260 : 520;
      parts = [];
      for (let i = 0; i < N; i++) parts.push({ k: i % 2, u: Math.random(), v: .0015 + Math.random() * .0025, off: Math.random() * 2 - 1 });
    }
    function step(now) {
      const cx = size / 2 + (mIn ? (mx - size / 2) * .05 : 0);
      const cy = size / 2 + (mIn ? (my - size / 2) * .05 : 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,.14)';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
      const paths = [[], []];
      for (const p of parts) {
        p.u += p.v;
        if (p.u >= 1) { p.u = 0; p.off = Math.random() * 2 - 1; }
        const th = rot + p.k * Math.PI + p.u * 2.4 * Math.PI;
        const r = R * (.1 + .9 * p.u);
        const dev = p.off * (2 + 10 * p.u);
        let x = cx + Math.cos(th) * r - Math.sin(th) * dev;
        let y = cy + Math.sin(th) * r + Math.cos(th) * dev;
        if (mIn) {
          const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy);
          if (d < 70 && d > .1) { const f = (70 - d) / 70 * 18; x += dx / d * f; y += dy / d * f; }
        }
        paths[p.k].push(x, y, 1.1 + p.u * 1.7);
      }
      rot += .0012;
      const cols = ['rgba(10,22,34,.8)', 'rgba(91,196,242,.95)'];
      for (let k = 0; k < 2; k++) {
        ctx.fillStyle = cols[k];
        ctx.beginPath();
        const a = paths[k];
        for (let i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + a[i + 2], a[i + 1]); ctx.arc(a[i], a[i + 1], a[i + 2], 0, 6.2832); }
        ctx.fill();
      }
      if (now - lastPulse > 7000) { lastPulse = now; pulseT = 0; window.dispatchEvent(new CustomEvent('pulso')); }
      if (pulseT >= 0) {
        pulseT += .012;
        if (pulseT >= 1) pulseT = -1;
        else {
          ctx.strokeStyle = 'rgba(91,196,242,' + (1 - pulseT) * .9 + ')';
          ctx.lineWidth = 3 * (1 - pulseT) + 1;
          ctx.beginPath(); ctx.arc(cx, cy, R * 1.15 * easeOut(pulseT), 0, 6.2832); ctx.stroke();
        }
      }
    }
    resize();
    window.addEventListener('resize', () => { resize(); if (reduce) estatico(); });
    function estatico() { for (let i = 0; i < 70; i++) step(performance.now()); }
    if (reduce) estatico();
    if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(heroEl);
    // Ratón / dedo: desplaza el centro y repele partículas; inclina la tarjeta
    const hv = $('#hv'), bal = $('.bal-in');
    if (hv) {
      hv.addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top; mIn = true;
        if (finePointer && bal) {
          const hr = hv.getBoundingClientRect();
          const nx = (e.clientX - hr.left) / hr.width - .5, ny = (e.clientY - hr.top) / hr.height - .5;
          bal.style.setProperty('--ry', (nx * 12).toFixed(2) + 'deg');
          bal.style.setProperty('--rx', (-ny * 12).toFixed(2) + 'deg');
        }
      });
      hv.addEventListener('pointerleave', () => { mIn = false; if (bal) { bal.style.setProperty('--rx', '0deg'); bal.style.setProperty('--ry', '0deg'); } });
    }
    return { draw(now) { if (!reduce && visible && !document.hidden) step(now); } };
  })();

  /* ---------- Hero: balanza de comprobación (cifras decorativas que siempre cuadran) ---------- */
  (function balanza() {
    const els = {};
    $$('[data-b]').forEach(e => { els[e.dataset.b] = e; });
    if (!els.ing) return;
    const fmt = n => '$' + Math.round(n).toLocaleString('es-MX');
    let cur = { ing: 0, egr: 0, iva: 0, nom: 0 };
    let tw = null;
    function nuevos() {
      const ing = 180000 + Math.round(Math.random() * 24) * 10000;
      const egr = Math.round(ing * (.36 + Math.random() * .12));
      const iva = Math.round(ing * (.14 + Math.random() * .03));
      const nom = Math.round(ing * (.17 + Math.random() * .08));
      return { ing, egr, iva, nom };
    }
    function pinta(v) {
      els.ing.textContent = fmt(v.ing); els.egr.textContent = fmt(v.egr); els.iva.textContent = fmt(v.iva); els.nom.textContent = fmt(v.nom);
      const util = v.ing - v.egr - v.iva - v.nom;
      const debe = v.egr + v.iva + v.nom + util; // = ingresos: Debe y Haber siempre cuadran
      els.debe.textContent = fmt(debe); els.haber.textContent = fmt(v.ing);
    }
    function actualiza() {
      const to = nuevos(), from = Object.assign({}, cur), t0 = performance.now();
      cancelAnimationFrame(tw);
      (function f(now) {
        const t = clamp((now - t0) / 700), e = easeOut(t), v = {};
        for (const k in to) v[k] = lerp(from[k], to[k], e);
        v.ing = Math.round(v.ing); v.egr = Math.round(v.egr); v.iva = Math.round(v.iva); v.nom = Math.round(v.nom);
        pinta(v); cur = v;
        if (t < 1) tw = requestAnimationFrame(f);
      })(t0);
    }
    cur = nuevos(); pinta(cur);
    if (!reduce) setInterval(() => { if (!document.hidden) actualiza(); }, 1400);
    const sello = $('#sello');
    window.addEventListener('pulso', () => { if (!sello) return; sello.classList.add('ok'); setTimeout(() => sello.classList.remove('ok'), 1200); });
  })();

  /* ---------- Manifiesto: palabras que se encienden ---------- */
  const man = (function () {
    const sec = $('#manifiesto'), txt = $('#man-texto');
    if (!sec || !txt) return { update() {} };
    // Convierte cada palabra en <span class="w"> (respeta los .ulw)
    function envolver(nodo) {
      Array.from(nodo.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(document.createTextNode(' '));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); }
          });
          nodo.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.classList.contains('ulw')) {
          const t = n.textContent; n.textContent = '';
          const s = document.createElement('span'); s.className = 'w'; s.textContent = t; n.appendChild(s);
        }
      });
    }
    envolver(txt);
    const words = $$('.w', txt), N = words.length;
    const emb = $('.man-emblema', sec), cta = $('.man-cta', sec);
    if (reduce) return { update() {} };
    return {
      update() {
        const r = sec.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = clamp(-r.top / (r.height - vh));
        words.forEach((w, i) => {
          const v = clamp((p - (i / N * .8 + .04)) / .06);
          w.style.opacity = (.14 + .86 * v).toFixed(3);
          w.style.filter = v < 1 ? 'blur(' + (4 * (1 - v)).toFixed(2) + 'px)' : 'none';
          const par = w.parentElement;
          if (par && par.classList.contains('ulw')) par.classList.toggle('lit', v > .98);
        });
        if (emb) emb.style.setProperty('--rot', (p * 360).toFixed(1) + 'deg');
        if (cta) cta.classList.toggle('on', p > .88);
      }
    };
  })();

  /* ---------- Servicios: scroll horizontal anclado (desktop) / baraja (móvil) ---------- */
  const serv = (function () {
    const sec = $('#servicios'), pin = $('#serv-pin'), track = $('#serv-track'), count = $('#serv-count');
    if (!sec || !pin || !track) return { update() {}, measure() {} };
    const cards = $$('.s-card', track);
    let modo = 'none', dist = 0;
    function measure() {
      const hs = vw >= 1024 && !reduce;
      const st = vw < 640 && !reduce;
      const nuevo = hs ? 'hs' : st ? 'stack' : 'none';
      sec.classList.toggle('hs', hs);
      sec.classList.toggle('stack', st);
      modo = nuevo;
      track.style.transform = '';
      cards.forEach(c => { c.style.removeProperty('--sc'); c.style.removeProperty('--op'); });
      if (hs) {
        dist = Math.max(0, track.scrollWidth - vw);
        pin.style.height = (vh + dist) + 'px';
      } else { pin.style.height = ''; }
    }
    function update() {
      if (modo === 'hs') {
        const r = pin.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        const p = clamp(-r.top / (r.height - vh));
        track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
        sec.style.setProperty('--hp', p.toFixed(4));
        if (count) count.textContent = String(Math.round(p * 8) + 1).padStart(2, '0') + ' / 09';
      } else if (modo === 'stack') {
        for (let i = 0; i < cards.length - 1; i++) {
          const c = cards[i], n = cards[i + 1];
          const rc = c.getBoundingClientRect(), rn = n.getBoundingClientRect();
          const q = clamp((rc.bottom - rn.top) / rc.height);
          c.style.setProperty('--sc', (1 - .04 * q).toFixed(3));
          c.style.setProperty('--op', (1 - .15 * q).toFixed(3));
        }
      }
    }
    measure();
    return { update, measure };
  })();

  /* ---------- Expansión "Su empresa, en regla" ---------- */
  const sas = (function () {
    const sec = $('#sas'), frame = $('#sas-frame'), a = $('#sas-a'), b = $('#sas-b'), cont = $('#sas-cont'), img = $('#sas-img');
    if (!sec || !frame) return { update() {} };
    if (img) img.addEventListener('error', () => { img.style.display = 'none'; });
    if (reduce) return { update() {} };
    return {
      update() {
        const r = sec.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = clamp(-r.top / (r.height - vh));
        const pt = easeOut(clamp(p / .4));
        const f = easeInOut(clamp((p - .12) / .58));
        const ix0 = vw < 768 ? 12 : 24, iy0 = vw < 768 ? 22 : 20;
        if (a) { a.style.transform = 'translate3d(' + (-pt * 40).toFixed(2) + 'vw,0,0)'; a.style.opacity = (1 - pt * .6).toFixed(3); }
        if (b) { b.style.transform = 'translate3d(' + (pt * 40).toFixed(2) + 'vw,0,0)'; b.style.opacity = (1 - pt * .6).toFixed(3); }
        frame.style.setProperty('--ix', lerp(ix0, 0, f).toFixed(2) + '%');
        frame.style.setProperty('--iy', lerp(iy0, 0, f).toFixed(2) + '%');
        frame.style.setProperty('--r', lerp(40, 0, f).toFixed(1) + 'px');
        frame.style.setProperty('--s', lerp(1.25, 1, f).toFixed(3));
        const c = clamp((p - .55) / .2);
        frame.style.setProperty('--c', c.toFixed(3));
        cont.classList.toggle('on', c > .15);
      }
    };
  })();

  /* ---------- Método: pila 3D que se "explota" ---------- */
  const met = (function () {
    const sec = $('#metodo'), stack = $('#m-stack'), line = $('#met-line');
    if (!sec || !stack) return { update() {} };
    const planes = $$('.m-plane', stack), txts = $$('.m-txt', sec), dots = $$('#met-steps li'), cta = $('#met-cta');
    if (reduce) return { update() {} };
    let activo = -1;
    return {
      update() {
        const r = sec.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = clamp(-r.top / (r.height - vh));
        const ex = easeOut(clamp(p / .2));
        const g0 = vw < 768 ? [10, 52] : [14, 96];
        stack.style.setProperty('--gap', lerp(g0[0], g0[1], ex).toFixed(1) + 'px');
        const q = clamp((p - .08) / .84, 0, .999);
        const idx = Math.floor(q * 4);
        if (idx !== activo) {
          activo = idx;
          planes.forEach((x, i) => x.classList.toggle('on', i === idx));
          txts.forEach((x, i) => x.classList.toggle('on', i === idx));
          dots.forEach((x, i) => x.classList.toggle('on', i <= idx));
        }
        if (line) line.style.setProperty('--ml', (idx / 3).toFixed(3));
        if (cta) cta.classList.toggle('on', p > .9);
      }
    };
  })();

  /* ---------- Selector "¿Por dónde empezamos?" ---------- */
  (function selector() {
    const CASOS = [
      { t: 'Tengo un negocio o empresa', s: ['Contabilidad general', 'Impuestos y declaraciones', 'Facturación electrónica'] },
      { t: 'Tengo empleados', s: ['Nóminas y maquila de nómina', 'IMSS y altas patronales', 'REPSE'] },
      { t: 'Quiero abrir mi empresa', s: ['Constitución de SAS', 'Alta ante SAT', 'Asesoría de arranque'] },
      { t: 'Tengo pendientes con el SAT', s: ['Regularización fiscal', 'Declaraciones omitidas', 'Atención de requerimientos'] },
      { t: 'Hago trámites de gobierno', s: ['Trámites SAT', 'Finanzas Edomex', 'Finanzas CDMX'] }
    ];
    const grupo = $('#chips-caso'), res = $('#caso-res'), sel = $('#caso-sel'), cta = $('#caso-cta'), svg = $('#balanza');
    if (!grupo || !res) return;
    const chips = $$('.chip-c', grupo);
    function elegir(i, enfocar) {
      const c = CASOS[i];
      chips.forEach((b, j) => { const on = j === i; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      if (enfocar) chips[i].focus();
      sel.textContent = c.t;
      res.innerHTML = '';
      c.s.forEach((s, k) => {
        const li = document.createElement('li');
        li.style.setProperty('--k', k);
        li.innerHTML = '<i>✓</i>';
        li.appendChild(document.createTextNode(s));
        res.appendChild(li);
      });
      if (cta) {
        cta.setAttribute('data-wa', 'Hola, vengo de su página. Mi caso: ' + c.t + '. Me interesa: ' + c.s.join(', ') + '.');
        if (WHATSAPP_NUMBER) setWA(cta);
      }
      if (svg && !reduce) {
        svg.style.setProperty('--a', '-9deg');
        void svg.getBoundingClientRect();
        setTimeout(() => svg.style.setProperty('--a', '0deg'), 40);
      }
    }
    chips.forEach((b, i) => {
      b.addEventListener('click', () => elegir(i));
      b.addEventListener('keydown', e => {
        let n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % chips.length;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + chips.length) % chips.length;
        if (n !== null) { e.preventDefault(); elegir(n, true); }
      });
    });
  })();

  /* ---------- Órbita de autoridades ---------- */
  const orb = (function () {
    const o = $('#orbita'), rot = $('#o-rot');
    if (!o) return { update() {} };
    if (reduce) return { update() {} };
    return {
      update() {
        const r = o.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        const p = clamp((vh - r.top) / (vh + r.height));
        o.style.setProperty('--os', lerp(.7, 1, easeOut(clamp(p * 2))).toFixed(3));
        rot.style.setProperty('--rx', (p * 60).toFixed(1) + 'deg');
      }
    };
  })();

  /* ---------- Bento: foco de luz + inclinación 3D (solo puntero fino) ---------- */
  (function bento() {
    if (!finePointer || reduce) return;
    $$('.bcard').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        c.style.setProperty('--ty', ((x - .5) * 10).toFixed(2) + 'deg');
        c.style.setProperty('--tx', ((.5 - y) * 10).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--tx', '0deg'); c.style.setProperty('--ty', '0deg'); });
    });
  })();

  /* ---------- Para quién: lista que se enciende ---------- */
  const pq = (function () {
    const items = $$('.pq-it');
    if (!items.length || reduce) return { update() {} };
    return {
      update() {
        const first = items[0].getBoundingClientRect(), last = items[items.length - 1].getBoundingClientRect();
        if (last.bottom < -100 || first.top > vh + 100) return;
        items.forEach(it => {
          const r = it.getBoundingClientRect();
          const d = Math.abs(r.top + r.height / 2 - vh / 2) / (vh * .5);
          const v = clamp(1 - d * 1.05);
          it.style.setProperty('--o', (.22 + .78 * v).toFixed(3));
          it.style.setProperty('--tx', (12 * v).toFixed(1) + 'px');
        });
      }
    };
  })();

  /* ---------- FAQ acordeón ---------- */
  (function faq() {
    const btns = $$('.faq-it button');
    btns.forEach(b => b.addEventListener('click', () => {
      const abrir = b.getAttribute('aria-expanded') !== 'true';
      btns.forEach(o => {
        const on = o === b && abrir;
        o.setAttribute('aria-expanded', String(on));
        const p = document.getElementById(o.getAttribute('aria-controls'));
        if (p) p.classList.toggle('open', on);
      });
    }));
  })();

  /* ---------- Formulario → WhatsApp ---------- */
  (function formulario() {
    const f = $('#form'), toast = $('#toast');
    if (!f) return;
    const nombre = $('#f-nombre'), err = $('#e-nombre');
    nombre.addEventListener('input', () => { if (nombre.value.trim()) { err.textContent = ''; nombre.closest('.campo').classList.remove('invalido'); nombre.removeAttribute('aria-invalid'); } });
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!nombre.value.trim()) {
        err.textContent = 'Escriba su nombre para que podamos dirigirnos a usted.';
        nombre.closest('.campo').classList.add('invalido');
        nombre.setAttribute('aria-invalid', 'true');
        nombre.focus();
        return;
      }
      if (!WHATSAPP_NUMBER) return;
      const emp = $('#f-emp').value.trim(), serv = $('#f-serv').value || 'aún no estoy seguro de qué necesito', msg = $('#f-msg').value.trim();
      const texto = 'Hola, soy ' + nombre.value.trim() + (emp ? ' de ' + emp : '') + '. Vi su página y me interesa: ' + serv + '. ' + (msg ? msg + ' ' : '') + '¿Podemos platicar?';
      if (toast) { toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3000); }
      const w = window.open(wa(texto), '_blank', 'noopener');
      if (!w) window.location.href = wa(texto);
    });
  })();

  /* ---------- WhatsApp flotante: burbuja ---------- */
  (function burbuja() {
    const b = $('#wa-bubble');
    if (!b || !WHATSAPP_NUMBER) return;
    setTimeout(() => { b.classList.add('show'); setTimeout(() => b.classList.remove('show'), 7000); }, 6000);
  })();

  /* ---------- Pie: palabra que se rellena + encabezado + progreso ---------- */
  const fw = $('#foot-word'), hdr = $('#hdr'), heroEl = $('#inicio');
  function scrollGlobal() {
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    html.style.setProperty('--sp', clamp(sy / max).toFixed(4));
    if (hdr) hdr.classList.toggle('compact', sy > 30);
    if (heroEl && sy < vh * 1.3) heroEl.style.setProperty('--sy', sy.toFixed(0));
    if (fw && !reduce) {
      const r = fw.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) fw.style.setProperty('--fp', (clamp((vh * .95 - r.top) / (vh * .5)) * 100).toFixed(1) + '%');
    }
  }

  /* ---------- Bucle maestro ---------- */
  function update() {
    sy = window.scrollY;
    scrollGlobal();
    man.update(); serv.update(); sas.update(); met.update(); orb.update(); pq.update();
    revelarPorGeometria();
  }
  window.addEventListener('scroll', () => { dirty = true; }, { passive: true });
  function medir() {
    vw = window.innerWidth; vh = window.innerHeight;
    serv.measure(); dirty = true;
  }
  window.addEventListener('resize', () => { medir(); });
  window.addEventListener('load', medir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  function loop(now) {
    if (dirty) { dirty = false; update(); }
    hero.draw(now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
