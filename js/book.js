/* जीवनदायिनी संबुद्धवाणी - reader.
   Without this script every page is shown one after another and all links still work.
   With it the book shows one page at a time, with progress, prev/next, keyboard
   arrows, a phone reading bar and a font-size setting. */
(function () {
  'use strict';

  var pages = Array.prototype.slice.call(document.querySelectorAll('.page[data-page]'));
  if (!pages.length) return;

  var root = document.documentElement;
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('[data-toc]'));
  var toc = document.getElementById('toc');
  var label = document.querySelector('[data-progress-label]');
  var bar = document.querySelector('[data-progress-bar]');
  var dock = document.querySelector('[data-reader-dock]');
  var dockLabel = document.querySelector('[data-dock-label]');
  var dockPrev = document.querySelector('[data-dock="prev"]');
  var dockNext = document.querySelector('[data-dock="next"]');
  var last = pages.length - 1;
  var current = -1;
  // Reading mode as an open book (two leaves): only where the reader section has data-spread (see the end of this file)
  var spreadEl = document.querySelector('[data-spread]');
  var spread = { on: false, g: 0, total: 1, cols: 2, startAt: 'first' };   // g: the book's first leaf in view

  var DIGITS = '०१२३४५६७८९';
  function deva(n) { return String(n).replace(/[0-9]/g, function (d) { return DIGITS[d]; }); }
  function indexFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    for (var i = 0; i < pages.length; i++) if (pages[i].id === id) return i;
    return -1;
  }
  var isEn = function () { return window.MIPLang && window.MIPLang.get() === 'en'; };
  // Each <article> carries its own label (e.g. "सूत्र ४ / ४२", and data-label-en "Sutra 4 / 42"), so this script serves every book.
  function pageLabel(i) {
    if (isEn()) return pages[i].getAttribute('data-label-en') || (i + ' / ' + last);
    return pages[i].getAttribute('data-label') || (deva(i) + ' / ' + deva(last));
  }
  function showLabels(i) {
    if (label) label.textContent = pageLabel(i);
    if (dockLabel) dockLabel.textContent = pageLabel(i) + '  ☰';
  }
  document.addEventListener('mip:lang', function () { if (current >= 0) showLabels(current); });

  function show(i, scroll) {
    i = Math.max(0, Math.min(last, i));
    if (i !== current) {
      pages.forEach(function (p, j) { p.classList.toggle('is-active', j === i); });
      tocLinks.forEach(function (a, j) {
        if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      current = i;
      showLabels(i);
      if (bar) bar.style.width = (i / last * 100) + '%';
      if (dockPrev) dockPrev.disabled = i === 0;
      if (dockNext) dockNext.disabled = i === last;
      try { localStorage.setItem('book-last-page:' + location.pathname, pages[i].id); } catch (e) {}
      // keep the current TOC entry visible in the sidebar
      var a = tocLinks[i];
      if (a && a.scrollIntoView && toc && toc.scrollHeight > toc.clientHeight) {
        a.scrollIntoView({ block: 'nearest' });
      }
    }
    if (spread.on) layoutSpread(spread.startAt);
    else if (scroll) pages[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
    spread.startAt = 'first';
  }

  // One step back or forward: a leaf in the book view, else a whole page
  function step(dir) {
    if (spread.on) turn(dir); else go(current + dir);
  }

  function go(i) {
    i = Math.max(0, Math.min(last, i));
    if (location.hash !== '#' + pages[i].id) location.hash = pages[i].id; // triggers hashchange
    else show(i, true);
  }

  function closeToc() {
    if (toc && typeof toc.hidePopover === 'function' && toc.matches(':popover-open')) toc.hidePopover();
  }

  // Book mode on
  root.classList.add('book-js');
  if (dock) dock.hidden = false;

  window.addEventListener('hashchange', function () {
    var i = indexFromHash();
    if (i >= 0) { closeToc(); show(i, true); }
  });

  // Links inside the TOC close the panel even when re-selecting the current page
  tocLinks.forEach(function (a) { a.addEventListener('click', closeToc); });

  if (dockPrev) dockPrev.addEventListener('click', function () { step(-1); });
  if (dockNext) dockNext.addEventListener('click', function () { step(1); });

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === 'ArrowRight' || (spread.on && e.key === 'PageDown')) { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft' || (spread.on && e.key === 'PageUp')) { e.preventDefault(); step(-1); }
  });

  // Font size
  var SIZES = [17, 18, 19, 20, 22, 24, 26];
  var sizeIndex = -1;
  try { sizeIndex = parseInt(localStorage.getItem('msv-font-index'), 10); } catch (e) {}
  function applySize() {
    if (sizeIndex >= 0) root.style.setProperty('--read-size', SIZES[sizeIndex] + 'px');
  }
  if (!(sizeIndex >= 0 && sizeIndex < SIZES.length)) sizeIndex = -1;
  applySize();
  document.querySelectorAll('[data-font-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (sizeIndex < 0) {
        var px = parseFloat(getComputedStyle(root).getPropertyValue('--read-size')) || 20;
        sizeIndex = SIZES.indexOf(px); if (sizeIndex < 0) sizeIndex = 3;
      }
      sizeIndex = Math.max(0, Math.min(SIZES.length - 1, sizeIndex + Number(b.dataset.fontStep)));
      applySize();
      try { localStorage.setItem('msv-font-index', sizeIndex); } catch (e) {}
      if (spread.on) layoutSpread('keep');
    });
  });

  // Reading mode: only the page and its tools; the site header, cover and footer step aside.
  // Its on/off and colour theme are remembered for all three books.
  var READ_KEY = 'book-reading-mode';
  var THEME_KEY = 'book-reading-theme';
  var THEME_COLORS = { light: '#F1E8DA', sepia: '#E9DCC4', night: '#161412' };
  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-read-mode]'));
  var themeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-read-theme]'));
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var siteThemeColor = metaTheme ? metaTheme.getAttribute('content') : null;
  var theme = 'light';
  try { theme = localStorage.getItem(THEME_KEY) || 'light'; } catch (e) {}
  if (!THEME_COLORS[theme]) theme = 'light';

  function isReading() { return root.classList.contains('reading-mode'); }
  // Reading mode also fills the screen: the browser's title bar, tabs, address bar and menus step aside.
  // Browsers allow this only from a click, so a page that reopens in reading mode stays windowed.
  // (iPhone Safari has no full screen for pages; there reading mode works as before.)
  function fullscreenEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function enterFullscreen() {
    if (fullscreenEl()) return;
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!req) return;
    try { var p = req.call(root, { navigationUI: 'hide' }); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function leaveFullscreen() {
    if (!fullscreenEl()) return;
    var exit = document.exitFullscreen || document.webkitExitFullscreen;
    try { var p = exit.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function paintTheme() {
    root.setAttribute('data-read-theme', theme);
    themeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-read-theme') === theme)); });
    if (metaTheme) metaTheme.setAttribute('content', isReading() ? THEME_COLORS[theme] : siteThemeColor);
  }
  function setReading(on, scroll, save) {
    if (!on && spread.on) closeSpread();   // leaving reading mode closes the book
    root.classList.toggle('reading-mode', on);
    if (!on) root.classList.remove('rm-tools-open');
    modeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(on)); });
    paintTheme();
    if (save !== false) { try { localStorage.setItem(READ_KEY, on ? '1' : '0'); } catch (e) {} }
    if (scroll && current >= 0) {
      if (on) window.scrollTo(0, 0);
      else pages[current].scrollIntoView({ block: 'start' });
    }
    if (on && spreadEl && !spread.on) openSpread();   // reading mode opens the book: two leaves
  }
  modeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = !isReading();
      if (on) enterFullscreen(); else leaveFullscreen();
      setReading(on, true);
    });
  });
  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      theme = b.getAttribute('data-read-theme');
      try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
      paintTheme();
    });
  });
  // Reading mode keeps the page clean: the tools bar opens from a corner button, another leaves.
  var rmFloat = document.querySelector('[data-rm-float]');
  var rmTools = document.querySelector('[data-rm-tools]');
  var readerBar = document.querySelector('[data-reader-bar]');
  function toolsOpen() { return root.classList.contains('rm-tools-open'); }
  function setTools(open) {
    root.classList.toggle('rm-tools-open', open);
    if (rmTools) rmTools.setAttribute('aria-expanded', String(open));
    if (rmFloat) rmFloat.classList.toggle('rm-float--open', open);
  }
  if (rmTools) rmTools.addEventListener('click', function () { setTools(!toolsOpen()); });
  var rmExit = document.querySelector('[data-rm-exit]');
  if (rmExit) rmExit.addEventListener('click', function () { setTools(false); leaveFullscreen(); setReading(false, true); });
  // a click outside the panel closes it
  document.addEventListener('click', function (e) {
    if (!toolsOpen()) return;
    if ((readerBar && readerBar.contains(e.target)) || (rmFloat && rmFloat.contains(e.target))) return;
    if (toc && toc.contains(e.target)) return;
    setTools(false);
  });
  // the corner buttons step out of the way while scrolling down, and come back on the way up
  var lastY = window.scrollY;
  window.addEventListener('scroll', function () {
    if (!rmFloat || !isReading()) return;
    var y = window.scrollY;
    if (Math.abs(y - lastY) < 8) return;
    rmFloat.classList.toggle('rm-float--hidden', y > lastY && y > 80);
    lastY = y;
  }, { passive: true });

  // Esc closes the tools panel, else leaves reading mode (unless it is closing the table of contents)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !isReading()) return;
    if (toc && toc.matches && toc.matches(':popover-open')) return;
    if (toolsOpen()) { setTools(false); return; }
    leaveFullscreen();
    setReading(false, true);
  });

  /* ---------- Reading mode as an open book: two leaves side by side ----------
     Only on books whose reader section has data-spread (satya-sandesh.php). While reading mode is on,
     the page's text flows down the left leaf, then the right one (narrow screens held upright show one
     leaf at a time - turn the phone sideways for two). To turn a leaf, swipe it like a real page:
     drag the right leaf to the left to go forward, the left leaf to the right to go back. The leaf
     follows the finger (or mouse), lifts and turns over the spine; let go past a third of the way, or
     flick, and it turns, otherwise it falls back. The ← / → keys turn a leaf the same way.
     After a message's last leaf comes the next message, and back.

     How it is drawn: the active page's text sits in .page__cols, laid out in columns (one per leaf)
     and slid sideways behind .page__flow. While a leaf turns, copies of the leaves involved (from this
     message or the next) are laid over the page: .leaf-under (the leaf uncovered beneath) and .leaf-turn
     (the turning leaf, its front and back faces). */
  var folio = null, curls = [], hint = null, peekTimer = 0;
  var HINT_KEY = 'book-flip-hint';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var geo = null;          // sizes of the current layout
  var counts = {};         // leaves per page, for the current layout
  var countsKey = '';      // the layout those counts were measured for (size, letter size, language)
  var starts = [];         // the book's leaf number at which each page begins
  var fills = [];          // copies of leaves from a neighbouring message shown beside the current one
  var turning = null;      // the turn in progress

  function flowOf(p) { return p.querySelector('.page__flow'); }
  function colsOf(p) { return p.querySelector('.page__cols'); }
  function num(n) { return isEn() ? String(n) : deva(n); }
  // The foot of leaf k of page i: the message it belongs to and its page number,
  // counted through the whole book (a message does not start again at 1)
  function footOf(i, k) {
    var label = (pages[i].getAttribute(isEn() ? 'data-label-en' : 'data-label') || '').split(' / ')[0];
    return label + ' · ' + (isEn() ? 'Page ' : 'पृष्ठ ') + num(starts[i] + k + 1);
  }
  // Leaves are counted through the whole book: leaf g is leaf k of page i. null past either end.
  function locate(g) {
    if (g < 0 || g >= spread.total) return null;
    for (var j = last; j > 0 && starts[j] > g; j--) {}
    return { page: j, k: g - starts[j] };
  }

  if (spreadEl) {
    // Each page's text goes into two wrappers: .page__flow is the window, .page__cols the columns behind it
    pages.forEach(function (p) {
      var flow = document.createElement('div'); flow.className = 'page__flow';
      var cols = document.createElement('div'); cols.className = 'page__cols';
      flow.appendChild(cols);
      var nav = p.querySelector('.page__nav');
      Array.prototype.slice.call(p.childNodes).forEach(function (n) { if (n !== nav) cols.appendChild(n); });
      p.insertBefore(flow, nav);
    });
    folio = document.createElement('div');
    folio.className = 'spread-folio'; folio.setAttribute('aria-hidden', 'true');
    folio.innerHTML = '<span data-folio-l></span><span data-folio-r></span>';
    // Folded-down corners: they show that a leaf can be turned, and turn it when tapped
    curls = [1, -1].map(function (dir) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'leaf-curl leaf-curl--' + (dir > 0 ? 'next' : 'prev');
      b.setAttribute('aria-label', dir > 0 ? 'Next page' : 'Previous page');
      b.innerHTML = '<span class="leaf-curl__flap"></span>';
      b.addEventListener('click', function () { turn(dir); });
      return b;
    });
    // A short note, the first few times the book is opened
    hint = document.createElement('div');
    hint.className = 'spread-hint'; hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<span class="spread-hint__arrow">&larr;</span>' +
      '<span class="lang-hi">पन्ना पलटने के लिए स्वाइप करें या कोना खींचें</span>' +
      '<span class="lang-en" lang="en">Swipe, or drag the corner, to turn the page</span>' +
      '<span class="spread-hint__arrow">&rarr;</span>';
  }

  function leavesPerSpread() {
    var w = window.innerWidth, h = window.innerHeight;
    return (w >= 880 || (w >= 620 && w > h)) ? 2 : 1;
  }

  // A copy of page i's text, ready to be laid out in a leaf window (no ids: they belong to the page itself)
  function cloneCols(i) {
    var c = colsOf(pages[i]).cloneNode(true);
    c.removeAttribute('style');
    Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
    c.style.width = geo.W + 'px';
    c.style.height = geo.H + 'px';
    return c;
  }
  // The column the text of `cols` ends in, counted from 1
  function leavesIn(cols) {
    var left = cols.getBoundingClientRect().left, right = 0;
    Array.prototype.forEach.call(cols.children, function (el) {
      var r = el.getBoundingClientRect();
      if (r.width || r.height) right = Math.max(right, r.right - left);
    });
    return Math.max(1, Math.floor((right - 1) / (geo.colW + geo.gap)) + 1);
  }
  // How many leaves page i fills (measured on a hidden copy for pages other than the current one)
  function leafCount(i) {
    if (counts[i]) return counts[i];
    var box = document.createElement('div');
    box.className = 'leaf-measure';
    box.style.width = geo.W + 'px'; box.style.height = geo.H + 'px';
    var c = cloneCols(i);
    box.appendChild(c);
    flowOf(pages[current]).appendChild(box);
    counts[i] = leavesIn(c);
    box.parentNode.removeChild(box);
    return counts[i];
  }

  // Lay the book out as leaves. where: 'first' (the current page's first leaf) | 'keep' (the leaf in view)
  // | a number (that leaf of the book). Messages follow one another with no blank leaf between them,
  // so a spread can hold the end of one message and the start of the next.
  function layoutSpread(where) {
    if (!spread.on || current < 0) return;
    cancelTurn();
    var page = pages[current], flow = flowOf(page), cols = colsOf(page);
    var keepK = spread.g - (starts[current] || 0);
    spread.cols = leavesPerSpread();
    root.classList.toggle('book-spread--single', spread.cols === 1);
    page.appendChild(folio);
    curls.forEach(function (c) { page.appendChild(c); });

    cols.style.transform = 'none';
    var gap = parseFloat(getComputedStyle(cols).columnGap) || 0;
    var W = flow.clientWidth;
    geo = {
      W: W, H: flow.clientHeight, gap: gap, n: spread.cols,
      colW: (W - gap * (spread.cols - 1)) / spread.cols,
      top: flow.offsetTop, pad: flow.offsetLeft,
      pageW: page.clientWidth, pageH: page.clientHeight
    };
    // measuring every message is slow on a long book: keep the counts while the layout is the same
    var key = [W, geo.H, spread.cols, getComputedStyle(root).getPropertyValue('--read-size'), isEn()].join('|');
    if (key !== countsKey) { counts = {}; countsKey = key; }
    counts[current] = leavesIn(cols);
    starts = [];
    var n = 0;
    for (var j = 0; j <= last; j++) { starts[j] = n; n += leafCount(j); }
    spread.total = n;

    var c = spread.cols;
    if (typeof where === 'number') spread.g = where;
    else {
      var k = where === 'keep' ? Math.max(0, Math.min(counts[current] - 1, keepK)) : 0;
      spread.g = Math.floor((starts[current] + k) / c) * c;
    }
    place();
    if (window.scrollY) window.scrollTo(0, 0);   // the book fills the screen from the top
  }

  // Show the leaves from spread.g, with their page numbers. The current page's text slides into place;
  // a leaf of the message before or after it is covered by a copy of that leaf.
  function place() {
    var c = spread.cols, off = spread.g - starts[current];
    colsOf(pages[current]).style.transform = 'translateX(' + (-off * (geo.colW + geo.gap)) + 'px)';
    fills.forEach(function (f) { if (f.parentNode) f.parentNode.removeChild(f); });
    fills = [];
    var feet = [folio.querySelector('[data-folio-l]'), folio.querySelector('[data-folio-r]')];
    feet[1].textContent = '';
    for (var s = 0; s < c; s++) {
      var L = locate(spread.g + s);
      feet[s].textContent = L ? footOf(L.page, L.k) : '';
      if (L && L.page !== current) {
        var f = face('leaf-under leaf-fill', L.page, L.k, c === 2 ? (s ? 'r' : 'l') : 'single');
        pages[current].insertBefore(f, folio);
        fills.push(f);
      }
    }
    // no corner to turn at either end of the book
    curls[0].hidden = spread.g + c >= spread.total;
    curls[1].hidden = spread.g <= 0;
  }
  // Leaf g of the book drawn into a face
  function faceAt(cls, g, side) {
    var L = locate(g);
    return face(cls, L ? L.page : null, L ? L.k : 0, side);
  }

  // One leaf (page i, leaf k) drawn into a face: its text window and its page number. side: 'l' | 'r' | 'single'
  function face(cls, i, k, side) {
    var f = document.createElement('div');
    f.className = 'leaf-face leaf-face--' + side + (cls ? ' ' + cls : '');
    if (i === null || k < 0 || k >= leafCount(i)) return f;   // past the end of the text: a blank leaf
    var win = document.createElement('div');
    win.className = 'leaf-win';
    win.style.cssText = 'left:' + geo.pad + 'px;top:' + geo.top + 'px;width:' + geo.colW + 'px;height:' + geo.H + 'px';
    var c = cloneCols(i);
    c.style.transform = 'translateX(' + (-k * (geo.colW + geo.gap)) + 'px)';
    win.appendChild(c);
    f.appendChild(win);
    var no = document.createElement('span');
    no.className = 'leaf-no';
    no.textContent = footOf(i, k);
    f.appendChild(no);
    return f;
  }

  // Start turning a leaf: lay the leaves involved over the page. Returns false at either end of the book.
  function startTurn(dir) {
    if (turning || !spread.on || !geo) return false;
    var two = spread.cols === 2, g = spread.g, to = g + dir * spread.cols;
    if (to < 0 || to >= spread.total) return false;
    var page = pages[current];
    var under, turn = document.createElement('div');
    turn.className = 'leaf-turn';
    if (two) {
      if (dir > 0) {
        under = faceAt('leaf-under', to + 1, 'r');          // the next right leaf, uncovered
        turn.classList.add('leaf-turn--r');
        turn.appendChild(faceAt('leaf-front', g + 1, 'r'));   // this right leaf…
        turn.appendChild(faceAt('leaf-back', to, 'l'));       // …whose back is the next left leaf
      } else {
        under = faceAt('leaf-under', to, 'l');
        turn.classList.add('leaf-turn--l');
        turn.appendChild(faceAt('leaf-front', g, 'l'));
        turn.appendChild(faceAt('leaf-back', to + 1, 'r'));
      }
    } else {
      // one leaf: the spine is on the left; the leaf swings away (forward) or back in (back) around it
      turn.classList.add('leaf-turn--single');
      if (dir > 0) {
        under = faceAt('leaf-under', to, 'single');
        turn.appendChild(faceAt('leaf-front', g, 'single'));
      } else {
        under = null;
        turn.appendChild(faceAt('leaf-front', to, 'single'));
      }
      turn.appendChild(face('leaf-back', null, 0, 'single'));
    }
    if (under) page.appendChild(under);
    page.appendChild(turn);
    root.classList.add('spread-turning');
    turning = { dir: dir, to: to, under: under, turn: turn, p: 0, anim: 0 };
    setProgress(0);
    return true;
  }

  // Draw the turn at progress p (0 = flat where it started, 1 = turned over)
  function setProgress(p) {
    var t = turning;
    t.p = p;
    var angle;
    if (spread.cols === 2) angle = t.dir > 0 ? -180 * p : 180 * p;
    else angle = t.dir > 0 ? -180 * p : -180 * (1 - p);
    t.turn.style.transform = 'perspective(' + Math.round(geo.pageW * 2.2) + 'px) rotateY(' + angle + 'deg)';
    var lift = Math.sin(Math.PI * Math.min(1, Math.abs(angle) / 180));   // 0 flat … 1 upright
    var seen = spread.cols === 2 ? p : (t.dir > 0 ? p : 1 - p);
    t.turn.style.setProperty('--front-shade', (0.45 * Math.min(1, seen * 2)).toFixed(3));
    t.turn.style.setProperty('--back-shade', (0.45 * Math.max(0, 1 - seen * 2 + 0.6)).toFixed(3));
    t.turn.style.setProperty('--lift', lift.toFixed(3));
    if (t.under) t.under.style.setProperty('--under-shade', (0.35 * lift).toFixed(3));
  }

  // Let the turn run on by itself to p = target (1: turn over, 0: fall back), then finish it
  function runTo(target, ms) {
    var t = turning;
    if (!t) return;
    cancelAnimationFrame(t.anim);
    var from = t.p, dist = Math.abs(target - from);
    var dur = reduceMotion ? 1 : Math.max(140, (ms || 620) * dist);
    var t0 = performance.now();
    var ease = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    (function frame(now) {
      if (turning !== t) return;   // the turn was cleared (a new layout) before this frame
      var k = Math.min(1, (now - t0) / dur);
      setProgress(from + (target - from) * ease(k));
      if (k < 1) t.anim = requestAnimationFrame(frame);
      else finishTurn(target === 1);
    })(t0);
  }

  function clearTurn() {
    var t = turning;
    if (!t) return;
    cancelAnimationFrame(t.anim);
    if (t.under && t.under.parentNode) t.under.parentNode.removeChild(t.under);
    if (t.turn.parentNode) t.turn.parentNode.removeChild(t.turn);
    turning = null;
    root.classList.remove('spread-turning');
  }
  function cancelTurn() { clearTurn(); }

  function finishTurn(done) {
    var t = turning;
    if (!t) return;
    if (done) {
      // stay on the current message while any leaf of it is still in view
      var stay = false;
      for (var s = 0; s < spread.cols; s++) { var L = locate(t.to + s); if (L && L.page === current) stay = true; }
      if (stay) { spread.g = t.to; place(); }
      else {
        // the next (or previous) message: show it at once, without waiting for the address bar
        var next = locate(t.to).page;
        try { history.pushState(null, '', '#' + pages[next].id); } catch (e) {}
        spread.startAt = t.to;
        turning = null;          // layoutSpread() must not clear the leaves still covering the page…
        show(next, false);
        turning = t;             // …until the new page is in place underneath
      }
    }
    clearTurn();
  }

  // Keys and other buttons: turn one leaf all the way
  function turn(dir) {
    if (opening) return;   // the book is still opening from its cover
    if (turning) { runTo(turning.dir === dir ? 1 : 0, 300); return; }
    if (startTurn(dir)) runTo(1);
  }

  // When the book opens, the leaf lifts a little and settles back: it can be turned
  function peek() {
    if (!spread.on || turning || reduceMotion || !startTurn(1)) return;
    var t = turning, t0 = performance.now(), dur = 1500;
    (function frame(now) {
      if (turning !== t) return;                       // the reader took hold of the leaf
      var k = Math.min(1, (now - t0) / dur);
      setProgress(0.2 * Math.sin(Math.PI * k));
      if (k < 1) t.anim = requestAnimationFrame(frame);
      else clearTurn();
    })(t0);
  }
  function showHint() {
    var seen = 0;
    try { seen = +localStorage.getItem(HINT_KEY) || 0; localStorage.setItem(HINT_KEY, String(seen + 1)); } catch (e) {}
    if (seen >= 3) return;
    pages[current].appendChild(hint);
    hint.classList.remove('is-shown');
    void hint.offsetWidth;   // restart the fade
    hint.classList.add('is-shown');
  }
  function openSpread() {
    if (!spreadEl || spread.on || current < 0) return;
    spread.on = true;
    root.classList.add('book-spread');
    window.scrollTo(0, 0);
    layoutSpread('first');
    clearTimeout(peekTimer);
    peekTimer = setTimeout(function () { if (!spread.on) return; showHint(); peek(); }, 650);
  }
  function closeSpread() {
    if (!spread.on) return;
    clearTurn();
    spread.on = false;
    root.classList.remove('book-spread', 'book-spread--single');
    pages.forEach(function (p) { var c = colsOf(p); if (c) c.style.transform = ''; });
    clearTimeout(peekTimer);
    [folio, hint].concat(curls, fills).forEach(function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); });
  }

  // ---- Opening the book from its cover: tap the cover and it flies up and swings open at the preface ----
  var coverEl = spreadEl ? document.querySelector('.hero-media .book-cover') : null;
  var opening = false;
  function lerp(a, b, k) { return a + (b - a) * k; }
  function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  // Run fn(eased, raw) on each frame for ms; fn returning false stops it (done is then not called)
  function animate(ms, fn, done) {
    var t0 = performance.now();
    (function frame(now) {
      var k = Math.min(1, (now - t0) / ms);
      if (fn(easeInOut(k), k) === false) return;
      if (k < 1) requestAnimationFrame(frame); else if (done) done();
    })(t0);
  }
  function openFromCover() {
    if (opening || isReading()) return;
    enterFullscreen();
    function toPreface() {
      if (current !== 0) {
        try { history.replaceState(null, '', '#' + pages[0].id); } catch (e) {}
        show(0, false);
      }
      setReading(true, true);
    }
    if (reduceMotion) { toPreface(); return; }
    opening = true;

    // a copy of the cover, laid over the real one, is what moves
    var r = coverEl.getBoundingClientRect();
    var x0 = r.left, y0 = r.top, w0 = r.width, h0 = r.height;
    var veil = document.createElement('div');
    veil.className = 'cover-veil';
    var fly = coverEl.cloneNode(true);
    fly.className = 'book-cover book-cover--image cover-fly';
    fly.removeAttribute('role'); fly.removeAttribute('tabindex'); fly.removeAttribute('aria-label');
    fly.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + w0 + 'px;height:' + h0 + 'px';
    document.body.appendChild(veil);
    document.body.appendChild(fly);
    coverEl.style.visibility = 'hidden';
    var edges = fly.querySelector('.book-cover__pages');
    var page = null, t = null;

    function finish() {
      opening = false;
      if (veil.parentNode) veil.parentNode.removeChild(veil);
      if (fly.parentNode) fly.parentNode.removeChild(fly);
      if (page) page.classList.remove('cover-opening');
      coverEl.style.visibility = '';
      if (turning === t && t) clearTurn();
      if (spread.on) showHint();
    }

    // Where the leaf the cover lands on lies, and the cover's own shape fitted inside it (none of it cut off)
    var ar = w0 / h0;
    function landing() {
      var pr = page.getBoundingClientRect(), two = spread.cols === 2;
      var lx = two ? pr.left + pr.width / 2 : pr.left, lw = two ? pr.width / 2 : pr.width, lh = pr.height;
      var ch = Math.min(lh, lw / ar), cw = ch * ar;
      return { lx: lx, ly: pr.top, lw: lw, lh: lh, x: lx + (lw - cw) / 2, y: pr.top + (lh - ch) / 2, w: cw, h: ch };
    }

    // 1. the screen fades to the reading colour while the book lifts off the page
    animate(340, function (e) {
      veil.style.opacity = e;
      fly.style.transform = 'scale(' + lerp(1, 1.05, e) + ')';
    }, function () {
      // 2. reading mode opens underneath, at the preface, with the first leaf laid ready: the cover
      //    flies onto it while the screen clears and the leaf comes into view round it
      toPreface();
      clearTimeout(peekTimer);
      if (!spread.on || turning) { finish(); return; }
      page = pages[current];
      page.classList.add('cover-opening');
      var two = spread.cols === 2, L = landing();
      var leaf = document.createElement('div');
      leaf.className = 'leaf-turn cover-leaf ' + (two ? 'leaf-turn--r' : 'leaf-turn--single');
      var front = document.createElement('div');
      front.className = 'leaf-face leaf-front cover-face ' + (two ? 'leaf-face--r' : 'leaf-face--single');
      var img = fly.querySelector('.book-cover__image').cloneNode(true);
      img.style.cssText = 'inset:auto;left:' + (L.x - L.lx) + 'px;top:' + (L.y - L.ly) + 'px;width:' + L.w + 'px;height:' + L.h + 'px;visibility:hidden';
      front.appendChild(img);
      leaf.appendChild(front);
      leaf.appendChild(two ? faceAt('leaf-back', spread.g, 'l') : face('leaf-back', null, 0, 'single'));
      var mask = null;   // the left of the book is still bare desk until the cover lands there
      if (two) { mask = document.createElement('div'); mask.className = 'cover-mask'; page.appendChild(mask); }
      page.appendChild(leaf);
      t = turning = { dir: 1, to: spread.g, under: mask, turn: leaf, p: 0, anim: 0 };
      root.classList.add('spread-turning');
      setProgress(0);
      animate(700, function (e) {
        if (turning !== t) { finish(); return false; }   // the layout changed (full screen): the book is open
        var L = landing();
        fly.style.left = lerp(x0, L.x, e) + 'px';
        fly.style.top = lerp(y0, L.y, e) + 'px';
        fly.style.width = lerp(w0, L.w, e) + 'px';
        fly.style.height = lerp(h0, L.h, e) + 'px';
        fly.style.transform = 'scale(' + lerp(1.05, 1, e) + ')';
        veil.style.opacity = String(1 - e);
        if (edges) edges.style.opacity = String(1 - e);
      }, function () {
        // 3. the cover now lies on the leaf; the leaf swings open over the spine, its back the first page
        img.style.visibility = '';
        veil.parentNode.removeChild(veil);
        fly.parentNode.removeChild(fly);
        animate(950, function (e) {
          if (turning !== t) { finish(); return false; }
          setProgress(e);
        }, finish);
      });
    });
  }
  if (coverEl) {
    coverEl.classList.add('book-cover--openable');
    coverEl.setAttribute('role', 'button');
    coverEl.tabIndex = 0;
    coverEl.setAttribute('aria-label', 'पुस्तक खोलें');
    coverEl.setAttribute('data-en-aria-label', 'Open the book');
    coverEl.addEventListener('click', openFromCover);
    coverEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFromCover(); }
    });
  }

  if (spreadEl) {
    // Swipe a leaf to turn it: the leaf follows the finger (or the mouse, dragged)
    var drag = null;
    pages.forEach(function (p) {
      p.addEventListener('pointerdown', function (e) {
        if (!spread.on || opening || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
        if (e.target.closest('a,button,input,select,textarea')) return;
        if (turning) { runTo(turning.p > 0.5 ? 1 : 0, 250); return; }
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, started: false, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
      });
      p.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.started) {
          if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) {
            if (Math.abs(dy) > 24) drag = null;   // not a sideways swipe
            return;
          }
          if (!startTurn(dx < 0 ? 1 : -1)) { drag = null; return; }
          drag.started = true;
          try { p.setPointerCapture(e.pointerId); } catch (err) {}
          p.classList.add('is-dragging');
        }
        var dt = e.timeStamp - drag.lastT;
        if (dt > 0) drag.v = (e.clientX - drag.lastX) / dt;   // px per ms
        drag.lastX = e.clientX; drag.lastT = e.timeStamp;
        // a full turn is about the width of the book (one leaf on narrow screens)
        var span = geo.pageW * (spread.cols === 2 ? 0.75 : 0.85);
        var p01 = Math.max(0, Math.min(1, (turning.dir > 0 ? -dx : dx) / span));
        setProgress(p01);
      });
      var end = function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null;
        p.classList.remove('is-dragging');
        if (!d.started || !turning) return;
        var flick = (turning.dir > 0 ? -d.v : d.v) > 0.45;          // a quick flick turns the leaf too
        var back = (turning.dir > 0 ? d.v : -d.v) > 0.45;
        runTo(!back && (turning.p > 0.33 || flick) ? 1 : 0, 560);
      };
      p.addEventListener('pointerup', end);
      p.addEventListener('pointercancel', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        drag = null; p.classList.remove('is-dragging');
        if (turning) runTo(0, 300);
      });
    });
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      if (!spread.on) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { layoutSpread('keep'); }, 120);
    });
    document.addEventListener('mip:lang', function () { if (spread.on) layoutSpread('first'); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { countsKey = ''; if (spread.on) layoutSpread('keep'); });
  }

  // First page: from the URL, else the intro
  var start = indexFromHash();
  var resume = false;
  try { resume = localStorage.getItem(READ_KEY) === '1'; } catch (e) {}
  paintTheme();
  show(start >= 0 ? start : 0, start >= 0 && !resume);
  if (resume) setReading(true, true);
})();
