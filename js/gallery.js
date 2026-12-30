/* Gallery - a full-screen photo viewer.
   Without this script every photo shows and each one links to its full-size file. */
(function () {
  'use strict';

  // A page may hold several photo groups ([data-gallery]); the viewer steps through the group that was clicked.
  var grids = Array.prototype.slice.call(document.querySelectorAll('[data-gallery]'));
  if (!grids.length) return;
  var tiles = [];

  var DIGITS = '०१२३४५६७८९';
  function deva(n) { return String(n).replace(/[0-9]/g, function (d) { return DIGITS[d]; }); }
  // Photo numbers in the page's language: १ / १२ in Hindi, 1 / 12 in English
  function num(n) { return window.MIPLang && window.MIPLang.get() === 'en' ? String(n) : deva(n); }
  function visibleTiles() { return tiles.filter(function (t) { return !t.hidden; }); }

  /* ---------- Viewer ---------- */
  var dlg = document.getElementById('lightbox');
  if (!dlg || typeof dlg.showModal !== 'function') return;   // old browsers: links open the photo
  var img = dlg.querySelector('[data-lb-img]');
  var caption = dlg.querySelector('[data-lb-caption]');
  var counter = dlg.querySelector('[data-lb-count]');
  var list = [];
  var index = 0;

  function render() {
    var tile = list[index];
    var link = tile.querySelector('[data-open]');
    var thumb = tile.querySelector('img');
    img.src = link.getAttribute('href');
    img.alt = thumb.alt;
    img.width = thumb.width;
    img.height = thumb.height;
    caption.textContent = thumb.alt;
    counter.textContent = num(index + 1) + ' / ' + num(list.length);
  }
  document.addEventListener('mip:lang', function () { if (dlg.open && list.length) render(); });
  function step(d) {
    if (!list.length) return;
    index = (index + d + list.length) % list.length;
    render();
  }
  function open(tile) {
    tiles = Array.prototype.slice.call(tile.closest('[data-gallery]').querySelectorAll('[data-tile]'));
    list = visibleTiles();
    index = Math.max(0, list.indexOf(tile));
    render();
    dlg.showModal();
    document.body.classList.add('no-scroll');
  }

  grids.forEach(function (grid) {
    grid.addEventListener('click', function (e) {
      var link = e.target.closest('[data-open]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   // let "open in new tab" work
      e.preventDefault();
      open(link.closest('[data-tile]'));
    });
  });

  dlg.querySelector('[data-lb-prev]').addEventListener('click', function () { step(-1); });
  dlg.querySelector('[data-lb-next]').addEventListener('click', function () { step(1); });
  dlg.querySelector('[data-lb-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('close', function () { document.body.classList.remove('no-scroll'); img.removeAttribute('src'); });
  // Click on the dark backdrop closes
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });

  // Swipe on phones
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    x0 = null;
  });
})();
