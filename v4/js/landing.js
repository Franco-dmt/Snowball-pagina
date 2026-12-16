/* Snowball v4: modal único, captura de atribución, envío a HubSpot (opcional) y agenda con medición.
   Flujo: clic en cualquier [data-book] -> modal -> 3 campos -> Lead -> calendario prellenado -> Schedule.
   Por defecto usa el mismo HubSpot Meetings de snowballpartners.co; se puede cambiar a Calendly. */
(function () {
  'use strict';

  /* ===== CONFIG (llenar antes de publicar) ===== */
  var CONFIG = {
    blockFreeEmail: true,                 // pide correo de empresa (como Dinametra)
    hubspotPortalId: '',                  // ej. '12345678'; vacío = no se envía a HubSpot
    hubspotFormGuid: '',                  // GUID del formulario de HubSpot
    scheduler: 'hubspot',                 // 'hubspot' o 'calendly'
    hubspotMeetingsUrl: 'https://meetings.hubspot.com/dmallmann/snowball-rotador',
    calendlyUrl: 'https://calendly.com/d/cqcm-7j9-w2z/snowball-partners-web',
    prefill: true                         // pasa nombre y correo al calendario
  };
  var FREE = /@(gmail|hotmail|outlook|live|yahoo|icloud|aol|protonmail|msn)\./i;

  window.dataLayer = window.dataLayer || [];
  function track(event, data) {
    var o = { event: event };
    for (var k in data) o[k] = data[k];
    window.dataLayer.push(o);
  }
  function fb(ev, params) { if (typeof window.fbq === 'function') window.fbq('track', ev, params || {}); }

  /* ===== Atribución: UTMs, click IDs y primer toque ===== */
  var qs = new URLSearchParams(location.search);
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'ttclid'];
  var store = {};
  try { store = JSON.parse(localStorage.getItem('sb_attr') || '{}'); } catch (e) { store = {}; }
  KEYS.forEach(function (k) { if (qs.get(k)) store[k] = qs.get(k); });
  if (!store.first_url) {
    store.first_url = location.origin + location.pathname;
    store.first_date = new Date().toISOString();
    store.first_referrer = document.referrer || '';
  }
  try { localStorage.setItem('sb_attr', JSON.stringify(store)); } catch (e) {}

  /* ===== Modal ===== */
  var root = document.getElementById('bk');
  var card = root.querySelector('.bk-card');
  var form = document.getElementById('lead-form');
  var step2 = root.querySelector('.bk-step2');
  var cal = root.querySelector('.bk-cal');
  var lastFocus = null, isOpen = false, lead = null, scheduled = false;

  function lock(on) {
    var sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.classList.toggle('bk-lock', on);
    document.body.style.paddingRight = on && sbw > 0 ? sbw + 'px' : '';
  }
  function showStep(n) {
    var two = n === 2;
    form.hidden = two; step2.hidden = !two;
    var st = root.querySelectorAll('.bk-steps li'); if (st.length) { st[0].classList.toggle('on', !two); st[1].classList.toggle('on', two); }
    root.classList.toggle('is-step2', two);
    if (two) mountCalendly();
  }
  function mountCalendly() {
    cal.innerHTML = '';
    var url, p = [];
    var first = lead ? lead.nombre.split(' ')[0] : '', last = lead ? lead.nombre.split(' ').slice(1).join(' ') : '';
    if (CONFIG.scheduler === 'calendly') {
      url = CONFIG.calendlyUrl;
      p.push('embed_type=Inline', 'hide_gdpr_banner=1', 'primary_color=00e1ff', 'embed_domain=' + encodeURIComponent(location.hostname || 'localhost'));
      if (CONFIG.prefill && lead) p.push('name=' + encodeURIComponent(lead.nombre), 'email=' + encodeURIComponent(lead.email));
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) { if (store[k]) p.push(k + '=' + encodeURIComponent(store[k])); });
    } else {
      url = CONFIG.hubspotMeetingsUrl;
      p.push('embed=true');
      if (CONFIG.prefill && lead) p.push('firstname=' + encodeURIComponent(first), 'lastname=' + encodeURIComponent(last), 'email=' + encodeURIComponent(lead.email));
    }
    var f = document.createElement('iframe');
    f.title = 'Calendario para agendar una llamada con Snowball Partners';
    f.src = url + '?' + p.join('&');
    cal.appendChild(f);
  }
  function openModal(trigger) {
    if (isOpen) return;
    isOpen = true; lastFocus = trigger;
    root.hidden = false; lock(true); showStep(lead ? 2 : 1);
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('is-in'); }); });
    setTimeout(function () { var i = form.querySelector('input'); (lead ? card : i || card).focus({ preventScroll: true }); }, 60);
    track('sb_modal_open', { cta: (trigger && trigger.textContent || '').trim().slice(0, 40), section: sectionOf(trigger) });
  }
  function closeModal() {
    if (!isOpen) return;
    isOpen = false; root.classList.remove('is-in');
    setTimeout(function () { root.hidden = true; lock(false); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); }, 260);
  }
  function sectionOf(el) { var s = el && el.closest ? el.closest('section,header,footer') : null; return s ? (s.id || s.className.split(' ')[0]) : ''; }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-book]');
    if (t) { e.preventDefault(); openModal(t); return; }
    if (e.target.closest && e.target.closest('[data-bk-close]')) { e.preventDefault(); closeModal(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
    if (e.key === 'Tab') {
      var f = Array.prototype.filter.call(card.querySelectorAll('a[href],button,input,select,iframe'), function (x) { return !x.disabled && x.type !== 'hidden' && x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  root.querySelector('.bk-back').addEventListener('click', function () { showStep(1); });
  if (location.hash === '#agendar') setTimeout(function () { openModal(null); }, 300);

  /* ===== Validación y envío ===== */
  function setErr(input, bad) {
    var lab = input.closest('.f'); lab.classList.toggle('err', bad);
    var em = lab.querySelector('em'); if (em) em.hidden = !bad;
    return bad;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = form.nombre, m = form.email, t = form.telefono;
    var bad = false;
    bad = setErr(n, n.value.trim().length < 2) || bad;
    var mail = m.value.trim();
    bad = setErr(m, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) || (CONFIG.blockFreeEmail && FREE.test(mail))) || bad;
    bad = setErr(t, t.value.replace(/\D/g, '').length < 10) || bad;
    if (bad) { var first = form.querySelector('.err input'); if (first) first.focus(); return; }

    // llena los ocultos
    KEYS.concat(['first_url', 'first_date', 'first_referrer']).forEach(function (k) { if (form[k]) form[k].value = store[k] || ''; });
    form.page_url.value = location.href.split('#')[0];

    lead = {
      nombre: n.value.trim(), email: mail,
      telefono: form.lada.value + ' ' + t.value.replace(/\D/g, '')
    };
    var attr = {};
    Array.prototype.forEach.call(form.querySelectorAll('input[type=hidden]'), function (h) { attr[h.name] = h.value; });

    // 1) Medición: Lead estándar al envío válido (GTM: Custom Event "sb_lead")
    track('sb_lead', attr);
    fb('Lead', { content_name: 'Agenda una llamada' });

    // 2) CRM: HubSpot Forms API (solo si está configurado)
    if (CONFIG.hubspotPortalId && CONFIG.hubspotFormGuid) {
      var hutk = (document.cookie.match(/(?:^|; )hubspotutk=([^;]+)/) || [])[1];
      var parts = lead.nombre.split(' ');
      var fields = [
        { name: 'firstname', value: parts.shift() }, { name: 'lastname', value: parts.join(' ') },
        { name: 'email', value: lead.email }, { name: 'phone', value: lead.telefono }
      ];
      Object.keys(attr).forEach(function (k) { if (attr[k]) fields.push({ name: k, value: attr[k] }); });
      fetch('https://api.hsforms.com/submissions/v3/integration/submit/' + CONFIG.hubspotPortalId + '/' + CONFIG.hubspotFormGuid, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: fields, context: { hutk: hutk, pageUri: attr.page_url, pageName: document.title } })
      }).catch(function () {});
    }

    // 3) Paso 2: Calendly
    showStep(2);
  });

  /* El calendario avisa al agendar: Schedule (GTM: Custom Event "sb_schedule") */
  window.addEventListener('message', function (e) {
    var host = ''; try { host = new URL(e.origin).hostname; } catch (x) {}
    var d = e.data || {};
    var booked = (/calendly\.com$/.test(host) && d.event === 'calendly.event_scheduled') ||
                 (/hubspot\.com$/.test(host) && d.meetingBookSucceeded === true);
    if (booked && !scheduled) {
      scheduled = true;
      track('sb_schedule', store);
      fb('Schedule');
    }
  });

  /* ===== Nav y aparición al scroll ===== */
  var nav = document.querySelector('.nav');
  window.addEventListener('scroll', function () { nav.classList.toggle('is-scrolled', window.scrollY > 10); }, { passive: true });
  if ('IntersectionObserver' in window) {
    var els = document.querySelectorAll('.head, .svc, .case, .stats li, .pains li, .mini, .fit>div, .faq-list, .final');
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    els.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
    // respaldo: nada se queda oculto si el observer se pierde un scroll rápido
    var sweep = function () { Array.prototype.forEach.call(document.querySelectorAll('.rv:not(.in)'), function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }); };
    window.addEventListener('scroll', sweep, { passive: true }); window.addEventListener('load', sweep);
  }
})();
