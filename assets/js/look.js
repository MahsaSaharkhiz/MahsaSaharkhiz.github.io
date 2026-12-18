/* Two things that stay on the page when you click them: a picture opens large with a Close button,
   and the picture of a model, a video or a news page turns into the real thing. Without this file both are plain links. */
(function () {
  var tap = matchMedia('(hover:none)').matches ? 'Tap' : 'Click';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  /* 1. pictures */
  var box, img, cap, hint, from;
  function build() {
    box = el('dialog', 'picbox'); box.setAttribute('aria-label', 'Picture');
    var top = el('div', 'picbox-top'), mid = el('div', 'picbox-in'), close = el('button', '', 'Close'); close.type = 'button'; hint = el('p');
    img = el('img'); cap = el('p', 'picbox-cap'); top.append(hint, close); mid.append(img); box.append(top, mid, cap); document.body.append(box);
    close.addEventListener('click', function () { box.close(); });
    mid.addEventListener('click', function (e) {
      if (e.target !== img) { box.close(); return; }
      if (!box.classList.contains('can')) return;
      var r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, near = box.classList.toggle('close-up');
      if (near) { mid.scrollLeft = x * img.naturalWidth - mid.clientWidth / 2; mid.scrollTop = y * img.naturalHeight - mid.clientHeight / 2; }
      say();
    });
    box.addEventListener('close', function () { document.documentElement.classList.remove('looking'); box.classList.remove('close-up'); img.removeAttribute('src'); if (from) from.focus({ preventScroll: true }); });
    img.addEventListener('load', say);
  }
  function say() {
    var near = box.classList.contains('close-up'), can = near || img.naturalWidth > img.clientWidth * 1.15;
    box.classList.toggle('can', can); img.style.cursor = can ? '' : 'default';
    hint.textContent = near ? tap + ' the picture to see all of it.' : can ? tap + ' the picture to come closer.' : '';
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest('main a[href]'), p = a && a.querySelector('img');
    if (!a || !/\.(webp|jpe?g|png)$/i.test(a.pathname) || !window.HTMLDialogElement) return;
    e.preventDefault(); if (!box) build();
    from = a; var f = a.closest('figure'), c = f && f.querySelector('figcaption');
    img.alt = a.dataset.alt || (p ? p.alt : a.textContent); img.src = a.href; cap.textContent = a.dataset.cap || (c ? c.textContent : ''); hint.textContent = '';
    document.documentElement.classList.add('looking'); box.showModal();
  });

  /* 2. models, videos, news pages */
  document.querySelectorAll('.model').forEach(function (f) {
    var a = f.querySelector('.model-start'), c = f.querySelector('figcaption'), was = c.innerHTML, live = f.dataset.live === 'true', note = f.dataset.note;
    if (!live && !note) return;
    a.addEventListener('click', function (e) {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      var body = el('div', live ? 'frame' : 'model-note'), bar = el('p', 'model-bar'), back = el('button', '', 'Back to the picture'), own = el('a', '', 'Open it in its own window');
      back.type = 'button'; own.href = a.href; own.target = '_blank'; own.rel = 'noopener'; bar.append(back, own);
      if (live) {
        var w = el('p', 'model-wait', 'Loading'), m = el('iframe'); m.title = f.dataset.title; m.allowFullscreen = true; m.allow = 'fullscreen; autoplay';
        m.addEventListener('load', function () { w.remove(); }); m.src = f.dataset.src; body.append(w, m);
        if (f.dataset.hint) c.textContent = f.dataset.hint + (!f.classList.contains('page-in') && f.clientWidth < 672 ? ' Swipe sideways to see the graphs.' : '');
      } else { body.append(el('p', '', note)); }
      a.hidden = true; a.style.display = 'none'; f.classList.add('on'); f.insertBefore(body, c); f.append(bar);
      back.addEventListener('click', function () { body.remove(); bar.remove(); a.hidden = false; a.style.display = ''; f.classList.remove('on'); c.innerHTML = was; a.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); });
      var r = f.getBoundingClientRect(), free = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (r.top < free || r.bottom > innerHeight) f.scrollIntoView({ block: 'start' });
      back.focus({ preventScroll: true });
    });
  });
})();
