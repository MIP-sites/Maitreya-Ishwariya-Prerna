/* Maitreya Ishwariya Prerna - Home page interactions */
(function () {
  'use strict';

  /* ---------- Restart a CSS entry animation ---------- */
  function replayFade(el) {
    el.classList.remove('fade');
    void el.offsetWidth; // force reflow so the animation runs again
    el.classList.add('fade');
  }

  /* ---------- Menu drawer ----------
     The drawer is an HTML popover, so the header's menu button opens it even
     without this script. Here we only add: scroll lock while it is open,
     closing it after a link is tapped, and a fallback for old browsers. */
  var panel = document.querySelector('[data-drawer]');
  if (panel) {
    var openBtn = document.querySelector('[data-menu-open]');
    var supportsPopover = typeof panel.showPopover === 'function';

    var isOpen = function () {
      return supportsPopover ? panel.matches(':popover-open') : panel.classList.contains('is-open');
    };
    var setOpenState = function (open) {
      document.body.classList.toggle('no-scroll', open);
      openBtn.setAttribute('aria-expanded', String(open));
    };
    var closeMenu = function () {
      if (!isOpen()) return;
      // Release the scroll lock right away so a #link can scroll the page
      setOpenState(false);
      if (supportsPopover) { panel.hidePopover(); }
      else { panel.classList.remove('is-open'); setOpenState(false); openBtn.focus(); }
    };

    if (supportsPopover) {
      panel.addEventListener('toggle', function (e) { setOpenState(e.newState === 'open'); });
    } else {
      // Old browser: drive the drawer with a class instead
      document.documentElement.classList.add('no-popover');
      openBtn.addEventListener('click', function () {
        panel.classList.add('is-open'); setOpenState(true);
        var closeBtn = panel.querySelector('[data-menu-close]');
        if (closeBtn) closeBtn.focus();
      });
      panel.querySelector('[data-menu-close]').addEventListener('click', closeMenu);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
      document.addEventListener('click', function (e) {
        if (isOpen() && !panel.contains(e.target) && !openBtn.contains(e.target)) closeMenu();
      });
    }
    setOpenState(false);

    // Tapping any link in the drawer closes it (needed for same-page #links)
    panel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });

    // Only one section open at a time (older browsers do not know <details name>)
    var groups = panel.querySelectorAll('details');
    groups.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) groups.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  }

  /* ---------- Phones: bottom bar with the main pages (css/mobile.css) ----------
     Built here so there is one copy for all pages. Book pages have their own reading bar there instead. */
  if (!document.querySelector('.reader')) {
    var here = location.pathname.split('/').pop() || 'index.html';
    var tabs = [
      ['index.html', 'Home', 'Home', '<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5M10 20v-5.5h4V20"/>'],
      ['index.html#literature', 'साहित्य', 'Literature', '<path d="M12 7c-2.5-1.6-5.5-2-8-1.5v12c2.5-.5 5.5-.1 8 1.5 2.5-1.6 5.5-2 8-1.5v-12c-2.5-.5-5.5-.1-8 1.5z"/><path d="M12 7v12"/>'],
      ['maitreya.html', 'मैत्रेय', 'Maitreya', '<path d="M12 4c1.8 2.6 2.8 4.6 2.8 7a2.8 2.8 0 0 1-5.6 0c0-2.4 1-4.4 2.8-7z" fill="currentColor" stroke="none"/><path d="M12 19.5c-4 0-7.5-2-8.5-5.5 3 .2 5.5 1.5 8.5 5.5zM12 19.5c4 0 7.5-2 8.5-5.5-3 .2-5.5 1.5-8.5 5.5z"/>'],
      ['gallery.html', 'चित्रावली', 'Gallery', '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8"/>'],
      ['contact.html', 'संपर्क करें', 'Contact us', '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"/>']
    ];
    var bar = document.createElement('nav');
    bar.className = 'tabbar';
    bar.setAttribute('aria-label', document.documentElement.getAttribute('data-lang') === 'en' ? 'Main pages' : 'मुख्य लिंक');
    bar.innerHTML = tabs.map(function (t) {
      return '<a href="' + t[0] + '"' + (t[0] === here ? ' aria-current="page"' : '') + '><span class="tabbar__icon"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t[3] + '</svg></span><span class="lang-hi">' + t[1] + '</span><span class="lang-en" lang="en">' + t[2] + '</span></a>';
    }).join('');
    document.body.appendChild(bar);
    document.body.classList.add('has-tabbar');
  }

  /* ---------- Four pillars (home page only) ---------- */
  (function () {
  var pillars = Array.prototype.slice.call(document.querySelectorAll('.pillar'));
  var pBody = document.querySelector('[data-pillar-body]');
  var pEn = document.querySelector('[data-pillar-en]');
  var pName = document.querySelector('[data-pillar-name]');
  var pText = document.querySelector('[data-pillar-text]');
  var pLink = document.querySelector('[data-pillar-link]');

  var lang = function () { return window.MIPLang ? window.MIPLang.get() : 'hi'; };

  // Fill the panel from a pillar: in English the heading is the English name and the small
  // line above it the Hindi name; in Hindi the heading is the Hindi name under "विश्व शांति का स्तंभ".
  function showPillar(btn) {
    var hiName = btn.querySelector('.pillar__name .lang-hi').textContent;
    var en = lang() === 'en';
    pEn.textContent = en ? hiName : 'विश्व शांति का स्तंभ';
    pName.textContent = en ? btn.dataset.en : hiName;
    pText.textContent = en ? (btn.dataset.textEn || btn.dataset.text) : btn.dataset.text;
    pLink.href = btn.dataset.href;
  }

  pillars.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.getAttribute('aria-pressed') !== 'true') {
        pillars.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        showPillar(btn);
        replayFade(pBody);
      }
      // Phones: bring the message into view when it is below the screen
      if (window.matchMedia('(max-width:600px)').matches) pBody.parentNode.scrollIntoView({ block: 'nearest' });
    });
  });

  function showPressed() {
    var on = pillars.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
    if (on) showPillar(on);
  }
  if (pillars.length) {
    showPressed();
    document.addEventListener('mip:lang', showPressed);

    // Menu links such as index.html#vaidh open that pillar's card
    var pickFromHash = function (hash) {
      pillars.forEach(function (btn) {
        if (btn.id && hash === '#' + btn.id && btn.getAttribute('aria-pressed') !== 'true') {
          pillars.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
          showPillar(btn);
        }
      });
    };
    pickFromHash(location.hash);
    window.addEventListener('hashchange', function () { pickFromHash(location.hash); });
    document.querySelectorAll('.drawer__sub a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function () { pickFromHash(a.hash); });
    });
  }
  })();

  /* ---------- Quote rotator (home page only) ---------- */
  (function () {
  if (!document.querySelector('[data-quote-dots]')) return;
  var quotes = [
    { symbol: 'lotus', hi: 'आदि अनादि काल से “सत्य” (सर्वोपरी सता) तो एक ही है, किन्तु हर युग में, एक विशिष्ट रूप में प्रगट हो कर कोई “संबुद्ध”, उनकी पवित्र और पावन “सत्य की वाणी” (अस्तित्व वाणी) से “सत्य” को उजागर करते है। उनकी विवेक प्रज्ञा को जगाकर, खुद स्वयं ही “संबुद्ध” हो, इस “सत्य” से अवगत करवाते है। अनेको जीव (अंश) को सत्य (ईश्वर) की राह पर ले चलते है और सत्य (ईश्वर) की राह पर चलना, यही तो धर्म हैं।',
      en: 'Since time without beginning, “Truth” (the Supreme Power) has been one, but in every age an “Enlightened One” appears in a particular form and reveals “Truth” through a pure and sacred “voice of Truth”.' },
    { symbol: 'lamps', hi: 'प्रज्वलित दीपक की सहायता से ही, दूसरा दीपक प्रज्वलित होता है। बिल्कुल इसी तरह, “जीवंत संबुद्ध” (जीवंत ज्योत) के माध्यम से जिज्ञासु के हृदय का दीपक प्रज्वलित होता है और धीरे-धीरे जिज्ञासु, “संबुद्ध” के संग लगते जाते है और उनके हृदय की ज्योत, ज्ञान और प्रेम से प्रज्वलित होती जाती है। ऐसे देखते ही देखते दीपमाला बनना आरंभ हो जाती है।',
      en: 'Only with the help of a lit lamp is another lamp lit… and so, before you know it, a row of lamps begins to form.' },
    { symbol: 'pillars', hi: 'हे धरती माँ के अमूल्य स्तंभ… अब समय नहीं है लूल होने का… आज समय है पुरातन युग की भांति स्थिर और सशक्त होने का। धरती का संतुलन स्थापित करने हेतु आपको पुनः सशक्त होना ही होगा।',
      en: 'O priceless pillars of Mother Earth… now is not the time to be feeble… today is the time to be steady and strong, as in the ancient age.' },
    // The four below are word for word from the PDF of 20-12-2026 (pages 2-4 and 7), its spelling and quote marks included
    { symbol: 'ghee', hi: 'घी से छल्लो छल भरा हुआ और बाती को धारण किया हुआ दीपक भी प्रज्ज्वलित्त ज्योत की सहायता से ही प्रज्ज्वलित्त होता है, बिल्कुल इसी तरह चाहे मानव स्वयं के बोध के लिए लाख यत्न करले किन्तु "जीवंत संबुद्ध" (प्रत्यक्ष जागृत विभूति) के सानिध्य से ही मानव हृदय की ज्योत प्रज्ज्वलित्त होती है।',
      en: 'Even a lamp brimming with ghee and holding its wick is lit only with the help of a burning flame. In just the same way, however much a person strives to know the self, it is only in the presence of a "living Enlightened One" that the flame of the human heart is lit.' },
    { symbol: 'flute', hi: 'बांस की लकड़ी का एक टुकड़ा, जब तक अंदर से भरा हुआ होता है, तब तक वह बांसुरी नहीं बन पाता है और मीठे सुर भी उनमें से नहीं निकल पाते है, ठीक इसी प्रकार मानव भी जब तक अहंकार, नफ़रत, ईर्ष्या और भिन्न-भिन्न इच्छाएं, इत्यादि से भरा हुआ होता है, तब तक स्वयं के वास्तविक स्वरूप को प्राप्त नहीं हो पाता है और उनके भीतर से ईश्वरीय वाणी के सुर भी नहीं प्रगट हो पाते है।',
      en: 'As long as a piece of bamboo is full inside, it cannot become a flute and no sweet notes can come from it. In the same way, as long as a person is full of ego, hatred, envy and all kinds of desires, they cannot reach their own true nature, nor can the notes of the divine voice arise from within.' },
    { symbol: 'bird', hi: 'जैसे कोई परिंदा, अपनी एक पंख द्वारा गगन में उड़ान नहीं भर पाता है, बिल्कुल इसी प्रकार, कोई भी मनुष्य प्रेम और ज्ञान (Wisdom) रूपी पंख में से किसी एक पंख के साथ पूरी उड़ान भरने में असक्षम है इसलिए, दोनों पंखों की अनिवार्यता के लिए प्रत्यक्ष प्रबुद्ध के संग लग कर बुद्धि में "विवेक की ज्योत"और हृदय में "प्रेम की ज्योत" प्रज्ज्वलित्त करनी होगी।',
      en: 'As a bird cannot fly in the sky with one wing, no one can take full flight with only one of the two wings of love and wisdom. Both are needed, and so, in the company of a living awakened one, the "flame of discernment" must be lit in the mind and the "flame of love" in the heart.' },
    { symbol: 'light', hi: 'खुद में छिपे शत्रुओं को देखने का सरल उपाय यह है कि, जो भी भीतर के शत्रु, जैसे कि काम, क्रोध, लोभ, मोह, ईर्ष्या, अहंकार, वासना इत्यादि... यदि किसी अन्य व्यक्ति में दिखते है, तो समझना कि वह उनके भीतर हो या ना हो, किंतु वह सभी आंतरिक शत्रु खुद के भीतर अवश्य ही मौजूद है। इसी कारणवश, ख़ुद को उन शत्रुओं की प्रतीति किसी अन्य व्यक्ति में होती है। हर मनुष्य को ख़ुद के अंतःकरण के अनुरूप ही संसार दिखता है।',
      en: 'The simple way to see the enemies hidden in oneself: whichever inner enemies, such as lust, anger, greed, attachment, envy and ego, are seen in another person, know that whether or not they are in that person, they are surely within oneself. Everyone sees the world according to their own inner self.' }
  ];
  var quoteText = function (q) { return window.MIPLang ? window.MIPLang.pick(q.hi, q.en) : q.hi; };
  var qBox = document.querySelector('[data-quote]');
  var qText = document.querySelector('[data-quote-text]');
  var dotsWrap = document.querySelector('[data-quote-dots]');
  var qi = 0;
  var timer = null;
  var symbol = document.querySelector('.symbol');
  // How long a quote stays: by its number of words (about 5.5 a second), plus a moment for the change itself
  function readingTime() { return 1000 + qText.textContent.trim().split(/\s+/).length / 5.5 * 1000; }
  var auto = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = !('IntersectionObserver' in window);   // the time counts only while the quote is on the screen
  var dots = quotes.map(function (_, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot';
    b.setAttribute('aria-label', 'वचन ' + (i + 1) + ' दिखाएँ');   // js/lang.js swaps in the English
    b.setAttribute('data-en-aria-label', 'Show quote ' + (i + 1));
    b.appendChild(document.createElement('span'));
    b.addEventListener('click', function () { showQuote(i); });
    dotsWrap.appendChild(b);
    return b;
  });

  function showQuote(i) {
    qi = (i + quotes.length) % quotes.length;
    qText.textContent = quoteText(quotes[qi]);
    dots.forEach(function (d, j) { d.setAttribute('aria-current', String(j === qi)); });
    if (symbol) symbol.setAttribute('data-symbol', quotes[qi].symbol);
    qBox.classList.toggle('quote--long', quotes[qi].hi.length > 330);   // css: slightly smaller letters
    replayFade(qBox);
    restartTimer();
  }
  function restartTimer() {
    clearTimeout(timer);
    if (auto && seen) timer = setTimeout(function () { showQuote(qi + 1); }, readingTime());
  }

  document.querySelector('[data-quote-prev]').addEventListener('click', function () { showQuote(qi - 1); });
  document.querySelector('[data-quote-next]').addEventListener('click', function () { showQuote(qi + 1); });

  dots.forEach(function (d, j) { d.setAttribute('aria-current', String(j === 0)); });
  qText.textContent = quoteText(quotes[0]);
  document.addEventListener('mip:lang', function () { qText.textContent = quoteText(quotes[qi]); restartTimer(); });
  if (!seen) {
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; restartTimer(); }, { threshold: 0.4 }).observe(qBox);
  } else restartTimer();
  })();

  /* ---------- Footer year ---------- */
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Header: smaller logo and name once the page is scrolled (css: .is-compact) ---------- */
  var siteTop = document.querySelector('.site-top');
  if (siteTop) {
    var compact = function () { siteTop.classList.toggle('is-compact', window.scrollY > 60); };
    window.addEventListener('scroll', compact, { passive: true });
    compact();
  }
  /* ---------- Header links: on narrow screens, scroll the current page's link into view ---------- */
  var topnav = document.querySelector('[data-topnav]');
  var current = topnav && topnav.querySelector('[aria-current="page"]');
  if (current && topnav.scrollWidth > topnav.clientWidth) {
    topnav.scrollLeft = current.offsetLeft - topnav.offsetLeft - (topnav.clientWidth - current.offsetWidth) / 2;
  }
  // Fade the right edge while more links are hidden off to the right
  if (topnav) {
    var markMore = function () {
      topnav.classList.toggle('topnav--more', topnav.scrollLeft + topnav.clientWidth < topnav.scrollWidth - 4);
    };
    topnav.addEventListener('scroll', markMore, { passive: true });
    window.addEventListener('resize', markMore);
    window.addEventListener('load', markMore);   // web fonts change the links' widths
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(markMore);
    markMore();
  }

  /* ---------- YouTube videos ----------
     <a data-yt="VIDEO_ID" href="https://www.youtube.com/watch?v=…">picture</a>: a click plays the video
     in the picture's place. Nothing is loaded from YouTube before that. Opened as a file on disk
     (file://) YouTube refuses to play inside a page, so there the link opens YouTube instead. */
  /* One video at a time: starting another, or leaving its folder in the gallery, brings the picture back */
  var playing = null;
  function stopVideo() {
    if (playing) playing.player.replaceWith(playing.link);
    playing = null;
  }
  window.addEventListener('hashchange', function () {
    if (playing && playing.player.closest('.cv-sec')) stopVideo();
  });
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('[data-yt]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (!/^https?:$/.test(location.protocol)) return;
    e.preventDefault();
    var player = document.createElement('iframe');
    player.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(link.getAttribute('data-yt')) + '?autoplay=1&rel=0';
    player.title = link.getAttribute('aria-label') || 'YouTube';
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share';
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.allowFullscreen = true;
    stopVideo();
    link.replaceWith(player);
    playing = { player: player, link: link };
    player.focus();
  });
})();
