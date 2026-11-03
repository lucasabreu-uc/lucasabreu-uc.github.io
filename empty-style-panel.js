// Empty style attribute check (CCT-684) - used by csp-empty-style*.html
// Mount point: <div id="empty-style-check"></div>
// Banner text saved from the Admin rich-text editor can contain empty style="" attributes
// (e.g. <br style="">). Under a strict style-src, the browser blocks each one when the banner
// assigns the text via innerHTML. The fix strips them at render time, so:
//   - the raw CookiebotDialog fields may still contain them (they come from the server), but
//   - the rendered banner DOM must not, and there must be no style-src violation.
// Read-only: it does not change anything on the page.
(function () {
  var FIELDS = ['cookieIntroText', 'aboutCookiesText', 'cookieIntroTypeNecessary', 'cookieIntroTypePreference',
    'cookieIntroTypeStatistics', 'cookieIntroTypeAdvertising', 'cookieIntroTypeUnclassified'];
  var EMPTY_STYLE = /\sstyle\s*=\s*(""|''|"\s+"|'\s+')/gi;
  var violations = [];
  var panelRoot = null;

  // Registered immediately so violations fired while the banner loads are not missed
  document.addEventListener('securitypolicyviolation', function (e) {
    violations.push({ directive: e.violatedDirective, blocked: e.blockedURI || '(inline)', sample: e.sample || '' });
    if (panelRoot) render();
  });

  function countEmpty(html) { return (String(html).match(EMPTY_STYLE) || []).length; }

  function scriptHost() {
    var s = document.getElementById('Cookiebot');
    return s ? new URL(s.src).hostname : '(no Cookiebot script)';
  }

  // Elements of the rendered banner whose style attribute is empty or whitespace only
  function renderedEmptyStyles() {
    var root = document.getElementById('CybotCookiebotDialog');
    if (!root) return null;
    var found = [];
    Array.prototype.forEach.call(root.querySelectorAll('[style]'), function (n) {
      if (!n.getAttribute('style').trim()) found.push(n.tagName.toLowerCase());
    });
    return found;
  }

  function render() {
    var el = Lab.el;
    var dialog = window.CookiebotDialog;
    var rendered = renderedEmptyStyles();
    var styleViolations = violations.filter(function (v) { return /^style-src/.test(v.directive); });
    var rawTotal = 0;
    var rows = FIELDS.map(function (f) {
      var v = dialog && dialog[f];
      if (v == null) return [f, 'n/a', '-'];
      var n = countEmpty(v);
      rawTotal += n;
      return [f, String(String(v).length), String(n)];
    });

    panelRoot.textContent = '';
    panelRoot.appendChild(el('div', { class: 'lab-section' }, [
      el('strong', { text: 'Banner script: ' + scriptHost() }),
      el('div', { class: 'lab-hint', text: 'Dev has the fix, preprod / prod do not (until released). The banner only opens with no consent cookie: use "Clear consent & reload".' }),
      !dialog
        ? el('div', { class: 'lab-check bad', text: 'Banner not open yet (consent already stored?). Clear consent & reload.' })
        : el('div', { class: 'lab-check ' + (rawTotal > 0 ? 'ok' : 'bad'),
            text: (rawTotal > 0 ? 'READY' : 'NOT A VALID TEST') + ': ' + rawTotal + ' empty style attribute(s) in the raw texts' +
              (rawTotal > 0 ? '' : ' (this cbid has none, so the fix is not exercised)') }),
      el('div', { class: 'lab-check ' + (rendered && rendered.length === 0 ? 'ok' : 'bad'),
        text: (rendered === null ? 'n/a: banner not in the DOM' : (rendered.length === 0 ? 'PASS' : 'FAIL') +
          ': ' + rendered.length + ' element(s) with an empty style attribute in the rendered banner') }),
      el('div', { class: 'lab-check ' + (styleViolations.length === 0 ? 'ok' : 'bad'),
        text: (styleViolations.length === 0 ? 'PASS' : 'FAIL') + ': ' + styleViolations.length + ' style-src violation(s)' })
    ]));

    panelRoot.appendChild(el('div', { class: 'lab-toolbar' }, [
      Lab.button('Re-run check', render, '', 'Re-read the banner texts and the DOM now'),
      Lab.button('Clear consent & reload', function () {
        ['CookieConsent', 'CookieConsentBulkTicket'].forEach(function (name) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=' + location.hostname;
        });
        location.reload();
      }, '', 'Delete consent cookies and reload so the banner shows again'),
      Lab.button('Copy report as JSON', function (e) {
        Lab.copy(Lab.pretty({ url: location.href, scriptHost: scriptHost(), rawFields: rows, renderedEmptyStyles: rendered, styleViolations: styleViolations }), e.target);
      }, 'lab-btn-small', 'Copy this check as JSON')
    ]));

    panelRoot.appendChild(el('strong', { text: 'Raw CookiebotDialog texts (as received from the server)' }));
    var thead = el('tr', {}, ['Field', 'Length', 'Empty style attrs'].map(function (h) { return el('th', { text: h }); }));
    var body = rows.map(function (r) { return el('tr', {}, r.map(function (c) { return el('td', { text: c }); })); });
    panelRoot.appendChild(el('div', { class: 'lab-table-wrap' }, [el('table', { class: 'lab-table' }, [el('thead', {}, [thead]), el('tbody', {}, body)])]));

    if (styleViolations.length) {
      panelRoot.appendChild(el('strong', { text: 'style-src violations' }));
      panelRoot.appendChild(el('div', { class: 'lab-hint', text: styleViolations.map(function (v) { return v.directive + ' -> ' + v.blocked + ' ' + v.sample; }).join(' | ') }));
    }
  }

  Lab.ready(function () {
    panelRoot = document.getElementById('empty-style-check');
    if (!panelRoot) return;
    render();
    Lab.summaryButton(panelRoot, '↻ Refresh', render, 'Re-read the banner texts and the DOM now');
    Lab.onCookiebotEvents(function () { setTimeout(render, 300); });
    window.addEventListener('load', function () { setTimeout(render, 1500); });
  });
})();
