/*
 * Modal semantics panel (CCT-1567). Plain ES5 on purpose: the overlay page is also opened in old browsers
 * (Firefox 97, Safari 15.3) to check the fallback when <dialog>.showModal() is missing.
 *
 * Shows what a tester otherwise reads in DevTools: whether the banner is in the modal <dialog>, the banner's
 * role / aria-modal / aria-labelledby, and the focused element. Also: a site button that counts clicks (to
 * see if the page behind the banner can be clicked), "Change consent" (Cookiebot.renew()) and "Clear consent".
 */
(function () {
  'use strict';

  var MODAL_ID = 'CybotCookiebotDialogModal';
  var clicks = 0;

  function describe (el) {
    if (!el || el === document.body) {
      return 'body (nothing focused)';
    }
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (text ? ' "' + text + '"' : '');
  }

  function attr (el, name) {
    if (!el) {
      return '(no banner)';
    }
    var value = el.getAttribute(name);
    return value === null ? '(not set)' : value;
  }

  // offsetParent is null for position: fixed, so it can't be used for the banner
  function isVisible (el) {
    if (!el || !el.isConnected) {
      return false;
    }
    var style = getComputedStyle(el);
    return el.getClientRects().length > 0 && style.display !== 'none' && style.visibility !== 'hidden' &&
      style.opacity !== '0';
  }

  function escape (value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }

  function rows () {
    var banner = document.getElementById('CybotCookiebotDialog');
    var modal = document.getElementById(MODAL_ID);
    var probe = document.createElement('dialog');

    return [
      ['showModal() supported', typeof probe.showModal === 'function' ? 'yes' : 'NO (fallback expected)'],
      ['#' + MODAL_ID, modal ? 'present, open=' + !!modal.open : 'not present'],
      ['<dialog> aria-labelledby', modal ? attr(modal, 'aria-labelledby') : '(no dialog)'],
      ['Banner visible', isVisible(banner) ? 'yes' : 'no'],
      ['Banner role', attr(banner, 'role')],
      ['Banner aria-modal', attr(banner, 'aria-modal')],
      ['Banner aria-labelledby', attr(banner, 'aria-labelledby')],
      ['Focused element', describe(document.activeElement)],
      ['Site button clicks', String(clicks)],
      ['Browser', navigator.userAgent]
    ];
  }

  function render () {
    var table = document.getElementById('modal-status');
    if (!table) {
      return;
    }
    var html = '';
    var data = rows();
    for (var i = 0; i < data.length; i++) {
      html += '<tr><th scope="row">' + escape(data[i][0]) + '</th><td>' + escape(data[i][1]) + '</td></tr>';
    }
    table.innerHTML = html;
  }

  function clearConsent () {
    var host = location.hostname;
    var expired = '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'CookieConsent' + expired;
    document.cookie = 'CookieConsent' + expired + '; domain=' + host;
    document.cookie = 'CookieConsent' + expired + '; domain=.' + host;
    location.reload();
  }

  function init () {
    document.getElementById('site-button').addEventListener('click', function () {
      clicks++;
      render();
    });
    document.getElementById('renew-button').addEventListener('click', function () {
      if (window.Cookiebot) {
        window.Cookiebot.renew();
      }
    });
    document.getElementById('clear-button').addEventListener('click', clearConsent);
    document.getElementById('refresh-button').addEventListener('click', render);

    var events = ['CookiebotOnDialogDisplay', 'CookiebotOnAccept', 'CookiebotOnDecline', 'CookiebotOnLoad'];
    for (var i = 0; i < events.length; i++) {
      window.addEventListener(events[i], function () {
        // After the banner's own handlers and its fade
        setTimeout(render, 800);
      });
    }
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
