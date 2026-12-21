/* Draws my research interests on the Research page, from _data/net.yml.
   The people the work is for sit in the middle. Each subject is a large round joined to them; each project is a smaller round
   joined to every subject it belongs to, and to the project it led to. Every line between two rounds has a reason, written in
   the data, and pointing at the line shows it. The shape settles by itself in 3D, older work a little to the left.
   Pointing at a round brings it to the front. Drag to turn it. */
(function () {
  var box = document.getElementById('net'), src = document.getElementById('net-data'); if (!box || !src) return;
  var D = JSON.parse(src.textContent), stage = box.querySelector('.stage'), out = box.querySelector('.say'), NS = 'http://www.w3.org/2000/svg',
    still = matchMedia('(prefers-reduced-motion: reduce)').matches, S = D.subjects, SI = {}, PI = {}, picked = [], key = null, RAD = Math.PI / 180, links = D.links || [];
  S.forEach(function (s) { SI[s.id] = s; }); D.projects.forEach(function (p) { PI[p.id] = p; });
  var el = function (n, a, p, t) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; if (p) p.appendChild(e); return e; },
    h = function (n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; },
    r1 = function (v) { return Math.round(v * 10) / 10; }, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function rnd(seed) { var s = seed % 2147483647 || 1; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  function hash(t) { var x = 7; for (var i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) % 2147483647; return x || 1; }
  var NOW = 2027, KN = [[2014, 0], [2017, .09], [2018, .13], [2022, .22], [2023, .27], [2024, .36], [2025, .48], [2026, .6], [2027, 1]];
  function TX(y) { y = clamp(y, 2014, NOW); for (var i = 1; i < KN.length; i++) if (y <= KN[i][0]) { var a = KN[i - 1], b = KN[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return 1; } /* 0 for 2014, 1 for now; recent years get more room */
  function span(w) { var m = w.match(/\d{4}/g) || ['2026'], a = +m[0]; return [a, /now/.test(w) ? NOW : m[1] ? +m[1] + .5 : a + .6]; }
  function words(t, n) { return t.split(' ').reduce(function (W, x) { var l = W[W.length - 1]; if (l && (l + ' ' + x).length < n) W[W.length - 1] = l + ' ' + x; else W.push(x); return W; }, []); }

  /* ---- the rounds */
  var core = { id: 'people', kind: 'core', name: 'People', r: 46, y0: 2013, words: [] };
  S.forEach(function (s) { s.kind = 'sub'; s.lead = !!(s.bold || s.method); s.r = s.lead ? 31 : 25; s.words = words(s.name, 15); }); /* the three subjects I study and the two ways I study them are drawn largest */
  D.projects.forEach(function (p) { var t = span(p.when); p.kind = 'pj'; p.y0 = t[0]; p.y1 = t[1]; p.big = Object.keys(p.ties).filter(function (k) { return SI[k].bold; }).length; p.r = [12, 15, 18, 21][p.big]; p.words = words(p.name, 19); });
  S.forEach(function (s) { s.y0 = Math.min.apply(0, D.projects.filter(function (p) { return p.ties[s.id]; }).map(function (p) { return p.y0; })) - .3; });
  var N = [core].concat(S, D.projects);

  /* ---- the lines, each with its reason: people to a subject, a subject to a project, a project to the one it led to */
  var C = [];
  S.forEach(function (s) { C.push({ a: core, b: s, kind: 'core', why: s.say, rest: 215, k: .07 }); });
  D.projects.forEach(function (p) { Object.keys(p.ties).forEach(function (id) { var s = SI[id]; C.push({ a: s, b: p, kind: 'tie', why: p.ties[id], rest: 150 + s.r + p.r, k: .05 }); }); });
  links.forEach(function (l) { var a = PI[l.a], b = PI[l.b]; if (!a || !b) return; if (a.y0 > b.y0 || a.y0 === b.y0 && D.projects.indexOf(a) < D.projects.indexOf(b)) { var c = a; a = b; b = c; } l.from = a; l.to = b; C.push({ a: a, b: b, kind: 'link', why: l.why, l: l, rest: 170 + a.r + b.r, k: .018 }); });
  N.forEach(function (n) { n.C = C.filter(function (c) { return c.a === n || c.b === n; }); n.pop = 0; n.tp = 0; });

  /* ---- the shape. The subjects make a ring around the people, in the order that puts the subjects sharing the most projects side by side.
     Each project sits between its subjects. Time is depth: the oldest work is far back, the newest is closest to you. */
  (function () {
    var co = function (a, b) { return D.projects.filter(function (p) { return p.ties[a.id] && p.ties[b.id]; }).length; }, rest = S.slice(1), bestO = null, bestS = -1;
    (function perm(o, left) { if (!left.length) { var q = [S[0]].concat(o), sc = 0; for (var i = 0; i < q.length; i++) sc += co(q[i], q[(i + 1) % q.length]); if (sc > bestS) { bestS = sc; bestO = q; } return; } left.forEach(function (x, i) { perm(o.concat([x]), left.slice(0, i).concat(left.slice(i + 1))); }); })([], rest);
    core.p = [0, 0, 0]; core.fix = 1;
    bestO.forEach(function (s, i) { var t = (-90 + i * 360 / bestO.length) * RAD; s.p = [(330 + 15 * (bestO.length - 6)) * Math.cos(t), -(225 + 22 * (bestO.length - 6)) * Math.sin(t), 0]; /* a wider ring when there are more subjects */ s.fix = 1; s.ring = i; });
    bestO.forEach(function (s, i) { var n = bestO[(i + 1) % bestO.length], w = D.pairs[s.id + '-' + n.id] || D.pairs[n.id + '-' + s.id]; if (w) C.push({ a: s, b: n, kind: 'side', why: w, rest: 0, k: 0 }); }); /* side by side on the ring, and joined when a reason is written for the two */
    var r = rnd(4242), yr = {}; D.projects.slice().reverse().forEach(function (p) { (yr[p.y0] = yr[p.y0] || []).push(p); });
    D.projects.forEach(function (p) { var ks = Object.keys(p.ties), q = [0, 0], same = yr[p.y0], fr = same.length > 1 ? same.indexOf(p) / same.length * .85 : .3;
      ks.forEach(function (k) { q[0] += SI[k].p[0] / ks.length; q[1] += SI[k].p[1] / ks.length; }); var d = Math.hypot(q[0], q[1]) || 1, out_ = ks.length === 1 ? 1.5 : 1.25;
      p.a0 = [q[0] * out_ + (r() - .5) * 40, q[1] * out_ + (r() - .5) * 40]; p.p = [p.a0[0], p.a0[1], 360 - TX(p.y0 + fr) * 620]; });
    var P = D.projects;
    for (var it = 0; it < 700; it++) {
      var f = P.map(function () { return [0, 0]; });
      P.forEach(function (p, i) { N.forEach(function (n) { if (n === p) return; var dx = p.p[0] - n.p[0], dy = p.p[1] - n.p[1], l = Math.hypot(dx, dy) + .01, m = p.r + n.r + 70, k = 5200 / (l * l) + (l < m ? (m - l) * .4 : 0); f[i][0] += dx / l * k; f[i][1] += dy / l * k; }); });
      C.forEach(function (c) { if (c.kind !== 'tie' && c.kind !== 'link') return; var a = c.a, b = c.b, dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], l = Math.hypot(dx, dy) + .01, rl = c.kind === 'tie' ? 150 : 170, k = (l - rl) * (c.kind === 'tie' ? .045 : .012), ia = P.indexOf(a), ib = P.indexOf(b); if (ia > -1) { f[ia][0] += dx / l * k; f[ia][1] += dy / l * k; } if (ib > -1) { f[ib][0] -= dx / l * k; f[ib][1] -= dy / l * k; } });
      P.forEach(function (p, i) { p.p[0] += clamp(f[i][0] + (p.a0[0] - p.p[0]) * .01, -10, 10); p.p[1] += clamp(f[i][1] + (p.a0[1] - p.p[1]) * .01, -10, 10); });
    }
  })();
  N.forEach(function (n) { n.C = C.filter(function (c) { return c.a === n || c.b === n; }); });

  /* ---- the view */
  var V = { roll: 0, yaw: -14 * RAD, pitch: -9 * RAD }, F = 1600;
  function proj(q) {
    var x = q[0], cr = Math.cos(V.roll), sr = Math.sin(V.roll), y = q[1] * cr - q[2] * sr, z = q[1] * sr + q[2] * cr,
      cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), x2 = x * cy - z * sy, z2 = x * sy + z * cy,
      cp = Math.cos(V.pitch), sp = Math.sin(V.pitch), y3 = y * cp - z2 * sp, z3 = y * sp + z2 * cp, k = F / (F + z3);
    return [x2 * k, -y3 * k, z3, k, x2, y3];
  }
  function back(x2, y3) { /* a sideways or upward step on the screen, turned back into the space of the drawing */
    var cr = Math.cos(V.roll), sr = Math.sin(V.roll), cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch),
      yp = y3 * cp, z2 = -y3 * sp, x = x2 * cy + z2 * sy, zp = -x2 * sy + z2 * cy;
    return [x, yp * cr + zp * sr, -yp * sr + zp * cr];
  }
  function at(n) { var c = proj(n.p); if (!n.pop) return c; var z = c[2] - 260 * n.pop, k = F / (F + z); return [c[4] * k, -c[5] * k, z, k, c[4], c[5]]; } /* a round brought forward comes toward you */
  var FS = { core: 0, sub: 20, pj: 17 };
  function lbox(n) { var c = proj(n.p), f = clamp(c[3], .85, 1.15), fs = FS[n.kind] * (n.lead ? 1.3 : 1) * f, w = Math.max.apply(0, n.words.map(function (x) { return x.length; }).concat([0])) * fs * .46 + 6, y = c[1] + n.r * c[3] + 4; return [c[0] - w / 2, y, c[0] + w / 2, y + n.words.length * fs * 1.08 + 4]; }
  function overlap(a, b) { var ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return ox > 0 && oy > 0 ? [ox, oy] : null; }
  function disc(n) { var c = proj(n.p), r = n.r * c[3] + 3; return [c[0] - r, c[1] - r, c[0] + r, c[1] + r]; }
  function cost() { var c = 0, L = N.filter(function (n) { return n.words.length; }).map(lbox), B = N.map(disc), A = L.concat(B); for (var i = 0; i < L.length; i++) for (var j = i + 1; j < A.length; j++) { var o = overlap(L[i], A[j]); if (o) c += o[0] * o[1]; }
    var X_ = B.map(function (b) { return b[0]; }).concat(B.map(function (b) { return b[2]; })), Y_ = B.map(function (b) { return b[1]; }).concat(B.map(function (b) { return b[3]; })); return c + 40 * (Math.max.apply(0, Y_) - Math.min.apply(0, Y_)) - 30 * (Math.max.apply(0, X_) - Math.min.apply(0, X_)); } /* fewer names on top of each other, and a wide shape rather than a tall one */
  (function () { /* from where you look first, nudge the rounds so no name sits on another name or on a round, and let the lines settle again */
    for (var it = 0; it < 260; it++) {
      var M = N.filter(function (n) { return n.words.length; }), L = M.map(lbox), B = N.map(disc), mv = N.map(function () { return [0, 0]; });
      for (var i = 0; i < M.length; i++) {
        for (var j = 0; j < N.length; j++) { if (N[j] === M[i]) continue; var jm = M.indexOf(N[j]), o = overlap(L[i], B[j]) || (jm > i ? overlap(L[i], L[jm]) : null); if (!o) continue;
          var ca = (L[i][0] + L[i][2]) / 2, cb = (B[j][0] + B[j][2]) / 2, ya = (L[i][1] + L[i][3]) / 2, yb = (B[j][1] + B[j][3]) / 2, ii = N.indexOf(M[i]), sx = ca < cb ? -1 : 1, sy = ya < yb ? -1 : 1;
          if (o[0] < o[1] * 2.2) { mv[ii][0] += sx * o[0] * .3; mv[j][0] -= sx * o[0] * .3; } else { mv[ii][1] += sy * o[1] * .3; mv[j][1] -= sy * o[1] * .3; } }
      }
      N.forEach(function (n, i) { if (n.fix) return; var c = proj(n.p), d = back(clamp(mv[i][0], -8, 8) / c[3], -clamp(mv[i][1], -8, 8) / c[3]); for (var t = 0; t < 2; t++) n.p[t] += d[t]; }); /* sideways and up or down only: how far back a project sits is its year */
    }
  })();
  var V0 = { roll: V.roll, yaw: V.yaw };

  /* ---- drawing: every round and every line is its own piece, so nearer pieces cover farther ones */
  var svg = el('svg', { role: 'group', 'aria-label': 'My research interests in 3D. The people the work is for are in the middle. Seven large rounds are the subjects, each joined to the people: housing, global change and urban policy, which I study, and remote sensing and agent-based modeling, the two ways I study them. Smaller rounds are projects, joined to the subjects they belong to and to the projects they led to. Every line has a reason.' }, stage),
    defs = el('defs', {}, svg), gAll = el('g', { 'aria-hidden': 'true' }, svg), gTxt = el('g', { 'class': 'names', 'aria-hidden': 'true' }, svg), gYear = el('text', { 'class': 'yearnow', 'aria-hidden': 'true' }, svg),
    gLine = el('g', {}, svg), gTop = el('g', {}, svg), E = [];
  var pat = el('pattern', { id: 'nh', patternUnits: 'userSpaceOnUse', width: 4, height: 4, patternTransform: 'rotate(-38)' }, defs); el('path', { d: 'M1 0V4', stroke: '#2b322e', 'stroke-width': 1 }, pat);
  var dof = el('filter', { id: 'dof', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs); el('feGaussianBlur', { stdDeviation: 1.3 }, dof);
  function path(g, c) { return el('path', c ? { 'class': c } : {}, g); }
  function piece(g, z) { g.classList.add('el'); E.push({ g: g, z: z }); return g; }
  /* glass in pen: paper inside, a hand-drawn edge that runs a little past where it began, a thin shaded rim away from the light, a shine and a reflection */
  function crescent(dx, dy, r2) { var o = [], i, d = [dx, dy], dd = Math.hypot(dx, dy), aa = (1 - r2 * r2 + dd * dd) / (2 * dd), hh = Math.sqrt(1 - aa * aa), ux = dx / dd, uy = dy / dd, P1 = [aa * ux - hh * uy, aa * uy + hh * ux], P2 = [aa * ux + hh * uy, aa * uy - hh * ux],
      nrm = function (v) { return (v % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI); }, ph = Math.atan2(-uy, -ux), a = Math.atan2(P1[1], P1[0]), b = Math.atan2(P2[1], P2[0]), sp = nrm(b - a), dir = nrm(ph - a) < sp ? 1 : -1; if (dir < 0) sp = 2 * Math.PI - sp;
    for (i = 0; i <= 14; i++) { var t = a + dir * sp * i / 14; o.push([Math.cos(t), Math.sin(t)]); }
    var a2 = Math.atan2(P2[1] - d[1], P2[0] - d[0]), b2 = Math.atan2(P1[1] - d[1], P1[0] - d[0]), sp2 = nrm(b2 - a2), dir2 = nrm(ph - a2) < sp2 ? 1 : -1; if (dir2 < 0) sp2 = 2 * Math.PI - sp2;
    for (i = 0; i <= 14; i++) { var t2 = a2 + dir2 * sp2 * i / 14; o.push([d[0] + r2 * Math.cos(t2), d[1] + r2 * Math.sin(t2)]); } return o; }
  var RIM = crescent(-.2, -.2, .92);
  function ball(n) {
    var r = rnd(hash(n.id) + 3), g = el('g', { 'class': 'ball ' + n.kind + (n.lead ? ' bold' : '') + (n.method ? ' method' : '') }, gAll), b = { g: g, pf: el('circle', { 'class': 'pf' }, g), sh: path(g, 'shd'), rf: path(g, 'rfl'), hl: el('ellipse', { 'class': 'hl' }, g), ed: path(g, 'edg'), a0: r() * 6.3, j: [] }; if (n.method) b.in = path(g, 'edg in'); /* the two methods: a second rim, like a lens */
    for (var i = 0; i < 14; i++) b.j.push((r() - .5) * .07);
    if (n === core) { var pe = document.getElementById('net-people'); b.pp = el('g', {}, g); if (pe) { var hp = el('g', { transform: 'translate(-80 -58) scale(1.14)' }, b.pp); hp.innerHTML = pe.content.querySelector('svg').innerHTML; } }
    return b;
  }
  function drawBall(b, c, rr) {
    b.pf.setAttribute('cx', r1(c[0])); b.pf.setAttribute('cy', r1(c[1])); b.pf.setAttribute('r', r1(rr));
    b.sh.setAttribute('d', 'M' + RIM.map(function (q) { return r1(c[0] + q[0] * rr) + ' ' + r1(c[1] + q[1] * rr); }).join('L') + 'Z');
    var P = [], i; for (i = 0; i <= 15; i++) { var t = b.a0 + i / 14 * Math.PI * 2 * 1.04, k = rr * (1 + b.j[i % 14]); P.push([c[0] + Math.cos(t) * k, c[1] + Math.sin(t) * k]); }
    var d = 'M' + r1(P[0][0]) + ' ' + r1(P[0][1]); for (i = 1; i < P.length - 1; i++) d += 'Q' + r1(P[i][0]) + ' ' + r1(P[i][1]) + ' ' + r1((P[i][0] + P[i + 1][0]) / 2) + ' ' + r1((P[i][1] + P[i + 1][1]) / 2); b.ed.setAttribute('d', d);
    if (b.in) { var Q = []; for (i = 0; i <= 15; i++) { var t2 = b.a0 + 2.1 + i / 14 * Math.PI * 2 * 1.05, k2 = rr * .8 * (1 + b.j[(i + 5) % 14] * .8); Q.push([c[0] + Math.cos(t2) * k2, c[1] + Math.sin(t2) * k2]); }
      var d2 = 'M' + r1(Q[0][0]) + ' ' + r1(Q[0][1]); for (i = 1; i < Q.length - 1; i++) d2 += 'Q' + r1(Q[i][0]) + ' ' + r1(Q[i][1]) + ' ' + r1((Q[i][0] + Q[i + 1][0]) / 2) + ' ' + r1((Q[i][1] + Q[i + 1][1]) / 2); b.in.setAttribute('d', d2); }
    var s = []; for (i = 0; i <= 6; i++) { var u = (18 + i * 10) * RAD; s.push(r1(c[0] + Math.cos(u) * rr * .74) + ' ' + r1(c[1] + Math.sin(u) * rr * .74)); } b.rf.setAttribute('d', 'M' + s.join('L'));
    b.hl.setAttribute('cx', r1(c[0] - rr * .36)); b.hl.setAttribute('cy', r1(c[1] - rr * .42)); b.hl.setAttribute('rx', r1(rr * .25)); b.hl.setAttribute('ry', r1(rr * .13)); b.hl.setAttribute('transform', 'rotate(-38 ' + r1(c[0] - rr * .36) + ' ' + r1(c[1] - rr * .42) + ')');
    if (b.pp) b.pp.setAttribute('transform', 'translate(' + r1(c[0]) + ' ' + r1(c[1] + rr * .06) + ') scale(' + r1(rr / 150 * 100) / 100 + ')');
  }
  /* a glass rod from the edge of one round to the edge of the other */
  function rod(c) { var g = el('g', { 'class': 'rod ' + c.kind }, gAll); return { g: g, f: path(g, 'rf'), e: path(g, 're'), m: path(g, 'rm') }; }
  function drawRod(o, A, B, ra, rb, w, grow) {
    var dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux, s0 = Math.min(ra * .9, d * .45), e1 = Math.max(d - rb * .9, d * .55), e = s0 + (e1 - s0) * grow;
    if (e - s0 < 1.5) { o.f.setAttribute('d', ''); o.e.setAttribute('d', ''); o.m.setAttribute('d', ''); return; }
    var P = function (t, s) { return r1(A[0] + ux * t + nx * s) + ' ' + r1(A[1] + uy * t + ny * s); }, hw = w / 2;
    o.f.setAttribute('d', 'M' + P(s0, -hw) + 'L' + P(e, -hw * .92) + 'L' + P(e, hw * .92) + 'L' + P(s0, hw) + 'Z');
    o.e.setAttribute('d', 'M' + P(s0, -hw) + 'L' + P(e, -hw * .92) + 'M' + P(s0, hw) + 'L' + P(e, hw * .92));
    o.m.setAttribute('d', 'M' + P(s0 + 2, hw * .35) + 'L' + P(e - 2, hw * .3));
  }
  var RW = { core: 11, side: 9, tie: 7, link: 4.5 };

  N.forEach(function (n) { n.b = ball(n); piece(n.b.g, function () { return at(n)[2]; }); if (n.words.length) { n.t = el('text', { 'class': 'lbl ' + n.kind + (n.lead ? ' bold' : '') + (n.method ? ' method' : ''), 'text-anchor': 'middle' }, gTxt); n.words.forEach(function (x, i) { el('tspan', { dy: i ? '1.06em' : 0 }, n.t, x); }); } });
  C.forEach(function (c) { c.o = rod(c); piece(c.o.g, function () { return (at(c.a)[2] + at(c.b)[2]) / 2 + 1; }); });
  /* what can be pointed at: the lines first, the rounds above them */
  C.forEach(function (c) {
    c.hit = path(gTop, 'feel'); c.hit.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !drag) why(c); }); c.hit.addEventListener('click', function () { if (!moved) { picked = []; why(c, true); } });
  });
  N.forEach(function (n) {
    var lab = n === core ? 'The people the work is for' : n.kind === 'sub' ? n.name + ', a subject' : n.name + ', ' + n.when + '. ' + n.say;
    if (n.t) n.lh = el('rect', { 'class': 'grab', 'aria-hidden': 'true' }, gTop); /* the name can be pointed at too */
    var g = n.hit = el('circle', { 'class': 'grab ' + n.kind + (n.lead ? ' bold' : ''), tabindex: 0, role: 'button', 'aria-label': lab }, gTop); if (n.kind === 'sub') g.setAttribute('aria-pressed', 'false');
    var look = function (hold) { front(n); if (n.kind === 'pj') show(n, hold); else if (n.kind === 'sub') { if (hold) pick(n); else subj(n); } else people(hold); };
    [g, n.lh].forEach(function (t) { if (!t) return; t.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !drag) look(false); }); t.addEventListener('pointerleave', function () { front(null); });
      t.addEventListener('click', function () { if (!moved) { if (n.kind !== 'sub') picked = []; look(true); } }); });
    g.addEventListener('focus', function () { look(false); }); g.addEventListener('blur', function () { front(null); });
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (n.kind === 'sub') look(true); else { var a = out.querySelector('a'); if (a) a.focus(); } } });
  });
  function front(n) { N.forEach(function (m) { m.tp = m === n ? 1 : 0; }); dirty(); }

  /* ---- painting one frame */
  var T = NOW, dN = 0, dF = 1, frame = 0, rafd = 0;
  function grown(n) { return n === core ? 1 : clamp((T - n.y0) / .45, 0, 1); }
  function paint() {
    rafd = 0; frame++; var moving = false;
    N.forEach(function (n) { if (Math.abs(n.tp - n.pop) > .01) { n.pop += (n.tp - n.pop) * (still ? 1 : .22); moving = true; } else n.pop = n.tp; });
    N.forEach(function (n) {
      var g = grown(n), vis = g > 0; n.b.g.style.display = n.hit.style.display = vis ? '' : 'none'; if (n.lh) n.lh.style.display = vis ? '' : 'none'; if (n.t) n.t.style.display = vis ? '' : 'none'; n.c = null; if (!vis) return;
      var c = at(n), rr = n.r * c[3] * (1 + .3 * n.pop) * (.3 + .7 * g); n.c = c; n.rr = rr; drawBall(n.b, c, rr);
      n.hit.setAttribute('cx', r1(c[0])); n.hit.setAttribute('cy', r1(c[1])); n.hit.setAttribute('r', r1(Math.max(14, rr + 5)));
      if (n.t) n.t.style.setProperty('--g', r1(g * 100) / 100);
    });
    names();
    C.forEach(function (c) {
      var vis = c.a.c && c.b.c; c.o.g.style.display = c.hit.style.display = vis ? '' : 'none'; if (!vis) return; var g = Math.min(grown(c.a), grown(c.b)), k = (c.a.c[3] + c.b.c[3]) / 2;
      drawRod(c.o, c.a.c, c.b.c, c.a.rr, c.b.rr, RW[c.kind] * k, g); c.hit.setAttribute('d', 'M' + r1(c.a.c[0]) + ' ' + r1(c.a.c[1]) + 'L' + r1(c.b.c[0]) + ' ' + r1(c.b.c[1]));
    });
    /* nearer pieces in front; farther pieces fainter and a little out of focus */
    var Z = E.map(function (o) { return o.z(); }); if (frame === 1 || dF === dN) { dN = Math.min.apply(0, Z); dF = Math.max.apply(0, Z); }
    E.map(function (o, i) { return i; }).sort(function (a, b) { return Z[b] - Z[a]; }).forEach(function (i) { var o = E[i], u = clamp((Z[i] - dN) / (dF - dN || 1), 0, 1); gAll.appendChild(o.g); o.g.style.setProperty('--fog', r1((1 - .5 * u) * 100) / 100); if ((u > .74) !== !!o.far) { o.far = u > .74; if (o.far) o.g.setAttribute('filter', 'url(#dof)'); else o.g.removeAttribute('filter'); } });
    N.forEach(function (n) { if (n.t && n.c) n.t.style.setProperty('--fog', n.b.g.style.getPropertyValue('--fog')); });
    var top = N.filter(function (n) { return n.pop > .02 && n.t; }); top.forEach(function (n) { gTxt.appendChild(n.t); });
    N.filter(function (n) { return n.c; }).sort(function (a, b) { return (a.pop - b.pop) || (b.c[2] - a.c[2] + (b.rr - a.rr) * 0); }).forEach(function (n) { gTop.appendChild(n.hit); }); /* the nearest round, and the one brought forward, are the easiest to reach */
    if (moving || grow) dirty();
  }
  function dirty() { if (!rafd) rafd = requestAnimationFrame(paint); }
  /* each name goes below, above, right or left of its round: wherever it covers the fewest other names and rounds */
  function names() {
    var D_ = N.filter(function (n) { return n.c; }).map(function (n) { return { n: n, b: [n.c[0] - n.rr, n.c[1] - n.rr, n.c[0] + n.rr, n.c[1] + n.rr] }; }), P = [];
    var L = N.filter(function (n) { return n.c && n.t; }).sort(function (a, b) { return (b.pop - a.pop) || ((b.kind === 'sub') - (a.kind === 'sub')) || ((b.lead ? 1 : 0) - (a.lead ? 1 : 0)) || (a.c[2] - b.c[2]); });
    L.forEach(function (n) {
      var c = n.c, rr = n.rr, fs = FS[n.kind] * (n.lead ? 1.3 : 1) * clamp(c[3], .95, 1.15) * (1 + .25 * n.pop), w = Math.max.apply(0, n.words.map(function (x) { return x.length; })) * fs * .47 + 4, hh = n.words.length * fs * 1.06, best = null;
      [['b', 0], ['t', 5], ['r', 9], ['l', 9]].forEach(function (o) {
        var bx = o[0] === 'b' ? [c[0] - w / 2, c[1] + rr + 2] : o[0] === 't' ? [c[0] - w / 2, c[1] - rr - 3 - hh] : o[0] === 'r' ? [c[0] + rr + 5, c[1] - hh / 2] : [c[0] - rr - 5 - w, c[1] - hh / 2], B = [bx[0], bx[1], bx[0] + w, bx[1] + hh], sc = o[1] * fs - (n.lp === o[0] ? 12 * fs : 0);
        P.forEach(function (q) { var v = overlap(B, q); if (v) sc += v[0] * v[1] * 3; }); D_.forEach(function (q) { if (q.n === n) return; var v = overlap(B, q.b); if (v) sc += v[0] * v[1] * (q.n.pop > .1 ? 4 : 1); });
        if (!best || sc < best.s) best = { s: sc, o: o[0], B: B };
      });
      n.lp = best.o; P.push(best.B); n.lh.setAttribute('x', r1(best.B[0])); n.lh.setAttribute('y', r1(best.B[1])); n.lh.setAttribute('width', r1(best.B[2] - best.B[0])); n.lh.setAttribute('height', r1(best.B[3] - best.B[1])); var x = best.o === 'r' ? best.B[0] : best.o === 'l' ? best.B[2] : c[0];
      n.t.setAttribute('font-size', r1(fs)); n.t.setAttribute('text-anchor', best.o === 'r' ? 'start' : best.o === 'l' ? 'end' : 'middle'); n.t.setAttribute('x', r1(x)); n.t.setAttribute('y', r1(best.B[1] + fs * .86)); [].forEach.call(n.t.childNodes, function (t) { t.setAttribute('x', r1(x)); });
    });
  }

  /* ---- fit the drawing to its box, once */
  (function () { var Q = []; N.forEach(function (n) { var c = proj(n.p), r = n.r * c[3]; Q.push([c[0] - r, c[1] - r], [c[0] + r, c[1] + r]); if (n.words.length) { var b = lbox(n); Q.push([b[0], b[1]], [b[2], b[3]]); } });
    var x0 = Math.min.apply(0, Q.map(function (q) { return q[0]; })) - 30, x1 = Math.max.apply(0, Q.map(function (q) { return q[0]; })) + 30, pad = Math.max(0, 1000 - (x1 - x0)) / 2; x0 -= pad; x1 += pad; var y0 = Math.min.apply(0, Q.map(function (q) { return q[1]; })) - 60, y1 = Math.max.apply(0, Q.map(function (q) { return q[1]; })) + 20;
    svg.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].map(Math.round).join(' ')); box.dataset.vb = svg.getAttribute('viewBox'); gYear.setAttribute('x', Math.round(x0 + 10)); gYear.setAttribute('y', Math.round(y0 + 52)); })();

  /* ---- turning it: drag (on a touch screen, sideways), or the arrow keys */
  var drag = null, moved = false;
  svg.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, r: V.roll, w: V.yaw, t: e.pointerType }; moved = false; });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!moved && Math.hypot(dx, dy) < 6) return; if (!moved) { moved = true; front(null); svg.classList.add('turning'); try { svg.setPointerCapture(e.pointerId); } catch (x) {} }
    if (drag.t === 'touch') V.yaw = clamp(drag.w + dx * .006, -80 * RAD, 80 * RAD); else { V.roll = drag.r + dy * .01; V.yaw = clamp(drag.w + dx * .006, -80 * RAD, 80 * RAD); } dirty();
  });
  window.addEventListener('pointerup', function () { if (drag) { drag = null; svg.classList.remove('turning'); setTimeout(function () { moved = false; }, 0); } });
  stage.addEventListener('keydown', function (e) { var k = { ArrowUp: [-.26, 0], ArrowDown: [.26, 0], ArrowLeft: [0, -.12], ArrowRight: [0, .12] }[e.key]; if (!k || e.target !== stage) return; e.preventDefault(); V.roll += k[0]; V.yaw = clamp(V.yaw + k[1], -80 * RAD, 80 * RAD); dirty(); });
  stage.setAttribute('tabindex', 0); stage.setAttribute('aria-label', 'The drawing of my research interests. Use the arrow keys to turn it.');

  /* ---- time: it grows from 2014 to now once, when it comes into view. The slider stops it at any year. */
  var bar = h('div', 'years'), lab = h('label', '', 'Years shown'), rng = h('input'), o = h('output'), again = h('button', '', 'Watch it grow again'), grow = 0, g0 = 0;
  rng.type = 'range'; rng.min = 2014; rng.max = NOW; rng.step = .05; rng.value = NOW; rng.id = 'net-years'; lab.htmlFor = 'net-years'; again.type = 'button'; bar.append(lab, rng, o, again); stage.after(bar);
  function setT(t) { T = clamp(t, 2013.7, NOW + .5); rng.value = Math.min(T, NOW); o.textContent = T >= NOW ? '2014 to now' : '2014 to ' + Math.max(2014, Math.floor(T)); gYear.textContent = grow ? (T >= NOW ? 'now' : String(Math.max(2014, Math.floor(T)))) : ''; dirty(); }
  function tick(now) { if (!grow) return; var u = (now - g0) / 7000; setT(2013.7 + u * (NOW + .5 - 2013.7)); if (u >= 1) { grow = 0; setT(NOW + .5); return; } requestAnimationFrame(tick); }
  function play() { V.roll = V0.roll; V.yaw = V0.yaw; if (still) return setT(NOW + .5); grow = 1; g0 = performance.now(); requestAnimationFrame(tick); }
  rng.addEventListener('input', function () { grow = 0; setT(+rng.value >= NOW ? NOW + .5 : +rng.value); }); again.addEventListener('click', play);
  if ('IntersectionObserver' in window && !still) { setT(2013.7); var io = new IntersectionObserver(function (En) { if (En[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 }); io.observe(stage); } else setT(NOW + .5);

  /* ---- reading it */
  function mark(on, lines) {
    svg.classList.toggle('picked', !!on);
    N.forEach(function (n) { var y = !!on && on.indexOf(n) > -1; n.b.g.classList.toggle('on', y); if (n.t) n.t.classList.toggle('on', y); });
    C.forEach(function (c) { c.o.g.classList.toggle('on', !!lines && lines.indexOf(c) > -1); });
    S.forEach(function (s) { s.hit.setAttribute('aria-pressed', picked.indexOf(s.id) > -1); });
  }
  function link(p, t) { var a = h('a', '', t); a.href = (p.url[0] === '/' ? box.dataset.base : '') + p.url; return a; }
  function pair(b, s, c) { var li = h('li', c || ''); li.append(h('b', '', b), h('span', '', s)); return li; }
  function lower(t) { return t.replace(/^([A-Z])(?=[a-z])/, function (c) { return c.toLowerCase(); }); }
  function show(p, hold) {
    if (picked.length && !hold) return; if (key === p.id && !hold) return; key = p.id;
    var Lc = p.C, ends = Lc.map(function (c) { return c.a === p ? c.b : c.a; }); mark([p].concat(ends), Lc);
    out.textContent = ''; out.append(h('b', 'ti', p.name), h('span', 'wh', p.when), h('p', '', p.say)); if (p.url) out.append(link(p, 'Read about it'));
    var u = h('ul'); S.forEach(function (s) { if (p.ties[s.id]) u.append(pair(s.name, p.ties[s.id], s.lead ? 'bold' : '')); }); out.append(u);
    var Lk = Lc.filter(function (c) { return c.kind === 'link'; }); if (Lk.length) { var v = h('ul', 'lk'); Lk.forEach(function (c) { var q = c.a === p ? c.b : c.a; v.append(pair((c.a === p ? 'Led to ' : 'Grew from ') + q.name, c.why)); }); out.append(v); }
  }
  function why(c, hold) {
    if (picked.length && !hold) return; var id = c.a.id + '+' + c.b.id; if (key === id && !hold) return; key = id; mark([c.a, c.b], [c]); out.textContent = '';
    if (c.kind === 'core') out.append(h('b', 'ti', 'People and ' + lower(c.b.name)), h('p', '', c.why));
    else if (c.kind === 'side') out.append(h('b', 'ti', c.a.name + ' and ' + lower(c.b.name)), h('p', '', c.why));
    else if (c.kind === 'tie') { out.append(h('b', 'ti', c.b.name), h('span', 'wh', 'and ' + lower(c.a.name)), h('p', '', c.why)); if (c.b.url) out.append(link(c.b, 'Read about it')); }
    else { out.append(h('b', 'ti', c.a.name + ', then ' + c.b.name), h('p', '', c.why)); [c.a, c.b].forEach(function (p) { if (p.url) { var a = link(p, p.name); a.className = 'each'; out.append(a); } }); }
  }
  function people(hold) {
    if (picked.length && !hold) return; if (key === 'people' && !hold) return; key = 'people'; mark([core].concat(S), core.C); out.textContent = '';
    out.append(h('b', 'ti', 'People'), h('p', '', 'The households, renters, residents and neighbors the work is for. Every subject is joined to them. Point at a line to read how.'));
  }
  function subj(s) {
    if (picked.length) return; if (key === s.id) return; key = s.id; var P = D.projects.filter(function (p) { return p.ties[s.id]; });
    mark([s].concat(P), s.C.filter(function (c) { return c.kind === 'tie'; })); out.textContent = ''; out.append(h('b', 'ti', s.name), h('p', '', s.say));
    var u = h('ul', 'list'); P.forEach(function (p) { var li = h('li'); li.append(p.url ? link(p, p.name) : h('span', '', p.name)); u.append(li); }); out.append(u, h('p', 'hint', 'Click it to keep it, then choose a second subject to see what joins the two.'));
  }
  function pick(s) { var i = picked.indexOf(s.id); if (i > -1) picked.splice(i, 1); else { picked.push(s.id); if (picked.length > 2) picked.shift(); } subjects(); }
  function rest() { key = null; mark(null); out.innerHTML = box.querySelector('.start').innerHTML; }
  function subjects() {
    if (!picked.length) return rest(); key = null; var P = D.projects.filter(function (p) { return picked.every(function (k) { return p.ties[k]; }); }), o = S.filter(function (s) { return picked.indexOf(s.id) > -1; });
    mark(o.concat(P), C.filter(function (c) { return c.kind === 'tie' && P.indexOf(c.b) > -1 && o.indexOf(c.a) > -1; })); out.textContent = '';
    if (o.length === 1) out.append(h('b', 'ti', o[0].name), h('p', '', o[0].say)); else out.append(h('b', 'ti', o[0].name + ' and ' + lower(o[1].name)), h('p', '', D.pairs[o[0].id + '-' + o[1].id] || D.pairs[o[1].id + '-' + o[0].id] || (P.length ? '' : 'Nothing joins these two yet.')));
    var u = h('ul', 'list'); P.forEach(function (p) { var li = h('li'); li.append(p.url ? link(p, p.name) : h('span', '', p.name)); u.append(li); }); out.append(u); if (o.length === 1) out.append(h('p', 'hint', 'Choose a second subject to see what joins the two.'));
    var c = h('button', '', 'Show all of it'); c.type = 'button'; c.addEventListener('click', function () { picked = []; rest(); }); out.append(c);
  }
  rest(); dirty();
})();
