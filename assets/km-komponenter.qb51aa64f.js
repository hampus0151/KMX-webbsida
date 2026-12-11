/* KMX Entreprenad – interaktion i komponenterna. defer. Kopieras ordagrant. Ingen dekor-JS, ingen rörelse (kit/motion).
   1. Före/efter-reglaget (W1)  2. Förval av tjänst (data-tjanst)  3. Kvittot på /tack/ (A3)  4. Kartan (atlas) laddas först när den syns */
(function () {
  'use strict';
  var each = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };

  // 1. Före/efter
  each('[data-jamfor]', function (j) {
    var r = j.querySelector('input[type="range"]');
    if (!r) return;
    var satt = function () { j.style.setProperty('--pos', r.value + '%'); };
    r.addEventListener('input', satt); satt();
  });

  // 2. Knappar med data-tjanst förväljer Tjänst i formuläret
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tjanst]');
    if (!b) return;
    var s = document.querySelector('form[data-lead] select[name="tjanst"]');
    if (!s) return;
    Array.prototype.forEach.call(s.options, function (o) { if (o.text === b.getAttribute('data-tjanst')) s.value = o.value || o.text; });
  });

  // 3. Kvittot på /tack/: formuläret sparar tjänst, ort och tid (bara i den här fliken)
  each('form[data-lead]', function (f) {
    f.addEventListener('submit', function () {
      try {
        var v = function (n) { var el = f.elements[n]; return el && el.value ? el.value : ''; };
        sessionStorage.setItem('km-forfragan', JSON.stringify({ tjanst: v('tjanst'), ort: v('ort'), tid: Date.now() }));
      } catch (e) {}
    });
  });
  var kv = document.querySelector('[data-kvitto]');
  if (kv) {
    try {
      var d = JSON.parse(sessionStorage.getItem('km-forfragan') || 'null');
      if (d) {
        var s = function (sel, t) { var el = kv.querySelector(sel); if (el && t) el.textContent = t; };
        s('[data-kvitto-tjanst]', d.tjanst); s('[data-kvitto-ort]', d.ort);
        s('[data-kvitto-tid]', new Date(d.tid).toLocaleString('sv-SE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }));
      }
    } catch (e) {}
  }

  // 4. Atlaskartan: iframe[data-atlas="start|hubb"] fylls med /assets/atlas/atlas-<läge>.txt (srcdoc) först när den närmar sig skärmen.
  //    3D-terräng (three.js r128, självhostad) bara på dator utan reducerad rörelse – atlasen väljer platt karta själv under 760 px.
  //    Sajtens @font-face-regler kopieras in så att kartan använder samma självhostade typsnitt (inga externa typsnitt).
  var fonter = function () {
    var ut = [];
    Array.prototype.forEach.call(document.styleSheets, function (sh) {
      var regler; try { regler = sh.cssRules; } catch (e) { return; }
      Array.prototype.forEach.call(regler || [], function (r) {
        if (r.type !== 5) return; // CSSFontFaceRule
        ut.push(r.cssText.replace(/url\((["']?)([^"')]+)\1\)/g, function (m, q, u) { try { return 'url("' + new URL(u, sh.href || location.href).href + '")'; } catch (e) { return m; } }));
      });
    });
    return ut.length ? '<style>' + ut.join('') + '</style>' : '';
  };
  var ladda = function (ifr) {
    if (ifr.__atlas) return; ifr.__atlas = true;
    var lage = ifr.getAttribute('data-atlas');
    fetch('/assets/atlas/atlas-' + lage + '.txt').then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); }).then(function (t) {
      ifr.srcdoc = t.replace('</head>', fonter() + '</head>');
    }).catch(function () { ifr.__atlas = false; });
  };
  var kartor = document.querySelectorAll('iframe[data-atlas]');
  if (kartor.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) { ladda(x.target); io.unobserve(x.target); } }); }, { rootMargin: '300px 0px' });
      Array.prototype.forEach.call(kartor, function (k) { io.observe(k); });
    } else Array.prototype.forEach.call(kartor, ladda);
  }
})();
