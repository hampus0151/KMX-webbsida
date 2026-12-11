/**
 * Effektiv Kundportal — Lead Tracker (Lovable-edition)
 *
 * Usage:
 *   <script src="https://leadsportal.effektivmedia.se/tracker.js"
 *           data-customer-token="YOUR_TOKEN"
 *           defer></script>
 *
 * Tracks (mirrors WP-pluginet 1:1):
 *   - Form submissions (name / email / phone / message)
 *   - Phone clicks (tel:)
 *   - External link clicks (book_direct / maps / external_link)
 */
(function () {
  'use strict';

  var script = document.currentScript ||
    (function () {
      var s = document.getElementsByTagName('script');
      return s[s.length - 1];
    })();

  var TOKEN = script && script.getAttribute('data-customer-token');
  if (!TOKEN) {
    console.warn('[lead-tracker] Missing data-customer-token — tracking disabled');
    return;
  }

  var ENDPOINT = 'https://qqimcbahfbuneynqaxtx.supabase.co/functions/v1/webhook-lead-public';
  var DEDUP_MS = 30000; // 30s client-side dedup
  var recent = {};

  function imageFallback(type, data) {
    try {
      var payload = JSON.stringify({
        customer_token: TOKEN,
        type: type,
        data: data,
        origin: window.location.origin,
        page_url: window.location.href,
        page_title: document.title || '',
        user_agent: navigator.userAgent,
      });
      var img = new Image(1, 1);
      img.referrerPolicy = 'no-referrer-when-downgrade';
      img.src = ENDPOINT + '?p=' + encodeURIComponent(payload) + '&t=' + Date.now();
    } catch (e) {}
  }

  function send(type, data) {
    try {
      var key = type + '|' + (data.url || data.phone_number || JSON.stringify(data));
      var now = Date.now();
      if (recent[key] && now - recent[key] < DEDUP_MS) return;
      recent[key] = now;

      var body = JSON.stringify({
        customer_token: TOKEN,
        type: type,
        data: data,
        origin: window.location.origin,
        page_url: window.location.href,
        page_title: document.title || '',
        user_agent: navigator.userAgent,
      });

      if (type === 'register') {
        fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: body,
          keepalive: true,
        }).catch(function () { imageFallback(type, data); });
        setTimeout(function () { imageFallback(type, data); }, 1200);
        return;
      }

      if (navigator.sendBeacon) {
        // text/plain is CORS-safelisted; edge function parses JSON from body
        var blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
        var ok = navigator.sendBeacon(ENDPOINT, blob);
        if (ok) return;
      }
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: body,
        keepalive: true,
      }).catch(function () {});
    } catch (e) {
      // never block site
    }
  }

  function isInternal(url) {
    try {
      var u = new URL(url, window.location.href);
      return u.hostname === window.location.hostname;
    } catch (e) {
      return true;
    }
  }

  function isBooking(url) {
    var k = ['boka', 'booking', 'book', 'reservation', 'reservera', 'bokning', 'reserve'];
    var lower = url.toLowerCase();
    return k.some(function (w) { return lower.indexOf(w) >= 0; });
  }

  function classifyLink(href) {
    if (href.indexOf('maps.google') >= 0 || href.indexOf('goo.gl/maps') >= 0) return 'maps';
    if (isBooking(href)) return 'book_direct';
    return 'external_link';
  }

  // ---- Click tracking (capture-phase to survive Divi etc.) ----
  document.addEventListener('click', function (e) {
    var el = e.target;
    while (el && el.nodeType === 1 && el.tagName !== 'A') el = el.parentNode;
    if (!el || el.tagName !== 'A') return;

    var href = el.getAttribute('href') || '';
    var text = (el.textContent || '').trim().slice(0, 200);

    if (href.indexOf('tel:') === 0) {
      send('phone', {
        phone_number: href.replace('tel:', ''),
        url: href,
        button_text: text,
        page_url: window.location.href,
      });
      return;
    }

    if (href.indexOf('http') === 0 && !isInternal(href)) {
      send(classifyLink(href), {
        url: href,
        button_text: text,
        page_url: window.location.href,
      });
    }
  }, true);

  // ---- Form tracking ----
  function fieldMatches(el, names) {
    var hay = [
      el.getAttribute('name') || '',
      el.getAttribute('id') || '',
      el.getAttribute('placeholder') || '',
      el.getAttribute('aria-label') || '',
      el.getAttribute('data-label') || '',
    ].join(' ').toLowerCase();
    try {
      var id = el.getAttribute('id');
      if (id) {
        var lbl = document.querySelector('label[for="' + id + '"]');
        if (lbl) hay += ' ' + (lbl.textContent || '').toLowerCase();
      }
      var parentLabel = el.closest && el.closest('label');
      if (parentLabel) hay += ' ' + (parentLabel.textContent || '').toLowerCase();
      var wrap = el.closest && el.closest('.everest-forms-field, .wpforms-field, .gfield, .form-field, .field, .wpcf7-form-control-wrap');
      if (wrap) {
        var wlbl = wrap.querySelector('label');
        if (wlbl) hay += ' ' + (wlbl.textContent || '').toLowerCase();
      }
    } catch (e) {}
    return names.some(function (n) { return hay.indexOf(n) >= 0; });
  }

  function pickField(form, names) {
    var inputs = form.querySelectorAll('input, textarea');
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      var t = (el.type || '').toLowerCase();
      if (t === 'hidden' || t === 'submit' || t === 'button' || t === 'checkbox' || t === 'radio' || t === 'file') continue;
      if (!el.value || !el.value.trim()) continue;
      if (fieldMatches(el, names)) return el.value.trim();
    }
    return '';
  }

  function extractFormData(form) {
    var data = {
      name: pickField(form, ['name', 'namn', 'fullname', 'full_name', 'fname', 'first_name', 'förnamn', 'fornamn']),
      email: pickField(form, ['email', 'mail', 'e-post', 'epost', 'e_post']),
      phone: pickField(form, ['phone', 'tel', 'telefon', 'mobile', 'mobil', 'nummer']),
      message: pickField(form, ['message', 'meddelande', 'msg', 'comments', 'kommentar', 'fråga', 'fraga', 'beskriv']),
      form_name: form.getAttribute('name') || form.getAttribute('id') || form.className || '',
      page_url: window.location.href,
    };

    if (!data.email) {
      var em = form.querySelector('input[type="email"]');
      if (em && em.value) data.email = em.value.trim();
    }
    if (!data.phone) {
      var ph = form.querySelector('input[type="tel"]');
      if (ph && ph.value) data.phone = ph.value.trim();
    }
    if (!data.message) {
      var ta = form.querySelector('textarea');
      if (ta && ta.value) data.message = ta.value.trim();
    }
    if (!data.name) {
      var txt = form.querySelectorAll('input[type="text"]');
      for (var j = 0; j < txt.length; j++) {
        var v = (txt[j].value || '').trim();
        if (!v) continue;
        if (v === data.email || v === data.phone) continue;
        var n = ((txt[j].name || '') + ' ' + (txt[j].id || '') + ' ' + (txt[j].placeholder || '')).toLowerCase();
        if (/subject|ämne|amne|company|företag|foretag|address|adress|city|stad|zip|post|url|website|hemsida/.test(n)) continue;
        data.name = v;
        break;
      }
    }

    var extras = {};
    var inputs = form.querySelectorAll('input, textarea, select');
    inputs.forEach(function (inp) {
      var n = (inp.name || inp.id || '').toLowerCase();
      if (!n) return;
      if (/name|email|mail|epost|phone|tel|mobil|message|meddelande|comment|nonce|token|honeypot|hp_|recaptcha|captcha/.test(n)) return;
      var t = (inp.type || '').toLowerCase();
      if (t === 'hidden' || t === 'password' || t === 'submit' || t === 'button') return;
      if (inp.value && inp.value.trim()) extras[n] = inp.value.trim().slice(0, 500);
    });
    if (Object.keys(extras).length) data.extra_fields = extras;

    return data;
  }

  function trackForm(form) {
    if (!form || form.tagName !== 'FORM') return;
    var data = extractFormData(form);
    if (!data.name && !data.email && !data.phone && !data.message) return;
    send('contact_form', data);
  }

  document.addEventListener('submit', function (e) {
    trackForm(e.target);
  }, true);

  // ---- AJAX-based form hooks (Everest Forms / WPForms / CF7) ----
  try {
    function hookJQuery() {
      if (!window.jQuery) return false;
      var $ = window.jQuery;
      $(document).on('everest_forms_submit_success_message_render everest_forms_after_success_message', function (e, data) {
        var f = (data && data.form && data.form[0]) || document.querySelector('form.everest-form');
        if (f) trackForm(f);
      });
      $(document).on('wpformsAjaxSubmitSuccess', function (e) {
        if (e && e.target) trackForm(e.target);
      });
      return true;
    }
    if (!hookJQuery()) {
      // jQuery may load after us — retry shortly
      var tries = 0;
      var iv = setInterval(function () {
        if (hookJQuery() || ++tries > 20) clearInterval(iv);
      }, 500);
    }
    document.addEventListener('wpcf7mailsent', function (e) {
      if (e && e.target) trackForm(e.target);
    });
  } catch (e) {}

  // ---- Manual API for React/SPA forms that bypass native <form> submit ----
  // Usage:
  //   window.leadTracker && window.leadTracker.track({
  //     name, email, phone, message, extra_fields: { ... }
  //   });
  window.leadTracker = {
    track: function (data) {
      try {
        if (!data || typeof data !== 'object') return;
        var payload = {
          name: (data.name || '').toString().trim(),
          email: (data.email || '').toString().trim(),
          phone: (data.phone || '').toString().trim(),
          message: (data.message || '').toString().trim(),
          form_name: (data.form_name || '').toString(),
          page_url: window.location.href,
        };
        if (!payload.name && !payload.email && !payload.phone && !payload.message) return;
        if (data.extra_fields && typeof data.extra_fields === 'object') {
          payload.extra_fields = data.extra_fields;
        }
        send('contact_form', payload);
      } catch (e) {}
    },
  };

  // ---- Auto-register domain on first pageview ----
  try {
    send('register', { page_url: window.location.href, page_title: document.title || '' });
  } catch (e) {}
})();
