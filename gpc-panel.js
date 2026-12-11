/*
  CCT-2617: GPC over a stored opt-in. Status panel for the gpc-*.html pages (plain ES5).
  Shows what the tester would otherwise read in DevTools: GPC signal, consent in memory, stored cookie,
  Consent Mode pushes in the dataLayer (no GTM container needed) and the logconsent requests.
  Needs <tbody id="gpc-status"> and the buttons with ids refresh-button, seed-button, partial-button, clear-button.
*/
(function () {
  var logRequests = [];

  function collectLogRequests() {
    try {
      var entries = performance.getEntriesByType('resource');
      logRequests = [];
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].name.indexOf('logconsent') !== -1) {
          var m = /[?&]cl([psm])=(true|false)/g;
          var flags = [];
          var r;
          while ((r = m.exec(entries[i].name)) !== null) { flags.push('cl' + r[1] + '=' + r[2]); }
          logRequests.push(flags.join(' '));
        }
      }
    } catch (e) { /* no Performance API */ }
  }

  function row(label, value) {
    var tr = document.createElement('tr');
    var th = document.createElement('th');
    var td = document.createElement('td');
    th.textContent = label;
    td.textContent = value;
    tr.appendChild(th);
    tr.appendChild(td);
    return tr;
  }

  function isShown(id) {
    var el = document.getElementById(id);
    if (!el) return 'no';
    var rect = el.getBoundingClientRect();
    return (getComputedStyle(el).display !== 'none' && rect.width > 0 && rect.height > 0) ? 'yes' : 'no';
  }

  function consentModeLines() {
    var lines = [];
    var dl = window.dataLayer || [];
    for (var i = 0; i < dl.length; i++) {
      var e = dl[i];
      if (e && e[0] === 'consent' && e[2]) {
        lines.push('#' + i + ' consent ' + e[1] + ': ad_storage=' + e[2].ad_storage + ', analytics_storage=' + e[2].analytics_storage +
          ', functionality_storage=' + e[2].functionality_storage);
      } else if (e && e.event && /^cookie_consent_/.test(e.event)) {
        lines.push('#' + i + ' event ' + e.event);
      }
    }
    return lines;
  }

  function storedCookie() {
    var m = document.cookie.match(/(?:^|; )CookieConsent=([^;]*)/);
    if (!m) return 'none';
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  function render() {
    collectLogRequests();
    var body = document.getElementById('gpc-status');
    var cc = window.CookieConsent;
    var consent = cc && cc.consent ? cc.consent : {};
    body.textContent = '';
    body.appendChild(row('GPC signal (navigator.globalPrivacyControl)', String(navigator.globalPrivacyControl === true)));
    body.appendChild(row('Banner type (responseMode)', cc ? String(cc.responseMode) : 'not loaded'));
    body.appendChild(row('Consent in memory', 'preferences=' + consent.preferences + ', statistics=' + consent.statistics +
      ', marketing=' + consent.marketing));
    body.appendChild(row('Consent method', String(consent.method)));
    body.appendChild(row('Banner visible', isShown('CybotCookiebotDialog')));
    body.appendChild(row('Stored CookieConsent cookie', storedCookie()));
    body.appendChild(row('logconsent requests on this page', logRequests.length + (logRequests.length ? ' (' + logRequests.join(' | ') + ')' : '')));
    var cm = consentModeLines();
    body.appendChild(row('Consent Mode / dataLayer pushes', cm.length ? cm.join('\n') : 'none'));
    body.lastChild.lastChild.style.whiteSpace = 'pre-wrap';
  }

  function seed(preferences, statistics, marketing) {
    var value = "{stamp:'qa-cct2617',necessary:true,preferences:" + preferences + ',statistics:' + statistics +
      ',marketing:' + marketing + ",method:'explicit',ver:1,utc:" + new Date().getTime() + ",region:'us-06'}";
    document.cookie = 'CookieConsent=' + encodeURIComponent(value) + '; path=/';
    render();
  }

  function on(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  on('refresh-button', render);
  on('seed-button', function () { seed(true, true, true); });
  on('partial-button', function () { seed(false, true, false); });
  on('clear-button', function () {
    document.cookie = 'CookieConsent=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    location.reload();
  });
  ['CookiebotOnLoad', 'CookiebotOnConsentReady', 'CookiebotOnDialogDisplay', 'CookiebotOnAccept', 'CookiebotOnDecline'].forEach(function (name) {
    window.addEventListener(name, function () { setTimeout(render, 300); });
  });
  render();
})();
