/* Portfolio viewer (portfolio.php): draws the Portfolio PDF's pages with PDF.js, so it reads the same
   on phones, tablets and computers (phones can't show a PDF inside a page by themselves).
   Only the pages near the screen are drawn; pages far away are cleared again, so a long PDF stays light.
   If PDF.js can't load, the browser's own PDF viewer is used instead. */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';

const box = document.querySelector('[data-pf-viewer]');
const status = box && box.querySelector('[data-pf-status]');
const src = box && box.getAttribute('data-src');

const say = (hi, en) => { status.innerHTML = '<span class="lang-hi">' + hi + '</span><span class="lang-en" lang="en">' + en + '</span>'; };

function useBrowserViewer() {
  box.innerHTML = '';
  const frame = document.createElement('iframe');
  frame.className = 'pf-frame';
  frame.title = 'Portfolio PDF';
  frame.src = src;
  box.appendChild(frame);
}

async function start() {
  const pdfjs = await import(PDFJS + 'pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ url: src }).promise;
  const n = doc.numPages;

  // Number of pages next to the file size
  const pagesLabel = document.querySelector('[data-pf-pages]');
  if (pagesLabel) pagesLabel.innerHTML = ' · <span class="lang-hi">' + n + ' पृष्ठ</span><span class="lang-en" lang="en">' + n + (n === 1 ? ' page' : ' pages') + '</span>';

  // One sheet per page, shaped like page 1 until the page itself is drawn
  const first = (await doc.getPage(1)).getViewport({ scale: 1 });
  status.remove();
  const sheets = [];
  for (let i = 1; i <= n; i++) {
    const sheet = document.createElement('div');
    sheet.className = 'pf-sheet';
    sheet.style.aspectRatio = first.width + ' / ' + first.height;
    sheet.dataset.page = i;
    sheet.setAttribute('role', 'img');
    sheet.setAttribute('aria-label', 'Portfolio page ' + i + ' of ' + n);
    box.appendChild(sheet);
    sheets.push(sheet);
  }

  const drawn = new Map();   // sheet -> width it was drawn at
  async function draw(sheet) {
    const width = sheet.clientWidth;
    if (!width || (drawn.get(sheet) || 0) >= width) return;
    drawn.set(sheet, width);
    const page = await doc.getPage(+sheet.dataset.page);
    const base = page.getViewport({ scale: 1 });
    sheet.style.aspectRatio = base.width + ' / ' + base.height;
    const scale = (width * Math.min(window.devicePixelRatio || 1, 2)) / base.width;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    if (drawn.get(sheet) !== width) return;   // cleared or redrawn meanwhile
    sheet.replaceChildren(canvas);
    sheet.classList.add('is-drawn');
  }
  function clear(sheet) {
    drawn.delete(sheet);
    const c = sheet.querySelector('canvas');
    if (c) { c.width = c.height = 0; c.remove(); }
    sheet.classList.remove('is-drawn');
  }

  const near = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) draw(e.target).catch(() => {}); else clear(e.target); });
  }, { rootMargin: '1200px 0px' });
  sheets.forEach((s) => near.observe(s));

  // Wider screen (rotated phone, bigger window): draw the visible pages again, sharper
  let t;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => { drawn.forEach((w, s) => { if (s.clientWidth > w * 1.2) draw(s).catch(() => {}); }); }, 250);
  });
}

if (box && src) {
  start().catch(() => {
    if (!status.isConnected) box.prepend(status);
    say('पोर्टफोलियो यहाँ नहीं खुल पाया - ऊपर “पूरी स्क्रीन पर खोलें” या “PDF डाउनलोड करें” दबाएँ।',
        'The portfolio could not open here - use “Open full screen” or “Download PDF” above.');
    if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) useBrowserViewer();   // computers have their own PDF viewer
  });
}
