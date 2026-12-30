/* मैत्रेय कथन and सत्य वचन: shows one page at a time.
   Number tabs, the two arrows, the keyboard arrows on the tabs, and a finger swipe all work;
   a link such as maitreya-kathan.html#kathan-3 opens that page. The texts themselves are in the HTML. */
(function () {
  'use strict';
  var sets = Array.prototype.slice.call(document.querySelectorAll('[data-vachan]')).map(function (root) {
    var tabsBox = root.querySelector('[data-vachan-tabs]');
    var tabs = Array.prototype.slice.call(tabsBox.querySelectorAll('a'));
    var card = root.querySelector('[data-vachan-card]');
    var pages = Array.prototype.slice.call(card.querySelectorAll('.vachan__page'));
    var at = 0;

    tabsBox.setAttribute('role', 'tablist');
    tabs.forEach(function (t, i) {
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', pages[i].id);
      pages[i].setAttribute('role', 'tabpanel');
    });

    // Arrows with "1 / 5" between them, in the numerals of the page itself
    var nav = document.createElement('div');
    nav.className = 'vachan__nav';
    var count = document.createElement('span');
    count.className = 'vachan__count';
    function arrow(step, hi, en, d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'round-btn press';
      b.setAttribute('aria-label', document.documentElement.getAttribute('data-lang') === 'en' ? en : hi);
      b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3E3E3E" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
      b.addEventListener('click', function () { go(at + step); });
      return b;
    }
    var prev = arrow(-1, 'पिछला वचन', 'Previous', 'M15 5l-7 7 7 7');
    var next = arrow(1, 'अगला वचन', 'Next', 'M9 5l7 7-7 7');
    nav.appendChild(prev); nav.appendChild(count); nav.appendChild(next);
    card.insertBefore(nav, pages[pages.length - 1].nextSibling);

    function show(i, animate) {
      var back = i < at;
      at = i;
      pages.forEach(function (p, j) {
        p.hidden = j !== i;
        p.classList.remove('is-in', 'is-in--back');
      });
      if (animate) {
        void pages[i].offsetWidth;   // restart the animation
        pages[i].classList.add('is-in');
        if (back) pages[i].classList.add('is-in--back');
      }
      tabs.forEach(function (t, j) {
        t.setAttribute('aria-selected', String(j === i));
        t.tabIndex = j === i ? 0 : -1;
      });
      count.textContent = tabs[i].querySelector('b').textContent + ' / ' + tabs[tabs.length - 1].querySelector('b').textContent;
      prev.disabled = i === 0;
      next.disabled = i === pages.length - 1;
    }
    function go(i) {
      if (i < 0 || i >= pages.length || i === at) return;
      show(i, true);
      if (history.replaceState) history.replaceState(null, '', '#' + pages[i].id);
      // Start reading from the top of the new page when its beginning is above the screen
      if (card.getBoundingClientRect().top < 0) tabsBox.scrollIntoView({ block: 'start' });
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        go(i);
      });
    });
    tabsBox.addEventListener('keydown', function (e) {
      var to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
      tabs[at].focus({ preventScroll: true });
    });

    // Swipe left / right on the card
    var x = null, y = 0;
    card.addEventListener('touchstart', function (e) {
      x = e.touches.length === 1 ? e.touches[0].clientX : null;
      y = e.touches[0].clientY;
    }, { passive: true });
    card.addEventListener('touchend', function (e) {
      if (x === null) return;
      var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(at + (dx < 0 ? 1 : -1));
    }, { passive: true });

    card.classList.add('is-ready');
    show(0, false);
    return { tabsBox: tabsBox, pages: pages, show: show };
  });

  function fromHash() {
    var id = location.hash.slice(1);
    sets.forEach(function (s) {
      s.pages.forEach(function (p, i) {
        if (p.id !== id) return;
        s.show(i, false);
        s.tabsBox.scrollIntoView({ block: 'start' });
      });
    });
  }
  window.addEventListener('hashchange', fromHash);
  if (location.hash) fromHash();
})();
