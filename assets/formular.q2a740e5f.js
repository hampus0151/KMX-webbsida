/* formulär v2: skickar med fetch och går till /tack/ BARA när servern bekräftat att mejlet skickats
   (svar { ok:true, id }). Annars stannar besökaren kvar och ser felmeddelandet med telefonnummer.
   Markup: <form data-lead action="/api/kontakt" method="post"> … <p data-lead-fel hidden role="alert"></p> <button type="submit">…</button></form>
   Laddas med defer på sidor med formulär (ersätter honeypot.js – sätter även ts).
   v7.7: stöd för steg-för-steg-formulär (data-steg) och uppringning (input name="typ" value="uppringning"). */
(function () {
  'use strict';
  var t = String(Date.now());
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('input[data-hp-ts]'), function (i) { i.value = t; });
    Array.prototype.forEach.call(document.querySelectorAll('form[data-lead]'), function (f) {
      var fel = f.querySelector('[data-lead-fel]'), knapp = f.querySelector('[type="submit"]');
      // Steg för steg (designfas R3): <fieldset data-steg> per steg, knappar [data-steg-nasta] / [data-steg-tillbaka],
      // valfri förloppsrad [data-steg-bar] (style --steg 0–1) och text [data-steg-nr]. Utan JS syns alla steg.
      var steg = f.querySelectorAll('[data-steg]');
      if (steg.length > 1) {
        var nu = 0, bar = f.querySelector('[data-steg-bar]'), nr = f.querySelector('[data-steg-nr]');
        var visa = function (i, fokus) {
          nu = i; Array.prototype.forEach.call(steg, function (s, k) { s.hidden = k !== i; });
          Array.prototype.forEach.call(f.querySelectorAll('[data-steg-nasta]'), function (b) { b.hidden = i === steg.length - 1; });
          Array.prototype.forEach.call(f.querySelectorAll('[data-steg-tillbaka]'), function (b) { b.hidden = i === 0; });
          if (knapp) knapp.hidden = i !== steg.length - 1;
          if (bar) bar.style.setProperty('--steg', ((i + 1) / steg.length).toFixed(3));
          if (nr) nr.textContent = 'Steg ' + (i + 1) + ' av ' + steg.length;
          f.setAttribute('data-steg-nu', String(i + 1));
          if (fokus) { var x = steg[i].querySelector('input, select, textarea'); if (x) x.focus(); }
        };
        f.addEventListener('click', function (e) {
          var b = e.target.closest('[data-steg-nasta], [data-steg-tillbaka]'); if (!b) return; e.preventDefault();
          if (b.hasAttribute('data-steg-nasta')) {
            var ok = Array.prototype.every.call(steg[nu].querySelectorAll('input, select, textarea'), function (x) { return x.checkValidity() || (x.reportValidity(), false); });
            if (ok) visa(nu + 1, true);
          } else visa(nu - 1, true);
        });
        visa(0, false);
      }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!f.reportValidity()) return;
        var data = {}; new FormData(f).forEach(function (v, k) { data[k] = v; });
        data.sida = location.pathname;
        if (knapp) { knapp.disabled = true; knapp.setAttribute('aria-busy', 'true'); }
        if (fel) fel.hidden = true;
        var klar = function (ok) {
          if (ok) { location.href = f.getAttribute('data-tack') || '/tack/'; return; }
          if (knapp) { knapp.disabled = false; knapp.removeAttribute('aria-busy'); }
          if (fel) { fel.hidden = false; fel.textContent = f.getAttribute('data-fel') || 'Det gick inte att skicka just nu. Ring oss gärna i stället.'; fel.focus && fel.focus(); }
        };
        var skicka = function (token) {
          if (token) data['g-recaptcha-response'] = token;
          fetch(f.getAttribute('action') || '/api/kontakt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { klar(r.ok && j && j.ok && j.id); }); })
            .catch(function () { klar(false); });
        };
        var sk = document.documentElement.getAttribute('data-recaptcha');
        if (sk && window.grecaptcha && grecaptcha.execute) grecaptcha.ready(function () { grecaptcha.execute(sk, { action: 'kontakt' }).then(skicka, function () { skicka(); }); });
        else skicka();
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
