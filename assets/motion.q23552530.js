/* Motionbibliotek v4 (okt 2026) – se motion.css för typer.
   Laddas med defer. Kräver head-snippeten i motion-head.html. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var REVEAL = ['fade-up', 'fade-in', 'slide-left', 'slide-right', 'scale-in', 'clip-reveal', 'mask-up', 'line-draw', 'stagger', 'counter', 'karta', 'split-up'];
  /* pin-steps hanteras separat (inte reveal) */
  var AMBIENT = ['float', 'drift', 'flow', 'pulse', 'marquee'];

  function types(el) { return (el.getAttribute('data-motion') || '').split(/\s+/).filter(Boolean); }
  function isReveal(el) { return types(el).some(function (t) { return REVEAL.indexOf(t) !== -1; }); }

  /* ---------- Siffror ---------- */
  function parseNum(text) {
    var m = text.replace(/ /g, ' ').match(/^(\D*?)(\d[\d ]*(?:[.,]\d+)?)(.*)$/);
    if (!m) return null;
    var raw = m[2].replace(/ /g, '');
    var dec = (raw.split(/[.,]/)[1] || '').length;
    return { pre: m[1], val: parseFloat(raw.replace(',', '.')), dec: dec, sep: raw.indexOf(',') !== -1 ? ',' : '.', post: m[3] };
  }
  function fmt(n, p) {
    var s = n.toFixed(p.dec).replace('.', p.sep);
    var parts = s.split(p.sep);
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return p.pre + parts.join(p.sep) + p.post;
  }
  function runCounter(el) {
    var p = el.__num || (el.__num = parseNum(el.textContent.trim()));
    if (!p || reduce) return;
    var dur = parseInt(el.getAttribute('data-duration') || '1400', 10), t0 = null;
    el.textContent = fmt(0, p);
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(p.val * e, p);
      if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(p.val, p);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Reveal ---------- */
  function show(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    if (types(el).indexOf('counter') !== -1) runCounter(el);
  }

  /* Ordvis uppdelning för split-up och text-scrub: orden läggs i <span class="w"><span>ord</span></span>.
     Texten finns kvar som vanlig text (samma ord, samma ordning) – Google och skärmläsare läser rubriken normalt. */
  function splitWords(el) {
    if (el.__split) return; el.__split = true;
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--wi', i++);
            var inner = document.createElement('span'); inner.textContent = p; w.appendChild(inner); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !/^(svg|img|br)$/i.test(n.tagName)) walk(n);
      });
    })(el);
    el.style.setProperty('--wn', i);
  }

  function init() {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-motion]'));
    els.forEach(function (el) { var t = types(el); if (t.indexOf('split-up') !== -1 || t.indexOf('text-scrub') !== -1) splitWords(el); });

    els.forEach(function (el) {
      if (types(el).indexOf('stagger') !== -1) {
        Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--i', i); });
      }
    });

    var reveals = els.filter(isReveal);
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      reveals.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < 0) { show(el); return; } /* redan passerat (t.ex. ankarlänk) */
        io.observe(el);
      });
    }

    /* ---------- Skyddsnät: inget får fastna dolt ----------
       Allt som ligger ovanför skärmens nederkant visas efter 2,5 s och vid varje scrollstopp,
       även om IntersectionObserver missat det (iframe, skalad ram, display-byte). */
    var sweep = function () {
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return; /* dold meny o.d. – visas när den öppnas */
        if (r.top < vh) show(el);
      });
    };
    setTimeout(sweep, 2500);
    var st;
    window.addEventListener('scroll', function () { clearTimeout(st); st = setTimeout(sweep, 180); }, { passive: true });
    window.__motionCheck = function () {
      sweep();
      return reveals.filter(function (el) { var r = el.getBoundingClientRect(); return !el.classList.contains('is-in') && r.top < window.innerHeight && r.height > 0; }).length;
    };

    /* ---------- Ambient: kör bara synliga loopar ---------- */
    var amb = els.filter(function (el) { return types(el).some(function (t) { return AMBIENT.indexOf(t) !== -1; }); });
    amb.forEach(function (el) {
      if (types(el).indexOf('marquee') !== -1 && !el.querySelector('.marquee-track')) {
        var tr = document.createElement('div'); tr.className = 'marquee-track';
        while (el.firstChild) tr.appendChild(el.firstChild);
        var kids = Array.prototype.slice.call(tr.children);
        kids.forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('a,button').forEach(function (a) { a.tabIndex = -1; }); tr.appendChild(k); });
        el.appendChild(tr);
      }
    });
    if (!reduce && amb.length) {
      if ('IntersectionObserver' in window) {
        var aio = new IntersectionObserver(function (es) { es.forEach(function (en) { en.target.classList.toggle('is-live', en.isIntersecting); }); }, { rootMargin: '100px' });
        amb.forEach(function (el) { aio.observe(el); });
      } else amb.forEach(function (el) { el.classList.add('is-live'); });
    }

    /* ---------- Pekare: tilt och spotlight (bara mus) ---------- */
    if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      els.forEach(function (el) {
        var t = types(el), tilt = t.indexOf('tilt') !== -1, spot = t.indexOf('spotlight') !== -1;
        if (!tilt && !spot) return;
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          if (spot) { el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%'); }
          if (tilt) { el.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - y) * 7).toFixed(2) + 'deg'); }
        });
        el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
      });
    }

    /* ---------- v3: scroll och navigering ---------- */
    var header = document.querySelector('header');
    var bottombar = document.querySelector('[data-bottombar]');
    var setVars = function () {
      if (header) doc.style.setProperty('--header-h', Math.round(header.getBoundingClientRect().height) + 'px');
      var bb = bottombar && getComputedStyle(bottombar).display !== 'none' ? bottombar.getBoundingClientRect().height : 0;
      doc.style.setProperty('--totop-bottom', Math.round(bb) + 'px');
    };
    setVars();
    window.addEventListener('resize', setVars);

    var hideHeader = document.querySelector('[data-header-hide]');
    var mobile = window.matchMedia('(max-width: 760px)');
    var totop = document.querySelector('[data-totop]');
    var progress = Array.prototype.slice.call(document.querySelectorAll('[data-progress]'));
    var lastY = window.scrollY, sTick = false;
    var menyOppen = function () {
      return hideHeader && (hideHeader.classList.contains('is-open') || !!hideHeader.querySelector('[aria-expanded="true"]') || document.documentElement.classList.contains('menu-open') || document.body.classList.contains('menu-open'));
    };
    var onScroll = function () {
      var y = window.scrollY, vh = window.innerHeight, dh = document.documentElement.scrollHeight;
      if (hideHeader) {
        if (!mobile.matches || menyOppen() || y < 120) hideHeader.classList.remove('is-hidden');
        else if (y > lastY + 6) hideHeader.classList.add('is-hidden');
        else if (y < lastY - 6) hideHeader.classList.remove('is-hidden');
      }
      if (totop) {
        totop.classList.toggle('is-visible', y > vh * 1.5);
        totop.style.setProperty('--p', Math.min(1, y / Math.max(1, dh - vh)).toFixed(3));
      }
      progress.forEach(function (bar) {
        var t = bar.getAttribute('data-progress'), el = t ? document.querySelector(t) : null, p;
        if (el) { var r = el.getBoundingClientRect(); p = (vh * 0.3 - r.top) / Math.max(1, r.height - vh * 0.4); }
        else p = y / Math.max(1, dh - vh);
        bar.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
      });
      lastY = y; sTick = false;
    };
    window.addEventListener('scroll', function () { if (!sTick) { sTick = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
    if (totop) totop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      var target = document.querySelector('main h1') || document.querySelector('a, button');
      if (target) { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    });

    /* Innehållsförteckning: aria-current på avsnittet som läses (sista rubriken ovanför 30 % av fönstret) */
    var tocs = Array.prototype.map.call(document.querySelectorAll('nav[data-toc]'), function (toc) {
      var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
      return links.map(function (a) { return { a: a, h: document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))) }; }).filter(function (x) { return x.h; });
    });
    var markToc = function () {
      var lim = window.innerHeight * 0.3;
      tocs.forEach(function (list) {
        var cur = null;
        list.forEach(function (x) { if (x.h.getBoundingClientRect().top <= lim) cur = x; });
        if (!cur && list.length) cur = list[0];
        list.forEach(function (x) { if (x === cur) x.a.setAttribute('aria-current', 'true'); else x.a.removeAttribute('aria-current'); });
      });
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(markToc); }, { passive: true });
    markToc();

    /* Swipe-prickar */
    Array.prototype.forEach.call(document.querySelectorAll('[data-swipe]'), function (list) {
      var dots = list.nextElementSibling && list.nextElementSibling.hasAttribute('data-swipe-dots') ? list.nextElementSibling : null;
      if (!dots) return;
      var items = Array.prototype.slice.call(list.children);
      dots.innerHTML = '';
      items.forEach(function (it, i) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Visa ' + (i + 1) + ' av ' + items.length);
        b.addEventListener('click', function () { list.scrollTo({ left: it.offsetLeft - list.offsetLeft - parseFloat(getComputedStyle(list).paddingLeft || 0), behavior: reduce ? 'auto' : 'smooth' }); });
        dots.appendChild(b);
      });
      var mark = function () {
        var best = 0, bd = Infinity;
        items.forEach(function (it, i) { var d = Math.abs(it.getBoundingClientRect().left - list.getBoundingClientRect().left); if (d < bd) { bd = d; best = i; } });
        Array.prototype.forEach.call(dots.children, function (b, i) { if (i === best) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      };
      list.addEventListener('scroll', function () { requestAnimationFrame(mark); }, { passive: true });
      mark();
    });

    /* Pin-steps: aktivt steg styr bilden (desktop) */
    els.filter(function (el) { return types(el).indexOf('pin-steps') !== -1; }).forEach(function (wrap) {
      var steps = Array.prototype.slice.call(wrap.querySelectorAll('[data-pin-step]'));
      var vis = wrap.querySelector('[data-pin-visual]');
      var pics = vis ? Array.prototype.slice.call(vis.children) : [];
      var set = function (i) {
        steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
        pics.forEach(function (p, k) { p.classList.toggle('is-active', k === Math.min(i, pics.length - 1)); });
      };
      set(0);
      if (!('IntersectionObserver' in window)) return;
      var pio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) set(steps.indexOf(en.target)); }); }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { pio.observe(s); });
    });

    /* ---------- Parallax ---------- */
    var px = reduce ? [] : els.filter(function (el) { return types(el).indexOf('parallax-soft') !== -1; });
    if (px.length) {
      var ticking = false;
      var update = function () {
        var vh = window.innerHeight;
        px.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          var f = parseFloat(el.getAttribute('data-parallax') || '0.08');
          var y = ((r.top + r.height / 2) - vh / 2) * -f;
          y = Math.max(-40, Math.min(40, y));
          el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
        });
        ticking = false;
      };
      window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      window.addEventListener('resize', update);
      update();
    }

    /* ---------- Årtal i sidfot ---------- */
    Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
      el.textContent = String(new Date().getFullYear());
    });

    /* ---------- v4: text-scrub – orden fylls i takt med scrollen ---------- */
    var scrubs = reduce ? [] : els.filter(function (el) { return types(el).indexOf('text-scrub') !== -1; });
    if (scrubs.length) {
      var sTick2 = false;
      var scrub = function () {
        var vh = window.innerHeight;
        scrubs.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -100 || r.top > vh + 100) return;
          var p = (vh * 0.85 - r.top) / (vh * 0.5 + r.height * 0.5);
          el.style.setProperty('--sp', Math.max(0, Math.min(1, p)).toFixed(3));
          var n = parseInt(el.style.getPropertyValue('--wn') || '1', 10), lit = Math.round(Math.max(0, Math.min(1, p)) * n);
          Array.prototype.forEach.call(el.querySelectorAll('.w'), function (w, k) { w.classList.toggle('is-lit', k < lit); });
        });
        sTick2 = false;
      };
      window.addEventListener('scroll', function () { if (!sTick2) { sTick2 = true; requestAnimationFrame(scrub); } }, { passive: true });
      scrub();
    }

    /* ---------- v4: bildspel med räknare ---------- */
    Array.prototype.forEach.call(document.querySelectorAll('[data-slides]'), function (box) {
      var slides = Array.prototype.slice.call(box.querySelectorAll('[data-slide]')), i = 0;
      var num = box.querySelector('[data-slides-num]');
      var go = function (k) {
        i = (k + slides.length) % slides.length;
        slides.forEach(function (s, j) { s.classList.toggle('is-aktiv', j === i); s.setAttribute('aria-hidden', j === i ? 'false' : 'true'); if ('inert' in s) s.inert = j !== i; });
        if (num) num.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      };
      var prev = box.querySelector('[data-slides-prev]'), next = box.querySelector('[data-slides-next]');
      if (prev) prev.addEventListener('click', function () { go(i - 1); });
      if (next) next.addEventListener('click', function () { go(i + 1); });
      box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); });
      var x0 = null;
      box.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
      box.addEventListener('pointerup', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 40) go(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
      box.classList.add('slides-js');
      go(0);
    });

    /* ---------- v4: pekare (bara mus, valt i designfasen) ---------- */
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!reduce && fine) {
      els.filter(function (el) { return types(el).indexOf('magnetic') !== -1; }).forEach(function (el) {
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect();
          el.style.setProperty('--mgx', ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + 'px');
          el.style.setProperty('--mgy', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
        });
        el.addEventListener('pointerleave', function () { el.style.setProperty('--mgx', '0px'); el.style.setProperty('--mgy', '0px'); });
      });
      if (document.documentElement.hasAttribute('data-cursor')) emPekare({ zon: function () { return document.documentElement; }, aktiv: function () { return true; } });
    }

    window.__motionOK = true;
    doc.classList.add('motion-ready');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* pekare v2. emPekare({ zon: target => element med data-cursor eller null, aktiv: () => bool }) */
function emPekare(o) {
  if (window.__emPekare || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  window.__emPekare = true;
  var V = ['--cursor', '--cursor-2', '--cursor-text', '--cursor-size', '--cursor-ring', '--cursor-border', '--cursor-radius', '--f-body'];
  var r = document.createElement('div'); r.className = 'em-cur'; r.setAttribute('aria-hidden', 'true');
  r.innerHTML = '<i class="em-cur__dot"></i><i class="em-cur__ring"><span></span></i>' + new Array(9).join('<i class="em-cur__t"></i>');
  document.body.appendChild(r);
  var dot = r.children[0], ring = r.children[1], lab = ring.firstChild, svans = Array.prototype.slice.call(r.querySelectorAll('.em-cur__t'));
  svans.forEach(function (t, i) { t.style.setProperty('--o', (0.55 - i * 0.06).toFixed(2)); });
  var tx = -300, ty = -300, dx = tx, dy = ty, rx = tx, ry = ty, typ = '', lag = 0.18, mal = null, pts = svans.map(function () { return { x: -300, y: -300 }; });
  window.addEventListener('pointermove', function (e) {
    tx = e.clientX; ty = e.clientY;
    var z = o.zon(e.target), nt = z && o.aktiv() ? z.getAttribute('data-cursor') : '';
    if (nt !== typ) {
      typ = nt; r.className = 'em-cur' + (typ ? ' em-cur--' + typ + ' is-on' : '');
      if (z) { var cs = getComputedStyle(z); V.forEach(function (n) { var v = cs.getPropertyValue(n).trim(); if (v) r.style.setProperty(n, v); else r.style.removeProperty(n); }); lag = parseFloat(cs.getPropertyValue('--cursor-lag')) || 0.18; }
    }
    if (!typ) return;
    var t = e.target.closest ? e.target.closest('a, button, [data-cursor-label], input, textarea, select, label') : null;
    var l = t && t.closest('[data-cursor-label]'), txt = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    r.classList.toggle('is-link', !!t && !l && !txt); r.classList.toggle('is-label', !!l); r.classList.toggle('is-text', !!txt);
    lab.textContent = l ? l.getAttribute('data-cursor-label') : (typ === 'etikett' && t && !txt ? (t.getAttribute('data-cursor-text') || (/^tel:/.test(t.getAttribute('href') || '') ? 'Ring' : '→')) : '');
    mal = typ === 'ram' && t && !l && !txt ? t : null;
  }, { passive: true });
  document.addEventListener('pointerleave', function () { typ = ''; r.className = 'em-cur'; });
  (function loop() {
    var mx = tx, my = ty;
    if (mal && mal.isConnected) {
      var b = mal.getBoundingClientRect(); mx = b.left + b.width / 2; my = b.top + b.height / 2;
      ring.style.width = b.width + 12 + 'px'; ring.style.height = b.height + 12 + 'px'; ring.style.borderRadius = getComputedStyle(mal).borderRadius;
    } else if (ring.style.width) { ring.style.width = ring.style.height = ring.style.borderRadius = ''; }
    dx += (tx - dx) * 0.6; dy += (ty - dy) * 0.6; rx += (mx - rx) * (mal ? 0.3 : lag); ry += (my - ry) * (mal ? 0.3 : lag);
    dot.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) translate(-50%,-50%)';
    ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0) translate(-50%,-50%)';
    if (typ === 'svans') { var px = tx, py = ty; pts.forEach(function (p, i) { p.x += (px - p.x) * 0.38; p.y += (py - p.y) * 0.38; svans[i].style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + (1 - i * 0.09).toFixed(2) + ')'; px = p.x; py = p.y; }); }
    requestAnimationFrame(loop);
  })();
}
