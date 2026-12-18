/* A small agent-based model on the map of Buffalo. One house stands for 100 households.
   Real: how many owners and renters live in each census tract. Invented: who has a driveway, and every number in step(). */
(function () {
  var box = document.getElementById('city'); if (!box) return;
  var plan = box.querySelector('.plan'), cv = plan.querySelector('canvas'), cx = cv.getContext('2d'), say = box.querySelector('.say'), here = box.querySelector('.here'), go = box.querySelector('.go'), chg = box.querySelector('[name=chargers]'), land = box.querySelector('[name=landlords]'), chart = box.querySelector('.run svg'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = null, A = [], T = [], year = 0, timer = 0, ties = [], hist = [[0, 0]], k = 1, over = -1, t0 = 0, raf = 0, YEARS = 12, seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function ready(d) {
    D = d; T = d.tracts.map(function (t) { return { name: t[0], n: t[1], own: t[2], p: new Path2D(t[3]) }; }); D.np = new Path2D(d.near);
    for (var i = 0; i < d.homes.length; i += 4) { var own = !!d.homes[i + 2]; A.push({ x: d.homes[i], y: d.homes[i + 1], own: own, t: d.homes[i + 3], drive: rnd() < (own ? 0.75 : 0.35), ev: 0 }); }
    A.forEach(function (a) { a.near = A.filter(function (b) { return b !== a; }).map(function (b) { return [(a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y), b]; }).sort(function (p, q) { return p[0] - q[0]; }).slice(0, 7).map(function (p) { return p[1]; }); });
    A.sort(function (p, q) { return p.y - q.y; }); go.disabled = false; size(); tell();
  }
  function size() { if (!D) return; var w = plan.clientWidth, q = Math.min(2.5, window.devicePixelRatio || 1); k = w / D.w; plan.style.height = Math.round(D.h * k) + 'px'; cv.width = w * q; cv.height = D.h * k * q; cv.dataset.q = q; draw(); }
  function glyph(x, y, s) { cx.beginPath(); cx.moveTo(x - s, y + s * 0.9); cx.lineTo(x - s, y - s * 0.25); cx.lineTo(x, y - s * 1.15); cx.lineTo(x + s, y - s * 0.25); cx.lineTo(x + s, y + s * 0.9); cx.closePath(); }
  function draw() {
    var q = +cv.dataset.q, s = Math.max(2.5, 5.1 * k) / k; cx.setTransform(q * k, 0, 0, q * k, 0, 0); cx.clearRect(0, 0, D.w, D.h); cx.lineJoin = 'round';
    cx.fillStyle = '#dde2dc'; cx.fill(D.np); cx.fillStyle = '#fbfcfa'; T.forEach(function (t, i) { cx.fillStyle = i === over ? '#f3e4c4' : '#fbfcfa'; cx.fill(t.p); }); cx.strokeStyle = '#c2ccc2'; cx.lineWidth = 0.9 / k; T.forEach(function (t) { cx.stroke(t.p); });
    var u = still ? 1 : Math.min(1, (performance.now() - t0) / 420); cx.strokeStyle = '#a63a2b'; cx.lineWidth = 1.3 / k; cx.globalAlpha = 0.75;
    ties.forEach(function (e) { var a = e[0], b = e[1], mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 9; cx.beginPath(); cx.moveTo(a.x, a.y); cx.quadraticCurveTo(a.x + (mx - a.x) * u, a.y + (my - a.y) * u, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u); cx.stroke(); }); cx.globalAlpha = 1;
    A.forEach(function (a) {
      var on = a.ev && (a.ev < year || u > 0.6 || a.ev === -1); glyph(a.x, a.y, on ? s * 1.22 : s); cx.lineWidth = (on ? 2 : 1.15) / k;
      if (a.own) { cx.fillStyle = on ? '#a63a2b' : '#3d5a43'; cx.fill(); if (on) { cx.strokeStyle = '#fff'; cx.lineWidth = 0.8 / k; cx.stroke(); } } else { cx.fillStyle = on ? '#f6cfc7' : '#fff'; cx.fill(); cx.strokeStyle = on ? '#a63a2b' : '#3d5a43'; cx.stroke(); }
    });
    cancelAnimationFrame(raf); if (u < 1) raf = requestAnimationFrame(draw);
  }
  function count() { var o = 0, r = 0, O = 0, R = 0; A.forEach(function (a) { if (a.own) { O++; if (a.ev) o++; } else { R++; if (a.ev) r++; } }); return { o: o, r: r, O: O, R: R }; }
  function tell() {
    var c = count(), pc = function (a, b) { var v = Math.round(100 * a / b); return a && !v ? 'under 1' : v; }; say.textContent = ''; var b = document.createElement('b'); b.textContent = 'Year ' + year + '.'; say.append(b, ' ' + pc(c.o, c.O) + ' in 100 owners and ' + pc(c.r, c.R) + ' in 100 renters have an electric car.');
    var X = function (i) { return 34 + i * 246 / YEARS; }, Y = function (v) { return 112 - v * 100; }, l = function (j) { return hist.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p[j]).toFixed(1); }).join(''); }, e = hist[hist.length - 1], n = hist.length - 1, yo = Y(e[0]), yr = Y(e[1]); if (Math.abs(yo - yr) < 15) yr = yo + (yr >= yo ? 15 : -15); if (yr > 118) { yr = 112; yo = 97; }
    chart.innerHTML = '<path d="M34 12V112H284" class="ax"/><path d="M34 62H284" class="half"/><text x="29" y="17" text-anchor="end">all</text><text x="29" y="66" text-anchor="end">half</text><text x="29" y="114" text-anchor="end">0</text><text x="34" y="130">now</text><text x="280" y="130" text-anchor="end">year ' + YEARS + '</text><path d="' + l(0) + '" class="lo"/><path d="' + l(1) + '" class="lr"/><circle cx="' + X(n) + '" cy="' + Y(e[0]) + '" r="3.6" class="do"/><circle cx="' + X(n) + '" cy="' + Y(e[1]) + '" r="3.6" class="dr"/>' + (n < 1 ? '' : '<text x="' + (X(n) + 8) + '" y="' + (yo + 4) + '" class="b">owners</text><text x="' + (X(n) + 8) + '" y="' + (yr + 4) + '" class="b">renters</text>');
  }
  function push() { var c = count(); hist.push([c.o / c.O, c.r / c.R]); }
  function reset(keep) { clearInterval(timer); timer = 0; year = 0; ties = []; A.forEach(function (a) { if (a.ev !== -1 || !keep) a.ev = 0; }); var c = count(); hist = [[c.o / c.O, c.r / c.R]]; go.textContent = 'Run twelve years'; draw(); tell(); }
  function step() {
    year++; ties = []; var next = [];
    A.forEach(function (a) { if (a.ev) return; var m = a.near.filter(function (b) { return b.ev; }), p = (0.02 + 0.36 * m.length / a.near.length) * (a.drive ? 1 : chg.checked ? 0.7 : 0.05) * (a.own ? 1 : land.checked ? 0.85 : 0.3); if (Math.random() < p) { next.push(a); if (m.length) ties.push([m[Math.floor(Math.random() * m.length)], a]); } });
    next.forEach(function (a) { a.ev = year; }); push(); t0 = performance.now(); draw(); tell(); if (year >= YEARS) { clearInterval(timer); timer = 0; go.textContent = 'Run it again'; }
  }
  go.addEventListener('click', function () { if (timer) { clearInterval(timer); timer = 0; go.textContent = 'Go on'; return; } if (year >= YEARS || !year) reset(true); if (still) { while (year < YEARS) step(); return; } go.textContent = 'Pause'; timer = setInterval(step, 640); step(); });
  [chg, land].forEach(function (c) { c.addEventListener('change', function () { var go2 = timer; if (go2) return; if (year) reset(true); }); });
  box.querySelector('.clear').addEventListener('click', function () { reset(false); });
  function where(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }
  function tract(p) { var q = +cv.dataset.q; cx.setTransform(1, 0, 0, 1, 0, 0); for (var i = 0; i < T.length; i++) if (cx.isPointInPath(T[i].p, p[0], p[1])) return i; return -1; }
  function point(e) { var i = tract(where(e)); if (i === over) return; over = i; if (i < 0) here.textContent = here.dataset.t; else { var t = T[i]; here.textContent = ''; var b = document.createElement('b'); b.textContent = 'Census tract ' + t.name + '. '; here.append(b, t.n ? t.n.toLocaleString('en-US') + ' households, ' + Math.round(100 * (t.n - t.own) / t.n) + ' percent rent.' : 'Almost nobody lives here.'); } draw(); }
  cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') point(e); }); cv.addEventListener('pointerleave', function () { if (over > -1) { over = -1; here.textContent = here.dataset.t; draw(); } });
  cv.addEventListener('click', function (e) { var p = where(e), b = null, d = 260; A.forEach(function (a) { var q = (a.x - p[0]) * (a.x - p[0]) + (a.y - p[1]) * (a.y - p[1]); if (q < d) { d = q; b = a; } }); over = -2; point(e); if (b && !b.ev) { b.ev = year || -1; if (!year) { var c = count(); hist = [[c.o / c.O, c.r / c.R]]; } t0 = 0; draw(); tell(); } });
  go.disabled = true; here.dataset.t = here.textContent; var io = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; io.disconnect(); fetch(box.dataset.src).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(ready).catch(function () { say.textContent = 'The map did not load. Please reload the page.'; }); }, { rootMargin: '700px' }); io.observe(box); new ResizeObserver(size).observe(plan);
})();
