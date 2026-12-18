/* The map on the Projects page: two lines drawn like a transit map in pen.
   The upper line is work, the lower line is study, and the stars are competitions.
   Everything comes from _data/projects.yml. */
(function () {
  var fig = document.getElementById('map');
  var src = document.getElementById('metro-data');
  if (!fig || !src) return;
  var D = JSON.parse(src.textContent);
  var NS = 'http://www.w3.org/2000/svg';
  var SLOT = 24, LEFT = 52, RIGHT = 150, YT = 150, YB = 328, TOP = 'work';
  function yOf(line) { return line === TOP ? YT : YB; }

  function el(n, a, p) {
    var e = document.createElementNS(NS, n);
    for (var k in a) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  }

  /* the stations, in time order */
  var S = [], segs = [];
  D.academic.forEach(function (g) {
    var seg = { id: g.id, line: 'study', label: g.label || [g.degree], st: [] };
    var its = g.items.slice().reverse(), n = its.length, span = g.to - g.from;
    its.forEach(function (it, k) {
      var s = {
        id: it.id, line: 'study', kind: 'a', short: it.short, name: it.name, seg: seg,
        key: it.at != null ? it.at : g.from + span * (k + .5) / n,
        lines: [it.thesis || (it.course ? 'Course: ' + it.course : ''), it.instructor ? 'Instructor: ' + it.instructor : '', g.degree + ', ' + g.school.split(',')[0]]
      };
      S.push(s); seg.st.push(s);
    });
    segs.push(seg);
  });
  var workOn = [];
  D.professional.forEach(function (o) {
    o.roles.forEach(function (r) {
      var seg = { id: r.id, line: 'work', label: [r.label || o.org], st: [], long: (r.to || r.from) - r.from >= 2 };
      workOn.push([r.from, r.to || r.from + .5]);
      r.items.slice().reverse().forEach(function (it, k) {
        var s = {
          id: it.id, line: 'work', kind: 'p', short: it.short, name: it.name, seg: seg, collab: !!it.collab,
          key: it.at != null ? it.at : r.from + .004 * k,
          lines: [r.role, o.org === 'On my own' ? 'On my own, ' + o.where : o.org + (o.where && o.where !== o.org ? ', ' + o.where : ''), r.when + (it.note ? '. ' + it.note : ''), it.collab ? 'As a collaborator' : '']
        };
        S.push(s); seg.st.push(s);
      });
      segs.push(seg);
    });
  });
  D.competitions.forEach(function (c) {
    S.push({ id: c.id, line: c.line, kind: 'c', short: c.short, name: c.name, key: c.at,
      lines: [/^(Held|By) /.test(c.kind) ? c.type + ' ' + c.kind.charAt(0).toLowerCase() + c.kind.slice(1) : c.kind, c.when] });
  });
  S.sort(function (a, b) { return a.key - b.key; });

  /* places on the line: even steps, a little more where years pass without a station */
  var x = LEFT;
  S.forEach(function (s, i) {
    if (i) x += SLOT + Math.min(48, Math.max(0, s.key - S[i - 1].key - .7) * 15);
    s.x = x;
  });
  var W = Math.ceil(x + RIGHT), H = YB + 150;
  function X(t) {
    if (t <= S[0].key) return S[0].x - (S[0].key - t) * 40;
    for (var i = 1; i < S.length; i++) if (t <= S[i].key) {
      var a = S[i - 1], b = S[i];
      return b.key === a.key ? a.x : a.x + (b.x - a.x) * (t - a.key) / (b.key - a.key);
    }
    var z = S[S.length - 1];
    return Math.min(W - 40, z.x + (t - z.key) * 40);
  }

  /* pen lines: a little unsteady, never ruled */
  function rnd(i) { var v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
  var seed = 1;
  function pen(x1, y1, x2, y2, amp) {
    var len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(len / 16));
    var nx = -(y2 - y1) / len, ny = (x2 - x1) / len, pts = [];
    seed += 7;
    for (var i = 0; i <= n; i++) {
      var t = i / n, j = (i === 0 || i === n) ? 0 : (rnd(seed + i) - .5) * 2 * (amp || .8);
      pts.push([x1 + (x2 - x1) * t + nx * j, y1 + (y2 - y1) * t + ny * j]);
    }
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (i = 1; i < pts.length - 1; i++) {
      var m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
      d += 'Q' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ' + m[0].toFixed(1) + ' ' + m[1].toFixed(1);
    }
    return d + 'L' + pts[n][0].toFixed(1) + ' ' + pts[n][1].toFixed(1);
  }
  function ring(cx, cy, r) {
    var d = '', n = 14; seed += 3;
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2 + .3, rr = r + (rnd(seed + i % n) - .5) * .7;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1);
    }
    return d + 'Z';
  }
  function star(cx, cy, r) {
    var d = '';
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1);
    }
    return d + 'Z';
  }
  function spans(list, join) {
    list.sort(function (a, b) { return a[0] - b[0]; });
    var out = [];
    list.forEach(function (s) {
      var l = out[out.length - 1];
      if (l && s[0] <= l[1] + join) l[1] = Math.max(l[1], s[1]); else out.push([s[0], s[1]]);
    });
    return out;
  }

  var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'group', 'aria-labelledby': 'map-title' });
  el('title', { id: 'map-title' }, svg).textContent = 'Map of my projects in time. The upper line is my jobs, the lower line is my degrees, and the stars are competitions and a workshop.';
  var gGap = el('g', { 'class': 'gap', 'aria-hidden': 'true' }, svg);
  var gLine = el('g', { 'class': 'lines', 'aria-hidden': 'true' }, svg);
  var gAxis = el('g', { 'class': 'axis', 'aria-hidden': 'true' }, svg);
  var gSeg = el('g', { 'class': 'segs' }, svg);
  var gSt = el('g', { 'class': 'stations' }, svg);

  /* the two lines, solid while I was studying or working, dotted in between */
  function drawLine(on, y, kind) {
    var first = X(on[0][0]) - 14, last = W - 70;
    var cur = first;
    on.forEach(function (s, i) {
      var a = Math.max(first, X(s[0])), b = X(s[1]);
      if (i === 0) a = first;
      if (a > cur + 2) el('path', { d: pen(cur, y, a, y, .4) }, gGap);
      if (kind === 'study') {
        el('path', { d: pen(a, y - 3.4, b, y - 3.4, .7) }, gLine);
        el('path', { d: pen(a, y + 3.4, b, y + 3.4, .7) }, gLine);
        el('path', { 'class': 'cap', d: pen(a, y - 6, a, y + 6, .3) }, gLine);
        el('path', { 'class': 'cap', d: pen(b, y - 6, b, y + 6, .3) }, gLine);
      } else {
        el('path', { 'class': 'solid', d: pen(a, y, b, y, .7) }, gLine);
      }
      cur = b;
    });
    if (last > cur + 2) el('path', { d: pen(cur, y, last, y, .4) }, gGap);
  }
  var studyOn = spans(D.academic.map(function (g) { return [g.from, g.to]; }), .4);
  drawLine(studyOn, yOf('study'), 'study');
  drawLine(spans(workOn, .4), yOf('work'), 'work');

  /* the years, between the lines */
  var YA = YT + 94, ax0 = X(Math.floor(S[0].key)) - 6, ax1 = W - 46;
  el('path', { d: pen(ax0, YA, ax1, YA, .5) }, gAxis);
  el('path', { d: pen(ax1 - 11, YA - 6, ax1, YA, .2) + pen(ax1, YA, ax1 - 11, YA + 6, .2) }, gAxis);
  var lastLab = -99, y0 = Math.floor(S[0].key), y1 = Math.floor(S[S.length - 1].key);
  for (var yr = y0; yr <= y1; yr++) {
    var xx = X(yr);
    if (xx > ax1 - 14) break;
    el('path', { d: pen(xx, YA - 4, xx, YA + 4, .2) }, gAxis);
    if (xx - lastLab >= 34) {
      var t = el('text', { x: Math.max(xx, 18), y: YA + 19, 'text-anchor': 'middle' }, gAxis);
      t.textContent = yr; lastLab = xx;
    }
  }

  /* who each stretch of line belongs to: a job under the upper line, a degree over the lower one */
  /* a job with one short station is named on its card only, so the labels stay readable */
  segs.forEach(function (sg) {
    if (!sg.st.length || (sg.line === 'work' && sg.st.length < 2 && !sg.long)) return;
    var xs = sg.st.map(function (s) { return s.x; });
    var a = Math.min.apply(null, xs) - 9, b = Math.max.apply(null, xs) + 9;
    var top = sg.line === TOP;
    var g = el('a', { href: '#' + sg.id, 'class': 'seg ' + sg.line }, gSeg);
    g.setAttribute('data-seg', sg.id);
    sg.g = g;
    var by = top ? YT + 15 : YB - 15;
    el('path', { 'class': 'br', d: pen(a, by, b, by, .3) + pen(a, by - (top ? 4 : -4), a, by, .1) + pen(b, by - (top ? 4 : -4), b, by, .1) }, g);
    var t = el('text', { x: a + 1, 'class': 'hand' }, g);
    sg.label.forEach(function (ln, i) {
      el('tspan', { x: a + 1, dy: i ? 16 : 0 }, t).textContent = ln;
    });
    sg.t = t; sg.a = a; sg.b = b;
  });
  var rowsS, rowsW;
  function placeLabels() {
    rowsS = [[], [], []]; rowsW = [[], [], []];
    segs.slice().sort(function (p, q) { return (p.a || 0) - (q.a || 0); }).forEach(function (sg) {
      if (!sg.t) return;
      var w = 0;
      try { w = sg.t.getBBox().width; } catch (e) { w = sg.label[0].length * 7; }
      var top = sg.line === TOP, rows = top ? rowsS : rowsW, lines = sg.label.length;
      var a = sg.a, b = a + w;
      for (var r = 0; r < rows.length; r++) {
        var ok = rows[r].every(function (q) { return b + 12 < q[0] || a > q[1] + 12; });
        if (lines > 1 && r + 1 < rows.length) ok = ok && rows[r + 1].every(function (q) { return b + 12 < q[0] || a > q[1] + 12; });
        if (ok || r === rows.length - 1) {
          rows[r].push([a, b]); if (lines > 1 && r + 1 < rows.length) rows[r + 1].push([a, b]);
          var y = top ? YT + 34 + r * 17 : YB - 26 - r * 17 - (lines - 1) * 16;
          sg.t.setAttribute('y', y);
          [].forEach.call(sg.t.childNodes, function (ts, i) { ts.setAttribute('dy', i ? 16 : 0); if (!i) ts.setAttribute('y', y); });
          break;
        }
      }
    });
  }

  /* the stations, with their names at an angle, as on a transit map */
  S.forEach(function (s) {
    var y = yOf(s.line);
    var label = s.name + '. ' + s.lines.filter(Boolean).join('. ');
    var a = el('a', { href: '#' + s.id, 'class': 'stn k-' + s.kind + ' ' + s.line + (s.collab ? ' collab' : ''), 'aria-label': label }, gSt);
    s.g = a;
    a.setAttribute('data-id', s.id);
    el('title', {}, a).textContent = s.name;
    if (s.kind === 'c') el('path', { 'class': 'star', d: star(s.x, y, 10.5) }, a);
    else el('path', { 'class': 'dot', d: ring(s.x, y, 6.6) }, a);
    var t = s.line === TOP
      ? el('text', { transform: 'translate(' + (s.x + 6) + ' ' + (y - 12) + ') rotate(-45)' }, a)
      : el('text', { transform: 'translate(' + (s.x + 7) + ' ' + (y + 15) + ') rotate(45)' }, a);
    t.textContent = s.short;
    el('rect', { 'class': 'hit', x: s.x - 11, y: y - 11, width: 22, height: 22 }, a);
  });

  var box = fig.querySelector('.metro-scroll');
  box.appendChild(svg);

  /* a card with what the station is and where it belongs */
  var card = document.createElement('div');
  card.className = 'mcard'; card.hidden = true; card.setAttribute('aria-hidden', 'true');
  fig.appendChild(card);
  function light(s, on) {
    s.g.classList.toggle('on', on);
    if (s.seg && s.seg.g) s.seg.g.classList.toggle('on', on);
  }
  function show(s) {
    S.forEach(function (o) { if (o !== s) light(o, false); });
    light(s, true);
    card.innerHTML = '';
    var b = document.createElement('b'); b.textContent = s.name; card.appendChild(b);
    s.lines.filter(Boolean).forEach(function (l) {
      var p = document.createElement('span'); p.textContent = l; card.appendChild(p);
    });
    card.hidden = false;
    var r = s.g.querySelector('.dot,.star').getBoundingClientRect(), f = fig.getBoundingClientRect();
    var cx = r.left + r.width / 2 - f.left, top = s.line === TOP ? r.bottom - f.top + 14 : r.top - f.top - card.offsetHeight - 14;
    var bx = box.getBoundingClientRect(), lo = Math.max(bx.left, 0) - f.left + 6, hi = Math.min(bx.right, document.documentElement.clientWidth) - f.left - card.offsetWidth - 6;
    var left = Math.max(lo, Math.min(hi, cx - card.offsetWidth / 2));
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }
  function hide() { card.hidden = true; S.forEach(function (o) { light(o, false); }); }
  S.forEach(function (s) {
    s.g.addEventListener('mouseenter', function () { show(s); });
    s.g.addEventListener('focus', function () { show(s); });
    s.g.addEventListener('mouseleave', hide);
    s.g.addEventListener('blur', hide);
  });
  segs.forEach(function (sg) {
    if (!sg.g) return;
    function on(v) { sg.st.forEach(function (s) { s.g.classList.toggle('on', v); }); sg.g.classList.toggle('on', v); }
    sg.g.addEventListener('mouseenter', function () { on(true); });
    sg.g.addEventListener('mouseleave', function () { on(false); });
    sg.g.addEventListener('focus', function () { on(true); });
    sg.g.addEventListener('blur', function () { on(false); });
  });

  function ready() {
    placeLabels();
    fig.classList.add('m-ready');
    if (box.scrollWidth > box.clientWidth + 4) box.scrollLeft = box.scrollWidth;
    fig.classList.toggle('scrolls', box.scrollWidth > box.clientWidth + 4);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ready); else ready();
  window.addEventListener('resize', function () { card.hidden = true; fig.classList.toggle('scrolls', box.scrollWidth > box.clientWidth + 4); });
})();
