/* The home page. The red string runs from left to right. Where it arrives, the handwriting appears and a light red shadow passes behind that part of the drawing.
   When the page scrolls, the drawing and its string stay at the top, a little smaller, so that there is room to read. */
(function () {
  var root = document.documentElement, body = document.body, hold = document.getElementById('journey'), below = document.getElementById('below');
  var box = hold.querySelector('.pano'), roll = hold.querySelector('.roll'), street = hold.querySelector('.street'), low = below.querySelector('.pano'), cols = document.querySelector('.cols');
  var T = 9000, ROW = 24, id, on, W, H, R, B, S, F, p = 0, share = 0;

  /* 1. what stays at the top */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function far(el) { return Math.max(0, el.scrollWidth - el.clientWidth); }
  function turn() { var a = share * far(box), b = share * far(low); if (Math.abs(box.scrollLeft - a) > 1) box.scrollLeft = a; if (Math.abs(low.scrollLeft - b) > 1) low.scrollLeft = b; }
  function measure() {
    var V = root.clientHeight, c = getComputedStyle(cols), small = matchMedia('(max-width:44rem)').matches;
    hold.classList.remove('kept'); hold.removeAttribute('style');
    W = root.clientWidth; H = hold.offsetHeight; R = roll.offsetWidth; B = street.offsetHeight; on = V >= 480 && H > 0;
    var text = cols.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
    S = Math.min((H - ROW - 12) / H, small ? (V * .25 - ROW) / H : Math.min((V * .42 - ROW) / H, text / R)); F = Math.round(H * S + ROW);
    root.style.setProperty('--f', (on ? F : 0) + 'px'); root.style.setProperty('--foot', document.querySelector('.foot').offsetHeight + 'px'); root.style.scrollPaddingTop = on ? F + 18 + 'px' : '';
    p = -1; place();
  }
  function place() {
    var d = H - below.getBoundingClientRect().top, q = on ? clamp(d / (H - F), 0, 1) : 0;
    if (q === p) return; p = q;
    hold.classList.toggle('kept', p > 0);
    if (!p) { hold.removeAttribute('style'); turn(); return; }
    var h = H - (H - F) * p, s = (h - ROW * p) / H, v = { s: s, r: Math.sqrt(s), m: 1 - p, k: clamp(p * 2.5 - 1.5, 0, 1), h: h + 'px', b: B * s + 'px', x: Math.max(0, (W - R * s) / 2) + 'px', w: Math.max(W, R * s) + 'px', rw: R + 'px' };
    for (var n in v) hold.style.setProperty('--' + n, v[n]);
    turn();
  }
  var due; addEventListener('scroll', function () { if (!due) { due = 1; requestAnimationFrame(function () { due = 0; place(); }); } }, { passive: true });
  addEventListener('resize', measure); street.addEventListener('load', measure);
  [box, low].forEach(function (el) { el.addEventListener('scroll', function () { var f = far(el); if (f && Math.abs(el.scrollLeft - share * f) > 1.5) { share = el.scrollLeft / f; turn(); } }, { passive: true }); });
  measure();

  /* 2. the shadow also comes back when somebody points at a part of the drawing or at the stage under it */
  var parts = hold.querySelectorAll('.part'), years = hold.querySelectorAll('.when li'), stages = below.querySelectorAll('.stops > li'), off;
  function light(n) { clearTimeout(off); [parts, years, stages].forEach(function (l) { l.forEach(function (el, i) { el.classList.toggle('lit', i === n); }); }); }
  function under(e) { var r = roll.getBoundingClientRect(); return clamp(Math.floor((e.clientX - r.left) / r.width * 5), 0, 4); }
  stages.forEach(function (li, i) { ['mouseenter', 'focusin'].forEach(function (e) { li.addEventListener(e, function () { light(i); }); }); ['mouseleave', 'focusout'].forEach(function (e) { li.addEventListener(e, function () { light(-1); }); }); });
  box.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') light(under(e)); }); box.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') light(-1); });
  box.addEventListener('click', function (e) { if (e.pointerType !== 'mouse') { light(under(e)); off = setTimeout(light, 2400, -1); } });

  /* 3. the string */
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion:reduce)').matches) { body.classList.add('j-done'); return; }
  var touch = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
  function over() { body.classList.add('j-over'); }
  function stop(e) { cancelAnimationFrame(id); body.classList.add('j-done'); if (e) over(); touch.forEach(function (e) { box.removeEventListener(e, stop); low.removeEventListener(e, stop); }); }
  function go() {
    body.classList.add('j-run'); setTimeout(over, T * 1.2); var t0 = performance.now();
    if (R - W < 12) return;
    /* on a small screen the picture moves along with the end of the string, until it is touched */
    touch.forEach(function (e) { box.addEventListener(e, stop, { passive: true }); low.addEventListener(e, stop, { passive: true }); });
    (function step(t) { var k = Math.min(1, (t - t0) / T); share = clamp((k * R - W * .62) / (R - W), 0, 1); turn(); if (k < 1) id = requestAnimationFrame(step); else stop(); })(t0);
  }
  var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); go(); } }, { threshold: .2, rootMargin: '0px 0px -12% 0px' }); o.observe(hold.querySelector('.cord'));
})();
