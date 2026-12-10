(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Mobile menu
  var mb = $('#menubtn'), nav = $('#nav');
  if (mb && nav) {
    mb.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Online / offline badge
  var net = $('#net');
  function setNet() { if (net) net.hidden = navigator.onLine; }
  window.addEventListener('online', setNet);
  window.addEventListener('offline', setNet);
  setNet();

  // Install prompt
  var deferred = null, ib = $('#install');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e; if (ib) ib.hidden = false;
  });
  if (ib) {
    ib.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; ib.hidden = true; });
    });
  }
  window.addEventListener('appinstalled', function () { if (ib) ib.hidden = true; });

  function getJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
  }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }

  // Contact cell: email and phone as links (plain text if an address looks malformed)
  function contactCell(e) {
    var td = el('td', null, 'contact');
    var emails = Array.isArray(e.email) ? e.email : (e.email ? [e.email] : []);
    emails.forEach(function (m) {
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
      var a = el(ok ? 'a' : 'span', m);
      if (ok) a.href = 'mailto:' + m;
      td.appendChild(a);
    });
    if (e.phone) {
      var p = el('a', e.phone);
      p.href = 'tel:' + e.phone.replace(/[^\d+]/g, '');
      td.appendChild(p);
    }
    if (!emails.length && !e.phone && e.contact) td.textContent = e.contact;
    return td;
  }

  // Register: counts, as-of date, search table
  var needsRegister = $('[data-count]') || $('#regbody') || $('[data-asof]');
  if (needsRegister) {
    getJSON('data/register.json').then(function (d) {
      $$('[data-asof]').forEach(function (n) { if (d.asOf) n.textContent = d.asOf; });
      $$('[data-count]').forEach(function (n) {
        var v = d.counts && d.counts[n.getAttribute('data-count')];
        if (v != null) n.textContent = v;
      });
      var body = $('#regbody');
      if (!body) return;
      var entries = d.entries || [], q = $('#q'), cat = $('#cat'), empty = $('#regempty');
      function draw() {
        var t = (q.value || '').toLowerCase(), c = cat.value;
        body.textContent = '';
        var shown = 0;
        entries.forEach(function (e) {
          var hay = [e.name, e.firm, e.sector, e.address, e.town].join(' ').toLowerCase();
          if ((t && hay.indexOf(t) < 0) || (c && e.category !== c)) return;
          var tr = el('tr');
          [e.name, e.category, e.firm || e.sector, e.address, e.town].forEach(function (v) { tr.appendChild(el('td', v || '')); });
          tr.appendChild(contactCell(e));
          body.appendChild(tr); shown++;
        });
        empty.hidden = shown > 0;
        if (!entries.length) empty.textContent = 'The register will be published here. [Council to supply the register data.]';
      }
      q.addEventListener('input', draw); cat.addEventListener('change', draw); draw();
    }).catch(function () {
      var e = $('#regempty'); if (e) { e.hidden = false; e.textContent = 'The register could not be loaded. Reconnect and try again.'; }
    });
  }

  // Notices
  var lists = $$('[data-notices]');
  if (lists.length) {
    getJSON('data/notices.json').then(function (d) {
      var items = (d.items || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      lists.forEach(function (ul) {
        var max = parseInt(ul.getAttribute('data-notices'), 10) || 100, filter = '';
        function draw() {
          ul.textContent = '';
          var n = 0;
          items.forEach(function (it) {
            if (n >= max || (filter && it.category !== filter)) return;
            var li = el('li');
            li.appendChild(el('time', it.date));
            var a = it.url ? el('a', it.title) : el('span', it.title);
            if (it.url) a.href = it.url;
            li.appendChild(a);
            if (it.closing) li.appendChild(el('span', 'Closes ' + it.closing, 'muted'));
            ul.appendChild(li); n++;
          });
          if (!n) ul.appendChild(el('li', 'No notices at the moment.', 'muted'));
        }
        $$('.tab').forEach(function (b) {
          b.addEventListener('click', function () {
            $$('.tab').forEach(function (x) { x.classList.remove('on'); });
            b.classList.add('on'); filter = b.getAttribute('data-f'); draw();
          });
        });
        draw();
      });
    }).catch(function () {
      lists.forEach(function (ul) { ul.textContent = ''; ul.appendChild(el('li', 'Notices could not be loaded. Reconnect and try again.', 'muted')); });
    });
  }

  // Forms prepare an email in the visitor's mail app (works offline too)
  function mailForm(id, build) {
    var f = document.getElementById(id);
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = build(function (i) { return f.querySelector('#' + i).value.trim(); });
      location.href = 'mailto:' + f.getAttribute('data-to') + '?subject=' + encodeURIComponent(f.getAttribute('data-subject')) + '&body=' + encodeURIComponent(body);
    });
  }
  mailForm('contactform', function (v) {
    return 'Name: ' + v('m-name') + '\nEmail: ' + v('m-email') + '\nTopic: ' + v('m-topic') + '\n\n' + v('m-msg');
  });
  mailForm('complaintform', function (v) {
    return 'Complainant: ' + v('c-name') + '\nContact: ' + v('c-email') + '\nAgainst: ' + v('c-who') + '\nReference: ' + v('c-ref') + '\n\nDetails:\n' + v('c-what');
  });

  // Service worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
