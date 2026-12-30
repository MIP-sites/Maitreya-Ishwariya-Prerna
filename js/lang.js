/* Maitreya Ishwariya Prerna - Hindi / English switch.

   Load it in <head> (not deferred): it sets the language before the page is drawn,
   so a visitor who chose English never sees the Hindi flash first.

   How a page carries both languages
     • Text:        <span class="lang-hi">हिंदी</span><span class="lang-en" lang="en">English</span>
                    (or two block elements, e.g. <p class="lang-hi">…</p><p class="lang-en" lang="en">…</p>).
                    css/style.css shows only the pair for the current language.
     • Attributes:  alt / aria-label / title / placeholder get an English twin,
                    e.g. aria-label="बंद करें" data-en-aria-label="Close".
     • Page title:  <title data-en="English title">हिंदी शीर्षक</title>
     • Scripts that write text themselves (quotes, pillars, book labels, photo counter)
       read MIPLang.get() and re-draw on the "mip:lang" event.

   The choice is remembered (localStorage "mip-lang"); ?lang=en or ?lang=hi in a link sets it too.
   Hindi is the default. */
(function () {
  'use strict';

  // English version: off for now, until its text is updated. All the English text is still in the pages.
  // To bring it back (the हिं / EN button included), change false to true.
  var ENGLISH = false;

  var KEY = 'mip-lang';
  var ATTRS = ['alt', 'aria-label', 'title', 'placeholder'];
  var root = document.documentElement;
  var lang = 'hi';

  function valid(l) { return l === 'hi' || (ENGLISH && l === 'en'); }

  try {
    var fromUrl = new URLSearchParams(location.search).get('lang');
    if (valid(fromUrl)) { lang = fromUrl; localStorage.setItem(KEY, fromUrl); }
    else if (valid(localStorage.getItem(KEY))) { lang = localStorage.getItem(KEY); }
  } catch (e) { /* storage blocked: stay on Hindi */ }

  function mark() {
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang);
    root.classList.toggle('hindi-only', !ENGLISH);   // css/style.css hides the button
  }
  mark();

  /** Swap attributes and the page title to the current language. */
  function applyAttrs() {
    ATTRS.forEach(function (a) {
      document.querySelectorAll('[data-en-' + a + ']').forEach(function (el) {
        if (!el.hasAttribute('data-hi-' + a)) el.setAttribute('data-hi-' + a, el.getAttribute(a) || '');
        el.setAttribute(a, el.getAttribute((lang === 'en' ? 'data-en-' : 'data-hi-') + a));
      });
    });
    var t = document.querySelector('title[data-en]');
    if (t) {
      if (!t.hasAttribute('data-hi')) t.setAttribute('data-hi', t.textContent);
      document.title = t.getAttribute(lang === 'en' ? 'data-en' : 'data-hi');
    }
  }

  function set(l) {
    if (!valid(l) || l === lang) return;
    lang = l;
    mark();
    try { localStorage.setItem(KEY, l); } catch (e) {}
    applyAttrs();
    document.dispatchEvent(new CustomEvent('mip:lang', { detail: { lang: l } }));
  }

  window.MIPLang = {
    get: function () { return lang; },
    set: set,
    /** The English text when English is on and one exists, else the Hindi. */
    pick: function (hi, en) { return lang === 'en' && en ? en : hi; }
  };

  document.addEventListener('DOMContentLoaded', applyAttrs);
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-lang-toggle]');
    if (btn) set(lang === 'en' ? 'hi' : 'en');
  });
})();
