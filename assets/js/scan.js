/* The three steps on the Research page: McMaster Street, Owego, from the laser points in assets/data/mcmaster.bin.
   File layout: three uint32 counts (ground, above ground, ground line), then x,z pairs as uint16
   (x in centimeters along the street, z in millimeters above 240 m), then the ground line, one value per meter. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, cache = {};
  function load(src) {
    return cache[src] || (cache[src] = fetch(src).then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(function (b) {
      var n = new Uint32Array(b, 0, 3), o = 12;
      var g = new Uint16Array(b, o, n[0] * 2); o += n[0] * 4;
      var a = new Uint16Array(b, o, n[1] * 2); o += n[1] * 4;
      var l = new Uint16Array(b, o, n[2]), line = Array.from(l, function (v) { return 240 + v / 1000; });
      var base = function (x) { var i = Math.max(0, Math.min(line.length - 2, Math.floor(x - 0.5))), t = Math.max(0, Math.min(1, x - 0.5 - i)); return line[i] * (1 - t) + line[i + 1] * t; };
      var h = new Float32Array(n[1]), top = new Float32Array(284), gh = new Float32Array(n[0]);
      for (var i = 0; i < n[1]; i++) { var x = a[i * 2] / 100; h[i] = 240 + a[i * 2 + 1] / 1000 - base(x); var m = x | 0; if (h[i] > top[m]) top[m] = h[i]; }
      for (i = 0; i < n[0]; i++) gh[i] = 240 + g[i * 2 + 1] / 1000 - base(g[i * 2] / 100);
      return { g: g, a: a, h: h, gh: gh, top: top, base: base, len: 282.3 };
    }));
  }
  var stops = [[0, 154, 163, 166], [0.12, 109, 123, 128], [0.38, 79, 125, 92], [1, 18, 107, 53]], ramp = [];
  for (var k = 0; k < 24; k++) {
    var t = k / 23, s = 0; while (s < 2 && t > stops[s + 1][0]) s++;
    var p = stops[s], q = stops[s + 1], u = (t - p[0]) / (q[0] - p[0]);
    ramp.push([1, 2, 3].map(function (c) { return Math.round(p[c] + (q[c] - p[c]) * u); }));
  }
  var rgb = function (c) { return 'rgb(' + c.join(',') + ')'; }, bucket = function (h) { return Math.max(0, Math.min(23, Math.round(h / 24 * 23))); };
  function fit(c) {
    var r = Math.min(2, devicePixelRatio || 1), b = c.getBoundingClientRect();
    c.width = Math.round(b.width * r); c.height = Math.round(b.height * r);
    var x = c.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return { x: x, w: b.width, h: b.height };
  }

  /* the three steps on the research page */
  var apart = document.querySelector('.apart');
  if (apart) load(apart.dataset.src).then(function (d) {
    var cv = apart.querySelector('canvas'), cap = apart.querySelector('figcaption'), lab = apart.querySelector('.gridlabels'), st = [1, 0, 0], goal = 0, raf = 0,
      words = ['Every point is one place where the laser hit something. Nothing is labeled yet: grass, roofs, branches and wires all look alike.',
        'A filter picks out the ground, in brown. Everything else is something standing on it.',
        'Subtract the ground and the street goes flat. Now each point has a height, and the tall, round shapes turn out to be trees. The tallest one here is about ' ];
    var A = 96, B = 214, tall = 0; for (var i = A; i < B; i++) tall = Math.max(tall, d.top[i]); words[2] += tall.toFixed(0) + ' meters tall.';
    var mix = function (p, q, t) { return Math.round(p + (q - p) * t); };
    function draw() {
      var narrow = cv.clientWidth < 620, a = narrow ? 102 : A, b = narrow ? 168 : B, f = fit(cv), c = f.x, sx = f.w / (b - a), lo = 245.8, hi = 275.2, sz = f.h / (hi - lo), i, x, z, r = narrow ? 1.6 : 1.7;
      var g1 = st[1], n = st[2], zero = 246.9;
      if (n > 0.02) { c.strokeStyle = 'rgba(87,99,106,' + 0.45 * n + ')'; c.lineWidth = 1; [0, 10, 20].forEach(function (m) { var y = Math.round(f.h - (zero + m - lo) * sz) + 0.5; c.beginPath(); c.moveTo(0, y); c.lineTo(f.w, y); c.stroke(); }); }
      lab.innerHTML = n > 0.9 ? [0, 10, 20].map(function (m) { return '<span style="top:' + (f.h - (zero + m - lo) * sz - 2) + 'px">' + (m ? m + ' m' : 'ground') + '</span>'; }).join('') : '';
      var raw = [120, 130, 135], pale = [176, 183, 186];
      for (var q = 0; q < 24; q++) { var mid = raw.map(function (v, j) { return mix(v, pale[j], g1 * (1 - n)); }); c.fillStyle = rgb(mid.map(function (v, j) { return mix(v, ramp[q][j], n); }));
        for (i = 0; i < d.h.length; i++) { if (bucket(d.h[i]) !== q) continue; x = d.a[i * 2] / 100; if (x < a || x > b) continue; z = 240 + d.a[i * 2 + 1] / 1000; z += (zero + d.h[i] - z) * n; c.fillRect((x - a) * sx, f.h - (z - lo) * sz, r, r); } }
      c.fillStyle = rgb([mix(120, 170, g1), mix(130, 85, g1), mix(135, 0, g1)]);
      for (i = 0; i < d.gh.length; i++) { x = d.g[i * 2] / 100; if (x < a || x > b) continue; z = 240 + d.g[i * 2 + 1] / 1000; z += (zero + d.gh[i] * 0.12 - z) * n; c.fillRect((x - a) * sx, f.h - (z - lo) * sz, r, r); }
    }
    function go(k) {
      goal = k; cap.textContent = words[k]; var from = st.slice(), to = [1, k > 0 ? 1 : 0, k > 1 ? 1 : 0], t0 = performance.now(); cancelAnimationFrame(raf);
      if (still) { st = to; draw(); return; }
      raf = requestAnimationFrame(function step(t) { var u = Math.max(0, Math.min(1, (t - t0) / 750)), e = u * u * (3 - 2 * u); st = from.map(function (v, i) { return v + (to[i] - v) * e; }); draw(); if (u < 1) raf = requestAnimationFrame(step); });
    }
    cap.textContent = words[0]; draw();
    apart.querySelectorAll('input').forEach(function (i) { i.addEventListener('change', function () { go(+i.value); }); if (i.checked && +i.value) go(+i.value); });
    var lw = innerWidth; addEventListener('resize', function () { if (innerWidth !== lw) { lw = innerWidth; draw(); } });
  });
})();
