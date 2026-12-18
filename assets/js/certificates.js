/* The About page. 1. On a small screen the drawing of the jobs moves along with its string, until it is touched.
   2. The puzzle of certificates: the pieces come together once, and the certificate pops up next to the piece that the mouse is on.
   A click or a tap opens it large (look.js). Without this file the pieces are plain links to the pictures. */
(function () {
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  (function () {
    var box = document.querySelector('.walk'), far = box && box.scrollWidth - box.clientWidth, id, T = 8000; if (!box || far < 12 || calm) return;
    var touch = ['pointerdown', 'wheel', 'touchstart', 'keydown', 'focusin'];
    function stop() { cancelAnimationFrame(id); touch.forEach(function (e) { box.removeEventListener(e, stop); }); }
    touch.forEach(function (e) { box.addEventListener(e, stop, { passive: true }); });
    var t0 = performance.now() + 200; (function step(t) { var k = Math.max(0, Math.min(1, (t - t0) / T)); box.scrollLeft = Math.max(0, k * box.scrollWidth - box.clientWidth * .62); if (k < 1) id = requestAnimationFrame(step); else stop(); })(t0);
  })();

  var box = document.querySelector('.puzzle-box'); if (!box) return; var list = box.querySelector('.puzzle'), A = [].slice.call(box.querySelectorAll('a'));
  if (window.IntersectionObserver && !calm) {
    list.classList.add('loose');
    var io = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; io.disconnect(); list.classList.add('join'); list.classList.remove('loose'); setTimeout(function () { list.classList.remove('join'); }, 1300); }, { threshold: .3 }); io.observe(list);
  }
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;

  var pop = document.createElement('div'), img = new Image(), now, ready; pop.className = 'cert'; pop.setAttribute('aria-hidden', 'true'); img.alt = ''; pop.append(img); box.append(pop);
  function load() { if (ready) return; ready = 1; A.forEach(function (a) { new Image().src = a.href; }); }
  function show(a) {
    if (document.querySelector('dialog[open]')) return; now = a; load();
    var b = box.getBoundingClientRect(), r = a.getBoundingClientRect(), k = a.dataset.h / a.dataset.w, top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    var right = document.documentElement.clientWidth - r.right, left = r.left, side = right >= left ? 1 : -1, w = Math.min(520, Math.max(right, left) + r.width * .09 - 12, (innerHeight - top - 40) / k), h = w * k;
    var x = side > 0 ? r.right - r.width * .09 : r.left + r.width * .09 - w, y = Math.max(top + 12, Math.min(r.top + r.height / 2 - h / 2, innerHeight - h - 24));
    img.src = a.href; img.width = a.dataset.w; img.height = a.dataset.h; pop.style.cssText = 'left:' + (x - b.left) + 'px;top:' + (y - b.top) + 'px;width:' + w + 'px;--ox:' + (side > 0 ? 0 : 100) + '%;--oy:' + (r.top + r.height / 2 - y) + 'px';
    pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
  }
  function hide() { now = null; pop.classList.remove('on'); }
  A.forEach(function (a) {
    a.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(a); }); a.addEventListener('pointerleave', function () { if (now === a) hide(); });
    a.addEventListener('focus', function () { if (a.matches(':focus-visible')) show(a); }); a.addEventListener('blur', function () { if (now === a) hide(); }); a.addEventListener('click', hide);
  });
  list.addEventListener('pointerenter', load); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
})();
