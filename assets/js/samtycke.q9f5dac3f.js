/* samtycke (cookiebanner) v1, nov 2026. Samma upplägg som Svexa: Godkänn alla · Endast nödvändiga · Anpassa.
   Markup (byggs från vald variant i designfasen, komponenter/cookiebanner.html):
     <div class="<p>-cb" data-samtycke hidden role="region" aria-label="Cookieinställningar"> … text …
       <button data-samtycke-alla>Godkänn alla</button> <button data-samtycke-nodvandiga>Endast nödvändiga</button>
       <button data-samtycke-anpassa aria-expanded="false">Anpassa</button>
       <form data-samtycke-val hidden> <input type="checkbox" name="statistik"> <input type="checkbox" name="marknadsforing">
         <button type="submit">Spara val</button></form></div>
     Sidfoten: <button type="button" data-samtycke-oppna>Cookie-inställningar</button>
   Skript som kräver samtycke laddas ALDRIG direkt:
     <script type="text/plain" data-samtycke="statistik" data-src="https://www.googletagmanager.com/gtag/js?id=G-XXXX"></script>
     <script type="text/plain" data-samtycke="statistik">/* inline-kod körs först efter samtycke *​/</script>
   Kategorier: nodvandiga (alltid) · statistik · marknadsforing. <html data-samtycke-kategorier="statistik marknadsforing">
   anger vilka som finns på sajten – finns ingen visas bannern som kort information med "OK" (data-samtycke-info).
   Valet sparas i cookien em_samtycke i 12 månader (nödvändig). Google Consent Mode v2: default denied, uppdateras vid val.
   Händelse: document 'samtycke' med detail {statistik, marknadsforing}. reCAPTCHA och Leadsportal räknas som nödvändiga
   (säkerhet / leadmätning utan cookies) och redovisas i integritetspolicyn – de styrs inte av bannern. */
(function () {
  'use strict';
  var NAMN = 'em_samtycke', DAGAR = 365, VERSION = 1;
  var root = document.documentElement;
  var finns = (root.getAttribute('data-samtycke-kategorier') || '').split(/\s+/).filter(Boolean);
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (!window.gtag) window.gtag = gtag;
  window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', functionality_storage: 'granted', security_storage: 'granted', wait_for_update: 500 });

  function las() {
    var m = document.cookie.match(/(?:^|;\s*)em_samtycke=([^;]+)/);
    if (!m) return null;
    try { var v = JSON.parse(decodeURIComponent(m[1])); return v && v.v === VERSION ? v : null; } catch (e) { return null; }
  }
  function spara(val) {
    var v = { v: VERSION, statistik: !!val.statistik, marknadsforing: !!val.marknadsforing, t: Date.now() };
    document.cookie = NAMN + '=' + encodeURIComponent(JSON.stringify(v)) + ';max-age=' + DAGAR * 86400 + ';path=/;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : '');
    return v;
  }
  function tillampa(v) {
    window.gtag('consent', 'update', {
      analytics_storage: v.statistik ? 'granted' : 'denied',
      ad_storage: v.marknadsforing ? 'granted' : 'denied', ad_user_data: v.marknadsforing ? 'granted' : 'denied', ad_personalization: v.marknadsforing ? 'granted' : 'denied'
    });
    Array.prototype.forEach.call(document.querySelectorAll('script[type="text/plain"][data-samtycke]'), function (s) {
      var kat = s.getAttribute('data-samtycke');
      if (!v[kat] || s.__laddad) return;
      s.__laddad = true;
      var n = document.createElement('script');
      if (s.getAttribute('data-src')) { n.src = s.getAttribute('data-src'); n.async = true; } else { n.text = s.text; }
      s.parentNode.insertBefore(n, s.nextSibling);
    });
    root.setAttribute('data-samtycke-statistik', v.statistik ? 'ja' : 'nej');
    root.setAttribute('data-samtycke-marknadsforing', v.marknadsforing ? 'ja' : 'nej');
    document.dispatchEvent(new CustomEvent('samtycke', { detail: { statistik: v.statistik, marknadsforing: v.marknadsforing } }));
  }

  function init() {
    var b = document.querySelector('[data-samtycke]:not(script)');
    var sparat = las();
    if (sparat) tillampa(sparat);
    if (!b) return;
    var form = b.querySelector('[data-samtycke-val]');
    var anpassa = b.querySelector('[data-samtycke-anpassa]');
    if (!finns.length) b.setAttribute('data-samtycke-info', '');
    if (form) Array.prototype.forEach.call(form.querySelectorAll('input[type="checkbox"]'), function (i) {
      var rad = i.closest('[data-samtycke-kategori]') || i.parentNode;
      if (finns.indexOf(i.name) < 0) rad.hidden = true;
    });
    function visa(fokus) {
      var v = las() || { statistik: false, marknadsforing: false };
      if (form) Array.prototype.forEach.call(form.querySelectorAll('input[type="checkbox"]'), function (i) { i.checked = !!v[i.name]; });
      b.hidden = false; b.classList.add('is-in');
      if (fokus) { var f = b.querySelector('button'); if (f) f.focus(); }
    }
    function stang(v) { tillampa(spara(v)); b.classList.remove('is-in'); b.hidden = true; if (form) form.hidden = true; if (anpassa) anpassa.setAttribute('aria-expanded', 'false'); }
    b.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-samtycke-alla')) stang({ statistik: finns.indexOf('statistik') > -1, marknadsforing: finns.indexOf('marknadsforing') > -1 });
      else if (t.hasAttribute('data-samtycke-nodvandiga')) stang({ statistik: false, marknadsforing: false });
      else if (t.hasAttribute('data-samtycke-anpassa') && form) { form.hidden = !form.hidden; t.setAttribute('aria-expanded', String(!form.hidden)); if (!form.hidden) { var c = form.querySelector('input:not([disabled])'); if (c) c.focus(); } }
    });
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); var d = new FormData(form); stang({ statistik: d.has('statistik'), marknadsforing: d.has('marknadsforing') }); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sparat) { b.hidden = true; } });
    Array.prototype.forEach.call(document.querySelectorAll('[data-samtycke-oppna]'), function (k) { k.addEventListener('click', function () { visa(true); }); });
    if (!sparat) visa(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
