/* KMX Entreprenad – header (M1 megameny), mobilmeny och flytande kontaktknapp (X2). defer. Kopieras ordagrant.
   Ingen rörelse här – all rörelse går via kit/motion (data-motion). */
(function () {
  'use strict';
  var html = document.documentElement;
  var nav = document.querySelector('.km-nav');
  if (nav) {
    var dd = nav.querySelectorAll('.km-nav__dd');
    var stang = function (utom) {
      Array.prototype.forEach.call(dd, function (b) {
        if (b === utom) return;
        b.setAttribute('aria-expanded', 'false');
        var p = document.getElementById(b.getAttribute('aria-controls'));
        if (p) p.hidden = true;
      });
    };
    Array.prototype.forEach.call(dd, function (b) {
      var p = document.getElementById(b.getAttribute('aria-controls'));
      if (!p) return;
      b.addEventListener('click', function () {
        var oppen = b.getAttribute('aria-expanded') === 'true';
        stang(b);
        b.setAttribute('aria-expanded', String(!oppen));
        p.hidden = oppen;
        if (!oppen) { var f = p.querySelector('a'); if (f && b.__tangent) f.focus(); }
      });
      b.addEventListener('keydown', function (e) { b.__tangent = e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown'; if (e.key === 'ArrowDown') { e.preventDefault(); b.click(); } });
    });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) stang(); });
    nav.addEventListener('focusout', function (e) { if (e.relatedTarget && !nav.contains(e.relatedTarget)) stang(); });

    var burger = nav.querySelector('.km-nav__burger'), mnav = document.getElementById('km-mnav');
    var mobil = function (oppna) {
      if (!burger || !mnav) return;
      burger.setAttribute('aria-expanded', String(oppna));
      burger.setAttribute('aria-label', oppna ? 'Stäng meny' : 'Öppna meny');
      mnav.hidden = !oppna;
      html.classList.toggle('km-nav-open', oppna);
      nav.classList.toggle('is-open', oppna);
      if (oppna) { var a = mnav.querySelector('a,button'); if (a) a.focus(); } else burger.focus();
    };
    if (burger) burger.addEventListener('click', function () { mobil(burger.getAttribute('aria-expanded') !== 'true'); });
    if (mnav) mnav.addEventListener('click', function (e) {
      var g = e.target.closest('.km-mnav__grupp');
      if (g) { var u = document.getElementById(g.getAttribute('aria-controls')); var o = g.getAttribute('aria-expanded') === 'true'; g.setAttribute('aria-expanded', String(!o)); if (u) u.hidden = o; return; }
      if (e.target.closest('a')) mobil(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (burger && burger.getAttribute('aria-expanded') === 'true') mobil(false);
      var oppen = nav.querySelector('.km-nav__dd[aria-expanded="true"]');
      if (oppen) { stang(); oppen.focus(); }
    });
    window.addEventListener('resize', function () { if (innerWidth > 980 && burger && burger.getAttribute('aria-expanded') === 'true') mobil(false); });

    // Kundändringar 1: på startsidan ligger headern transparent ovanpå heron (km-nav--hero) och blir vit (is-solid) så fort
    // sidan scrollats. Ett passivt scroll-lyssnande som bara byter en klass – ingen layoutläsning.
    if (nav.classList.contains('km-nav--hero')) {
      var solid = function () { nav.classList.toggle('is-solid', (window.scrollY || html.scrollTop) > 24); };
      window.addEventListener('scroll', solid, { passive: true });
      solid();
    }
  }

  var fab = document.querySelector('.km-x2__fab');
  if (fab) {
    var lista = document.getElementById(fab.getAttribute('aria-controls'));
    var oppnaTxt = fab.getAttribute('aria-label'), stangTxt = fab.getAttribute('data-label-oppen') || oppnaTxt;
    var satt = function (oppen) { fab.setAttribute('aria-expanded', String(oppen)); fab.setAttribute('aria-label', oppen ? stangTxt : oppnaTxt); if (lista) lista.hidden = !oppen; };
    fab.addEventListener('click', function () { satt(fab.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fab.getAttribute('aria-expanded') === 'true') { satt(false); fab.focus(); } });
    document.addEventListener('click', function (e) { if (!fab.parentNode.contains(e.target)) satt(false); });
  }
})();
