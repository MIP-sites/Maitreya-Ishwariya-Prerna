/* Upcoming event - opens an invitation (photo or PDF) in a viewer on the page.
   Without this script each invitation simply opens in a new tab. */
(function () {
  'use strict';

  var list = document.querySelector('[data-invites]');
  var dlg = document.getElementById('invite-viewer');
  if (!list || !dlg || typeof dlg.showModal !== 'function') return;

  var stage = dlg.querySelector('[data-iv-stage]');
  var title = dlg.querySelector('[data-iv-title]');
  var date = dlg.querySelector('[data-iv-date]');

  function open(media) {
    var type = media.getAttribute('data-type');
    var src = media.getAttribute('data-src');
    stage.textContent = '';
    if (type === 'pdf') {
      var frame = document.createElement('iframe');
      frame.src = src;
      frame.title = media.getAttribute('data-title');
      frame.setAttribute('allow', 'fullscreen');
      stage.appendChild(frame);
    } else {
      var img = document.createElement('img');
      img.src = src;
      img.alt = media.getAttribute('data-title');
      img.referrerPolicy = 'no-referrer';
      stage.appendChild(img);
    }
    title.textContent = media.getAttribute('data-title');
    var en = window.MIPLang && window.MIPLang.get() === 'en';
    date.textContent = (en && media.getAttribute('data-date-en')) || media.getAttribute('data-date') || '';
    date.hidden = !date.textContent;
    dlg.showModal();
    document.body.classList.add('no-scroll');
  }

  list.addEventListener('click', function (e) {
    var media = e.target.closest('[data-invite]');
    if (!media || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;   // let "open in new tab" work
    // Phones that can't show a PDF inside the page: open the uploaded PDF itself instead
    var src = media.getAttribute('data-src') || '';
    if (media.getAttribute('data-type') === 'pdf' && navigator.pdfViewerEnabled === false && src.indexOf('drive.google.com') === -1) return;
    e.preventDefault();
    open(media);
  });

  dlg.querySelector('[data-iv-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // click on the backdrop
  dlg.addEventListener('close', function () {
    document.body.classList.remove('no-scroll');
    stage.textContent = '';   // stops the PDF / image loading
  });
})();
