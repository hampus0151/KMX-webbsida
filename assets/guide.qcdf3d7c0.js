/* KMX Entreprenad – guidesidornas kapitelrad (U3, guide-lasning.html). defer, bara på guidesidor.
   kit/motion sätter aria-current på kapitlet som läses (nav[data-toc]); här speglas det i raden:
   [data-toc-aktiv] = kapitlets rubrik, [data-toc-nr] = nr/antal. På pekskärm öppnas listan med ett tryck på raden. */
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('nav[data-toc]'), function (toc) {
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var aktiv = toc.querySelector('[data-toc-aktiv]'), nr = toc.querySelector('[data-toc-nr]');
    if (!links.length) return;
    var visa = function () {
      var i = 0;
      links.forEach(function (a, k) { if (a.getAttribute('aria-current')) i = k; });
      if (aktiv) aktiv.textContent = links[i].textContent;
      if (nr) nr.textContent = (i + 1) + '/' + links.length;
    };
    var mo = new MutationObserver(visa);
    links.forEach(function (a) { mo.observe(a, { attributes: true, attributeFilter: ['aria-current'] }); });
    visa();
    // Tryck på raden (inte på en länk) fäller ut/in listan; val av kapitel eller tryck utanför stänger den.
    toc.addEventListener('click', function (e) {
      if (e.target.closest('a')) { toc.classList.remove('is-open'); if (document.activeElement) document.activeElement.blur(); return; }
      toc.classList.toggle('is-open');
    });
    document.addEventListener('click', function (e) { if (!toc.contains(e.target)) toc.classList.remove('is-open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toc.classList.remove('is-open'); });
  });
})();
