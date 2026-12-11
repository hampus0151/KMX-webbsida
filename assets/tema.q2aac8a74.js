/* mörkt läge (tillval) v1. Knapp i headern:
   <button type="button" class="<p>-tema" data-tema-knapp aria-label="Byt till mörkt läge" aria-pressed="false">
     <svg class="tema-sol" …/> <svg class="tema-mane" …/>
   </button>
   Sparar valet i localStorage ('tema'), följer systeminställningen tills besökaren valt själv. */
(function () {
  'use strict';
  var doc = document.documentElement;
  function set(t, spara) {
    doc.setAttribute('data-theme', t); doc.style.colorScheme = t;
    if (spara) { try { localStorage.setItem('tema', t); } catch (e) {} }
    Array.prototype.forEach.call(document.querySelectorAll('[data-tema-knapp]'), function (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      b.setAttribute('aria-label', t === 'dark' ? 'Byt till ljust läge' : 'Byt till mörkt läge');
    });
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) { var c = getComputedStyle(doc).getPropertyValue('--bg').trim(); if (c) m.setAttribute('content', c); }
  }
  function init() {
    set(doc.getAttribute('data-theme') || 'light', false);
    Array.prototype.forEach.call(document.querySelectorAll('[data-tema-knapp]'), function (b) {
      b.addEventListener('click', function () { set(doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); });
    });
    try {
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        var sparat = null; try { sparat = localStorage.getItem('tema'); } catch (x) {}
        if (!sparat) set(e.matches ? 'dark' : 'light', false);
      });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
