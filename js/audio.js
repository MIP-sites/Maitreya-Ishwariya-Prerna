/* Audio player (spiritual.html, education.html, about.html): one <audio>, a large player in the page and a small one
   that appears at the bottom while the large one is scrolled out of view. */
(function () {
  'use strict';
  var box = document.querySelector('[data-aplayer]');
  if (!box) return;
  var mini = document.querySelector('[data-amini]');
  var audio = box.querySelector('[data-ap-audio]');
  var seek = box.querySelector('[data-ap-seek]');
  var total = box.querySelector('[data-ap-total]');
  var error = box.querySelector('[data-ap-error]');
  var plays = document.querySelectorAll('[data-ap-play]');
  var nows = document.querySelectorAll('[data-ap-now]');
  var started = false, boxSeen = true, dragging = false;

  var pick = function (hi, en) { return window.MIPLang ? window.MIPLang.pick(hi, en) : hi; };

  // Our own controls replace the browser's
  audio.controls = false;
  box.querySelector('[data-ap-play]').hidden = false;
  box.querySelector('[data-ap-row]').hidden = false;

  // 5:07, always in English digits (the owner's choice)
  function clock(s) {
    if (!isFinite(s)) return '-:--';
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }

  function drawTime() {
    var d = audio.duration, t = dragging ? seek.value / 1000 * d : audio.currentTime;
    nows.forEach(function (n) { n.textContent = clock(t || 0); });
    total.textContent = clock(d);
    if (!dragging) seek.value = d ? Math.round(t / d * 1000) : 0;
    seek.style.setProperty('--p', seek.value / 10 + '%');
    seek.setAttribute('aria-valuetext', clock(t || 0));
  }
  function drawState() {
    var on = !audio.paused;
    box.classList.toggle('is-playing', on);
    mini.classList.toggle('is-playing', on);
    plays.forEach(function (b) { b.setAttribute('aria-label', on ? pick('रोकें', 'Pause') : pick('सुनें', 'Play')); });
    mini.hidden = !started || boxSeen;
  }
  function failed() { error.textContent = pick('ऑडियो नहीं चल पाया। कृपया फिर से प्रयास करें।', 'The audio could not be played. Please try again.'); }

  plays.forEach(function (b) {
    b.addEventListener('click', function () {
      if (!audio.paused) { audio.pause(); return; }
      error.textContent = '';
      if (audio.error) audio.load();
      var p = audio.play();
      if (p) p.catch(function (e) { if (e.name !== 'AbortError') failed(); });
    });
  });
  document.querySelector('[data-ap-close]').addEventListener('click', function () {
    started = false;
    audio.pause();
    drawState();
  });

  seek.addEventListener('input', function () { dragging = true; drawTime(); });
  seek.addEventListener('change', function () {
    if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration;
    dragging = false;
    drawTime();
  });

  audio.addEventListener('play', function () { started = true; drawState(); });
  audio.addEventListener('pause', drawState);
  audio.addEventListener('ended', function () { started = false; audio.currentTime = 0; drawState(); });
  ['timeupdate', 'loadedmetadata', 'durationchange', 'seeked'].forEach(function (n) { audio.addEventListener(n, drawTime); });
  document.addEventListener('mip:lang', function () { drawTime(); drawState(); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { boxSeen = es[es.length - 1].isIntersecting; drawState(); }, { rootMargin: '-80px 0px 0px 0px' }).observe(box);
  }

  // Title and logo on the phone's lock screen
  if ('mediaSession' in navigator && window.MediaMetadata) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: box.querySelector('.aplayer__title .lang-hi').textContent, artist: 'मैत्रेय ईश्वरीय प्रेरणा',
      artwork: [{ src: 'assets/images/logo-full.png', sizes: '500x500', type: 'image/png' }]
    });
  }

  drawTime();
  drawState();
})();
