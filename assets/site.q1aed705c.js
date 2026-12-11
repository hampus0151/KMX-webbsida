/* site.js – laddas med defer på sidor med formulär.
   reCAPTCHA v3 (api.js) laddas först när besökaren börjar använda ett formulär (§10).
   (kit/motion startas av det inline-skriptet i <head>, se build.mjs.) */
(function () {
  'use strict';
  var key = document.documentElement.getAttribute('data-recaptcha');
  if (!key || !document.querySelector('form[data-lead]')) return;
  var laddad = false;
  function ladda(e) {
    if (laddad || !e.target.closest || !e.target.closest('form[data-lead]')) return;
    laddad = true;
    var s = document.createElement('script');
    s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(key);
    s.async = true;
    document.head.appendChild(s);
  }
  document.addEventListener('focusin', ladda);
  document.addEventListener('pointerdown', ladda);
})();
