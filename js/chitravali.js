/* Chitravali folders: the page shows the folders; a tap opens one folder's photos above them.
   The address keeps the open folder (gallery.html#bhajan), so Back works and a folder can be shared.
   Without this script all folders are simply open, one below the other. */
(function () {
  'use strict';
  var pages = document.querySelector('[data-folders]');
  if (!pages) return;
  var secs = Array.prototype.slice.call(pages.querySelectorAll('.cv-sec'));
  pages.classList.add('is-folders');

  function show(move) {
    var id = location.hash.slice(1);
    var open = null;
    secs.forEach(function (s) {
      var on = s.id === id;
      s.classList.toggle('is-open', on);
      if (on) open = s;
      var card = pages.querySelector('.cv-folder[href="#' + s.id + '"]');
      if (on) card.setAttribute('aria-current', 'true'); else card.removeAttribute('aria-current');
    });
    pages.classList.toggle('has-open', !!open);
    if (open) {
      open.scrollIntoView();
      if (move) open.querySelector('.cv-title').focus({ preventScroll: true });
    } else if (move) {
      document.getElementById('photos').scrollIntoView();
    }
  }
  window.addEventListener('hashchange', function () {
    if (location.hash !== '#top' && location.hash !== '#main') show(true);
  });
  show(false);
})();
