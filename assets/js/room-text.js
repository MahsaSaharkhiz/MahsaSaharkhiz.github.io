/* The words of a Word draft, open for changes in the advisors' room.
   The draft itself is never touched. Every change is a small note: in this paragraph, at this place, these words go and these come.
   The page shows it as crossed out and underlined words, and a download carries it as a real tracked change in Word.

   Two views of the same paragraph are kept side by side: the runs in the Word file (XML) and what the viewer drew on the page.
   A paragraph's text is its letters, plus one stand-in (U+FFFC) for each thing that is not a letter: a tab, a note number, a picture, an equation.
   Those things are protected: they can be stepped over but not deleted here. */
(function () {
  'use strict';
  var HOLD = '\uFFFC', DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  var kids = function (e) { return Array.prototype.slice.call(e.children); };
  var child = function (e, n) { return e ? kids(e).filter(function (c) { return c.localName === n; })[0] || null : null; };
  var val = function (e, n) { if (!e) return null; n = n || 'val'; return e.getAttributeNS(e.namespaceURI, n) || e.getAttribute('w:' + n) || e.getAttribute(n); };
  var end = function (t) { return t.start + t.text.length; };

  /* ---- reading the Word file: the same walk the viewer makes, so that run 12 here is run 12 there */
  function walk(root, tree, part) {
    var out = [], depth = 0, add = function (k, c) { k.className = (k.className ? k.className + ' ' : '') + c; };
    function body(el, t) { kids(el).forEach(function (c) {
      if (c.localName === 'p') para(c, t && t.a[t.i++]); else if (c.localName === 'tbl') table(c, t && t.a[t.i++]);
      else if (c.localName === 'altChunk') { if (t) t.i++; } else if (c.localName === 'sdt') { var s = child(c, 'sdtContent'); if (s) body(s, t); }
    }); }
    function table(el, t) { var r = 0; kids(el).forEach(function (tr) { if (tr.localName !== 'tr') return; var row = t && t.children[r++], k = 0; kids(tr).forEach(function (tc) { if (tc.localName !== 'tc') return; var cell = row && row.children[k++], i = 0; kids(tc).forEach(function (c) { if (c.localName === 'p') para(c, cell && cell.children[i++]); else if (c.localName === 'tbl') table(c, cell && cell.children[i++]); }); }); }); }
    function para(el, t) {
      var P = { part: part, id: part + out.length, el: el, items: [], text: '', add: {}, dead: null, marks: [], edits: [], dom: [] }; out.push(P);
      if (t) t.className = (t.className ? t.className + ' ' : '') + 'roomp-' + P.id;
      line(el, t && { a: t.children, i: 0 }, P, false);
    }
    function put(P, o) { o.start = P.text.length; o.n = P.items.length; P.items.push(o); P.text += o.text; return o; }
    function line(el, t, P, link) { kids(el).forEach(function (c) {
      var n = c.localName, k, s;
      if (n === 'r') run(c, t && t.a[t.i++], P, link);
      else if (n === 'hyperlink') { k = t && t.a[t.i++]; var i = 0; kids(c).forEach(function (r) { if (r.localName === 'r') run(r, k && k.children[i++], P, c); }); }
      else if (n === 'smartTag') { k = t && t.a[t.i++]; line(c, k && { a: k.children, i: 0 }, P, link); }
      else if (n === 'ins' || n === 'moveTo') { k = t && t.a[t.i++]; line(c, k && { a: k.children, i: 0 }, P, link); if (k) k.children.forEach(function (r) { add(r, 'was-in'); }); } /* a tracked change of mine in the file itself: new words */
      else if (n === 'del' || n === 'moveFrom') { k = t && t.a[t.i++]; if (k) { s = Array.prototype.map.call(c.getElementsByTagNameNS('*', 'delText'), function (x) { return x.textContent; }).join(''); k.type = 'run'; k.cssStyle = (k.children[0] || {}).cssStyle || {}; k.children = []; add(k, 'was-out'); if (s) k.id = 'room-gone-' + (GONE.push(s) - 1); } } /* and words that are gone. They are only drawn (CSS puts them on the page), so comments and changes never count them */
      else if (n === 'sdt') { s = child(c, 'sdtContent'); if (s) line(s, t, P, link); }
      else if (n === 'oMath' || n === 'oMathPara') { if (t) t.i++; put(P, { el: c, text: HOLD, math: true, soft: true }); }
      else if (/^(bookmarkStart|bookmarkEnd|commentRangeStart|commentRangeEnd)$/.test(n)) { if (t) t.i++; }
    }); }
    function run(el, t, P, link) {
      var text = '', field = null, pr = child(el, 'rPr');
      kids(el).forEach(function (c) { var n = c.localName; if (n === 'fldChar') field = val(c, 'fldCharType'); else if (n === 'instrText') field = field || 'instr'; else text += letters(c); });
      if (field) { if (field === 'begin') depth++; put(P, { el: el, text: '', field: field, depth: depth }); if (field === 'end') depth = Math.max(0, depth - 1); return; }
      var va = val(child(pr, 'vertAlign')), o = put(P, { el: el, text: text, link: link || null, depth: depth });
      o.soft = !!link || depth > 0 || va === 'superscript' || va === 'subscript' || /(foot|end)note/i.test(val(child(pr, 'rStyle')) || '') || !text.split(HOLD).join('');
      if (t && child(el, 'footnoteReference') || t && child(el, 'endnoteReference')) t.verticalAlign = null; /* the viewer raises note numbers by itself; raised twice, it would count and print each note twice */
      if (t) { o.raised = !!t.verticalAlign; t.className = (t.className ? t.className + ' ' : '') + 'roomr-' + P.id + '-' + o.n; }
    }
    body(root, tree && { a: tree, i: 0 }); return out;
  }
  function letters(c) {
    switch (c.localName) {
      case 't': return c.textContent;
      case 'br': var y = val(c, 'type'); return !y || y === 'textWrapping' ? HOLD : '';
      case 'tab': case 'sym': case 'footnoteReference': case 'endnoteReference': case 'noBreakHyphen': case 'pict': return HOLD;
      case 'drawing': return child(c, 'inline') || child(c, 'anchor') ? HOLD : '';
      case 'AlternateContent': return c.getElementsByTagNameNS('*', 'drawing').length + c.getElementsByTagNameNS('*', 'pict').length ? HOLD : '';
    } return '';
  }
  /* every paragraph of a file: the body (d), the footnotes (f) and the endnotes (e) */
  function pages(xml, trees) {
    var L = []; if (xml.d) L = L.concat(walk(child(xml.d.documentElement, 'body'), trees && trees.d, 'd'));
    ['f', 'e'].forEach(function (k) { if (!xml[k]) return; var j = 0, all = [];
      kids(xml[k].documentElement).forEach(function (n) { if (!/^(foot|end)note$/.test(n.localName)) return; var t = trees && trees[k] && trees[k][j++]; walk(n, t && t.children, k + (val(n, 'id') || j) + '.').forEach(function (p) { all.push(p); }); }); L = L.concat(all); });
    return L;
  }

  /* ---- finding the place of a saved change again, also after the draft itself has changed */
  function same(a, b) { var n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++; return n; }
  function ahead(a, b) { var n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n; }
  function free(P, a, b) { if (P.locked) return false; for (var i = a; i < b; i++) if (P.text[i] === HOLD || P.dead && P.dead[i]) return false; return a < b || !P.add[a]; }
  function seek(L, e) {
    var here = null, B = e.before || '', A = e.after || '', d = e.del || '', i, P;
    for (i = 0; i < L.length; i++) if (L[i].id === e.para) here = i;
    if (here != null) { P = L[here]; if (P.text.substr(e.at, d.length) === d && P.text.slice(Math.max(0, e.at - B.length), e.at) === B && P.text.substr(e.at + d.length, A.length) === A && e.at + d.length <= P.text.length) return free(P, e.at, e.at + d.length) ? { P: P, at: e.at } : null; }
    var b1 = B.slice(-24), a1 = A.slice(0, 24);
    if ((b1 + a1).length > 11) for (i = 0; i < L.length; i++) if (L[i].text.indexOf(b1 + (e.ins || '').split('\n')[0] + ((e.ins || '').indexOf('\n') < 0 ? a1 : '')) > -1) return { in: true }; /* I have taken it into the draft */
    var best = null, need = Math.min(14, B.length + A.length), long = d.length > 24;
    L.forEach(function (Q, n) {
      var at = -1, pin = d || b1 || a1; if (!pin) return;
      while ((at = Q.text.indexOf(pin, at + 1)) > -1) { var s = d || !b1 ? at : at + b1.length, k1 = same(Q.text.slice(0, s), B), k2 = ahead(Q.text.slice(s + d.length), A), k = k1 + k2; if ((d || k1 >= Math.min(4, B.length) && k2 >= Math.min(4, A.length)) && (k >= need || long && k >= 4) && free(Q, s, s + d.length)) { var w = k - Math.min(3, Math.abs(n - (here == null ? n : here)) / 50); if (!best || w > best.w) best = { P: Q, at: s, w: w }; } }
    }); return best;
  }
  function lay(L, edits) { /* puts saved changes on the paragraphs; says which ones found no place */
    var r = { lost: [], in: [] };
    L.forEach(function (P) { P.add = {}; P.dead = null; P.edits = []; });
    edits.forEach(function (e) { var s = seek(L, e); if (!s) return r.lost.push(e); if (s.in) return r.in.push(e); var P = s.P, d = (e.del || '').length; if (d) { P.dead = P.dead || new Uint8Array(P.text.length); for (var i = 0; i < d; i++) P.dead[s.at + i] = 1; } if (e.ins) P.add[s.at + d] = (P.add[s.at + d] || '') + e.ins; P.edits.push({ id: e.id, at: s.at, del: e.del || '', ins: e.ins || '' }); });
    L.forEach(function (P) { P.edits.sort(function (x, y) { return x.at - y.at; }); }); return r;
  }
  /* where new words sit: at the end of the run before them, unless that is a note number, a link or a citation field */
  function seat(P, k) {
    var L = null, R = null; P.items.forEach(function (t) { if (t.field || !t.text) return; if (t.start < k && end(t) >= k) L = t; if (!R && t.start <= k && end(t) > k) R = t; });
    if (L && (L === R || !L.soft)) return { t: L }; if (R && !R.soft) return { t: R, head: true }; if (L) return { t: L, out: true }; return R ? { t: R, head: true, first: true } : { t: null };
  }

  /* ---- writing the changes into a Word file as tracked changes */
  function docx(data, edits) {
    return window.JSZip.loadAsync(data).then(function (zip) {
      var names = { d: 'word/document.xml', f: 'word/footnotes.xml', e: 'word/endnotes.xml' }, xml = {}, D = new DOMParser();
      var main = zip.file('_rels/.rels') ? zip.file('_rels/.rels').async('string').then(function (s) { var r = D.parseFromString(s, 'text/xml'), m = Array.prototype.filter.call(r.getElementsByTagNameNS('*', 'Relationship'), function (x) { return /\/officeDocument$/.test(x.getAttribute('Type')); })[0]; if (m) names.d = m.getAttribute('Target').replace(/^\//, ''); }) : Promise.resolve();
      return main.then(function () { return Promise.all(Object.keys(names).map(function (k) { var f = zip.file(names[k]); return f && f.async('string').then(function (s) { xml[k] = D.parseFromString(s, 'text/xml'); xml[k].room = s.match(/^\uFEFF?<\?xml[^>]*\?>/); }); })); }).then(function () {
        var L = pages(xml), r = lay(L, edits), info = {}, used = {}, no = { n: 0 }; edits.forEach(function (e) { info[e.id] = e; });
        Object.keys(xml).forEach(function (k) { ['ins', 'del', 'moveFrom', 'moveTo', 'rPrChange', 'pPrChange', 'bookmarkStart', 'commentRangeStart'].forEach(function (n) { Array.prototype.forEach.call(xml[k].getElementsByTagNameNS('*', n), function (e) { no.n = Math.max(no.n, +val(e, 'id') || 0); }); }); });
        L.forEach(function (P) { if (P.edits.length) { used[P.part[0]] = 1; track(P, info, no); } });
        Object.keys(used).forEach(function (k) { var s = new XMLSerializer().serializeToString(xml[k]); if (!/^<\?xml/.test(s)) s = (xml[k].room ? xml[k].room[0].replace(/^\uFEFF/, '') : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>') + '\n' + s; zip.file(names[k], s, { createFolders: false }); });
        Object.keys(zip.files).forEach(function (k) { if (zip.files[k].dir) delete zip.files[k]; }); /* Word has refused files that carry folder entries */
        return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: DOCX }).then(function (u) { return { data: u, type: DOCX, lost: r.lost, in: r.in, count: edits.length - r.lost.length - r.in.length }; });
      });
    });
  }
  function track(P, info, no) {
    var doc = P.el.ownerDocument, ns = P.el.namespaceURI, pre = P.el.prefix ? P.el.prefix + ':' : '';
    var mk = function (n) { return doc.createElementNS(ns, pre + n); }, at = function (e, n, v) { e.setAttributeNS(ns, (P.el.prefix || 'w') + ':' + n, v); };
    var note = function (n, e) { var x = mk(n); at(x, 'id', String(++no.n)); at(x, 'author', e.name || 'Reviewer'); at(x, 'date', String(e.time || new Date().toISOString()).replace(/\.\d+Z$/, 'Z')); return x; };
    var words = function (n, s) { var t = mk(n); t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); t.textContent = s; return t; };
    function cut(k) { /* makes a seam between two runs at letter k */
      P.items.some(function (t, n) { if (t.field || t.math || !(t.start < k && end(t) > k)) return false;
        var b = t.el.cloneNode(false), left = k - t.start, pr = child(t.el, 'rPr'); if (pr) b.appendChild(pr.cloneNode(true)); var past = false;
        kids(t.el).forEach(function (c) { if (c.localName === 'rPr') return; var s = letters(c); if (past) return b.appendChild(c); if (s.length <= left && left > 0) { left -= s.length; if (!left) past = true; return; } if (c.localName === 't') { var all = c.textContent; c.parentNode.replaceChild(words('t', all.slice(0, left)), c); b.appendChild(words('t', all.slice(left))); } past = true; left = 0; });
        t.el.parentNode.insertBefore(b, t.el.nextSibling); var u = {}; for (var q in t) u[q] = t[q]; u.el = b; u.text = t.text.slice(k - t.start); u.start = k; t.text = t.text.slice(0, k - t.start); P.items.splice(n + 1, 0, u); return true; });
    }
    var box = function (t) { return t.box || t.el; };
    function strike(t, e) { if (t.box) return; var d = note('del', e); t.el.parentNode.insertBefore(d, t.el); d.appendChild(t.el); t.box = d; kids(t.el).forEach(function (c) { if (c.localName === 't') t.el.replaceChild(words('delText', c.textContent), c); if (c.localName === 'instrText') t.el.replaceChild(words('delInstrText', c.textContent), c); }); }
    function look(t) { /* the look of the new words: that of their neighbor, without its link, raised or citation style */
      var p = t && !t.math && child(t.el, 'rPr'); if (!t || t.math) p = child(child(P.el, 'pPr'), 'rPr'); if (!p) return null; p = p.cloneNode(true);
      kids(p).forEach(function (c) { var n = c.localName; if (/^(ins|del|moveFrom|moveTo|rPrChange)$/.test(n) || t && t.soft && (n === 'vertAlign' || n === 'rStyle')) p.removeChild(c); }); return p.children.length ? p : null;
    }
    P.edits.sort(function (x, y) { return x.at - y.at; }); P.edits.forEach(function (h) {
      var e = info[h.id] || {}, a = h.at, b = a + h.del.length, mid = P.items.some(function (t) { return !t.field && !t.math && t.start < b && end(t) > b; }); cut(a); cut(b);
      if (h.del) P.items.forEach(function (t) { if (!t.field && !t.math && t.text && t.start >= a && end(t) <= b) strike(t, e); });
      if (!h.ins) return;
      var s = mid ? { t: P.items.filter(function (t) { return !t.field && t.text && end(t) === b; })[0] } : seat(P, b), t = s.t, ref, /* in the middle of a run the new words stay in that run, also inside a citation */ after = true, style = t;
      if (!t) { ref = null; } else if (s.first) { ref = P.items[0]; after = false; ref = top(box(ref)); } else if (s.head) { ref = box(t); after = false; } else if (!s.out) { ref = box(t); }
      else { var n = P.items.indexOf(t), last = t; if (t.depth) for (var q = n + 1; q < P.items.length; q++) { if (P.items[q].field === 'end') { last = P.items[q]; if (last.depth <= 1) break; } } ref = t.link ? t.link : box(last); style = P.items.slice(0, n).reverse().filter(function (x) { return !x.field && x.text && !x.soft; })[0] || t; }
      if (ref && ref.parentNode.localName === 'ins') { /* inside an older tracked insertion: open it, so the new one stands beside it */
        var o = ref.parentNode, c2 = o.cloneNode(false), n1 = after ? ref.nextSibling : ref; if (n1) { while (n1) { var nx = n1.nextSibling; c2.appendChild(n1); n1 = nx; } o.parentNode.insertBefore(c2, o.nextSibling); } ref = o; after = true; if (!o.children.length) { ref = c2; after = false; o.parentNode.removeChild(o); } }
      var parts = h.ins.split('\n'), par = ref ? ref.parentNode : P.el, next = ref ? (after ? ref.nextSibling : ref) : null, pr = look(style), flat = par !== P.el;
      parts.forEach(function (w, i) {
        var x = null; if (w || flat && i) { x = note('ins', e); var r = mk('r'); if (pr) r.appendChild(pr.cloneNode(true)); if (flat && i) r.appendChild(mk('br')); if (w) r.appendChild(words('t', w)); x.appendChild(r); par.insertBefore(x, next); }
        if (flat || i === parts.length - 1) return;
        var N = P.el.cloneNode(false), pp = child(P.el, 'pPr'), np = pp ? pp.cloneNode(true) : mk('pPr'); kids(np).forEach(function (c) { if (/^(sectPr|pPrChange)$/.test(c.localName)) np.removeChild(c); }); Array.prototype.slice.call(N.attributes).forEach(function (z) { if (/paraId|textId/.test(z.localName)) N.removeAttributeNode(z); });
        sign(np, 'ins', e); N.appendChild(np); kids(P.el).forEach(function (c) { if (c !== pp && (!next || c !== next && (c.compareDocumentPosition(next) & 4))) N.appendChild(c); }); P.el.parentNode.insertBefore(N, P.el);
      });
    });
    /* a citation or other field whose shown words are all gone: its hidden code goes with them */
    P.items.forEach(function (t, n) { if (t.field !== 'begin' || t.depth !== 1) return; for (var q = n + 1, all = [t], shown = [], ok = false; q < P.items.length; q++) { var u = P.items[q]; if (u.field) { all.push(u); if (u.field === 'end' && u.depth === 1) { ok = true; break; } } else if (u.text) shown.push(u); } if (ok && shown.length && shown.every(function (u) { return u.box; })) all.forEach(function (u) { strike(u, info[P.edits[0].id] || {}); }); });
    /* a paragraph whose words are all gone goes as a whole, when another paragraph follows it */
    var gone = P.text.length && P.edits.reduce(function (n, h) { return n + h.del.length; }, 0) === P.text.length && !P.edits.some(function (h) { return h.ins; }), nx = P.el.nextElementSibling;
    if (gone && nx && nx.localName === 'p' && !child(child(P.el, 'pPr'), 'sectPr')) { var pp = child(P.el, 'pPr'); if (!pp) { pp = mk('pPr'); P.el.insertBefore(pp, P.el.firstChild); } sign(pp, 'del', info[P.edits[0].id] || {}); }
    function top(e) { while (e.parentNode !== P.el) e = e.parentNode; return e; }
    function sign(pp, what, e) { var r = child(pp, 'rPr'); if (!r) { r = mk('rPr'); var b = child(pp, 'sectPr') || child(pp, 'pPrChange'); pp.insertBefore(r, b); } kids(r).forEach(function (c) { if (/^(ins|del)$/.test(c.localName)) r.removeChild(c); }); r.insertBefore(note(what, e), r.firstChild); }
  }

  /* ---- drawing a draft with the viewer, and tying each word on the page to its run in the file */
  var GONE = [];
  function plainMoves(data) { /* the viewer does not know moved text; to it a move is words taken out here and put in there */
    return window.JSZip.loadAsync(data).then(function (z) { var f = z.file('word/document.xml'); return f ? f.async('string').then(function (s) { if (!/<w:move(To|From)[ >]/.test(s)) return data; z.file('word/document.xml', s.replace(/(<\/?w:)moveTo(?=[ >])/g, '$1ins').replace(/(<\/?w:)moveFrom(?=[ >])/g, '$1del')); return z.generateAsync({ type: 'uint8array' }); }) : data; });
  }
  function draw(data, wrap, opts) {
    var o = {}; for (var k in opts) o[k] = opts[k]; o.keepOrigin = true; GONE = [];
    return plainMoves(data).then(function (data) { return window.docx.parseAsync(data, o); }).then(function (doc) {
      var L = [], X = function (p) { return p && p._xmlDocument || null; }, dp = doc.documentPart, fp = doc.footnotesPart, ep = doc.endnotesPart;
      try { L = pages({ d: X(dp), f: X(fp), e: X(ep) }, { d: dp.body.children, f: fp && fp.notes, e: ep && ep.notes }); } catch (x) { L = []; }
      return window.docx.renderDocument(doc, o).then(function (nodes) { wrap.textContent = ''; nodes.forEach(function (n) { wrap.append(n); }); wrap.querySelectorAll('.was-out').forEach(function (e) { var i = /^room-gone-(\d+)$/.exec(e.id); if (i) e.setAttribute('data-was', GONE[+i[1]]); e.removeAttribute('id'); e.contentEditable = 'false'; }); return new Book(L, wrap); });
    });
  }
  function Book(L, wrap) {
    var self = this, by = {}; L.forEach(function (P) { by[P.id] = P; }); this.wrap = wrap; this.all = L; this.lost = []; this.in = []; this.past = []; this.next = []; this.on = false; this.change = function () {}; this.say = function () {};
    wrap.querySelectorAll('[class*="roomr-"]').forEach(function (e) { var m = e.className.match(/roomr-([\w.-]+)-(\d+)/), P = by[m[1]], t = P && P.items[+m[2]]; e.classList.remove(m[0]); if (!t) return; var host = t.raised && e.firstElementChild ? e.firstElementChild : e, x = t.start + (t.seen || 0), bits = []; (t.parts = t.parts || []).push({ host: host, bits: bits });
      host.childNodes.forEach(function (n) { if (n.nodeType === 3) { if (!n.data) return; n._m = { P: P, k: x }; bits.push({ o: x, s: n.data }); x += n.data.length; t.got = (t.got || '') + n.data; } else if (n.nodeType === 1) { n._a = { P: P, k: x }; n.contentEditable = 'false'; bits.push({ o: x, n: n }); x++; t.got = (t.got || '') + HOLD; } }); t.seen = x - t.start; });
    wrap.querySelectorAll('[class*="roomp-"]').forEach(function (e) { var m = e.className.match(/roomp-([\w.-]+)/), P = by[m[1]]; e.classList.remove(m[0]); if (!P) return; e._P = P; P.dom.push(e); });
    this.seq = []; wrap.querySelectorAll('p').forEach(function (e) { if (e._P && self.seq.indexOf(e._P) < 0) { e._P.n = self.seq.length; self.seq.push(e._P); } });
    L.forEach(function (P) { P.locked = !P.dom.length || P.items.some(function (t) { if (t.math) return false; return !t.field && (t.got || '') !== t.text; }); P.frame = []; if (!P.locked) P.dom.forEach(function f(e) { P.frame.push([e, Array.prototype.slice.call(e.childNodes)]); kids(e).forEach(function (c) { if (c._a || P.items.some(function (t) { return t.parts && t.parts.some(function (q) { return q.host === c; }); })) return; if (c.childNodes.length && c.namespaceURI === e.namespaceURI) f(c); }); }); else P.dom.forEach(function (e) { e.contentEditable = 'false'; }); 
      P.items.forEach(function (t) { delete t.got; delete t.seen; }); });
    wrap.querySelectorAll('header,footer,math').forEach(function (e) { e.contentEditable = 'false'; });
    this.ok = this.seq.length > 0 && this.seq.some(function (P) { return !P.locked && P.text; });
    ['beforeinput', 'input', 'keydown', 'cut', 'copy', 'paste', 'compositionstart', 'compositionend', 'dragstart', 'drop'].forEach(function (n) { wrap.addEventListener(n, function (e) { if (self.on === 'type') self['_' + n](e); }); });
  }
  var B = Book.prototype;
  B.load = function (edits) { var self = this, had = this.all.filter(function (P) { return P.edits.length; }), r = lay(this.all, edits); this.lost = r.lost; this.in = r.in; this.past = []; this.next = []; had.concat(this.all.filter(function (P) { return P.edits.length && had.indexOf(P) < 0; })).forEach(function (P) { self.show(P); }); };
  B.list = function () { var L = []; this.seq.forEach(function (P) { P.edits.forEach(function (h) { L.push({ id: h.id, para: P.id, at: h.at, del: h.del, ins: h.ins, before: P.text.slice(Math.max(0, h.at - 40), h.at), after: P.text.substr(h.at + h.del.length, 40) }); }); }); return L; };
  B.locked = function () { return this.all.filter(function (P) { return P.locked && P.text.trim(); }).length; };

  /* draws one paragraph again from its letters, its changes and its comment marks */
  B.show = function (P) {
    if (P.locked) return; var sit = [], el = function (n, a, v, c) { var e = document.createElement(n); if (n !== 'mark') e.className = 'ed'; e.setAttribute(a, v); e.append(c); return e; };
    (P.outs || []).forEach(function (e) { e.remove(); }); P.outs = [];
    P.frame.forEach(function (f) { var e = f[0], c = f[1], n = e.childNodes; if (n.length !== c.length || c.some(function (x, i) { return n[i] !== x; })) { e.textContent = ''; c.forEach(function (x) { e.append(x); }); } });
    Object.keys(P.add).forEach(function (k) { k = +k; if (P.add[k]) sit.push({ k: k, s: seat(P, k) }); });
    var made = function (k) { var h = P.edits.filter(function (x) { return x.ins && x.at + x.del.length === k; })[0], t = document.createTextNode(P.add[k]), e = el('ins', 'data-e', h ? h.id : '', t); t._m = { P: P, k: k, ins: true }; if (k === P.text.length && /\n$/.test(P.add[k])) e.append(document.createElement('br')); return e; };
    var struck = function (k) { return !!(P.dead && P.dead[k]); }, name = function (k) { var h = P.edits.filter(function (x) { return x.at <= k && k < x.at + x.del.length; })[0]; return h ? h.id : ''; };
    P.items.forEach(function (t) { if (!t.parts) return; var mine = sit.filter(function (x) { return x.s.t === t && !x.s.out; }), done = {};
      t.parts.forEach(function (q, qi) { var f = document.createDocumentFragment(), put = function (k) { mine.forEach(function (x) { if (x.k === k && !done[k]) { done[k] = 1; f.append(made(k)); } }); };
        if (!qi) put(t.start);
        q.bits.forEach(function (b) { if (b.n) { f.append(b.n); put(b.o + 1); return; } var z = b.o + b.s.length, stops = [z]; mine.forEach(function (x) { if (x.k > b.o && x.k < z) stops.push(x.k); }); P.marks.forEach(function (m) { [m.a, m.b].forEach(function (k) { if (k > b.o && k < z) stops.push(k); }); }); if (P.dead) for (var i = b.o + 1; i < z; i++) if (struck(i) !== struck(i - 1)) stops.push(i);
          stops.sort(function (x, y) { return x - y; }); var a = b.o; stops.forEach(function (s) { if (s <= a) return; var n = document.createTextNode(P.text.slice(a, s)), w = n; n._m = { P: P, k: a }; if (struck(a)) w = el('del', 'data-e', name(a), w); P.marks.forEach(function (m) { if (m.a <= a && m.b >= s) w = el('mark', 'data-c', m.id, w); }); f.append(w); put(s); a = s; }); });
        q.host.textContent = ''; q.host.append(f); }); });
    sit.forEach(function (x) { if (x.s.t && !x.s.out) return; var s = document.createElement('span'); s.append(made(x.k)); P.outs.push(s); var h = x.s.t && x.s.t.parts, last = h && h[h.length - 1].host; if (!last) return P.dom[P.dom.length - 1].append(s); while (last.parentNode && !last.parentNode._P) last = last.parentNode; last.after(s); });
  };

  /* ---- where the cursor is: after k letters of the paragraph, and after i letters of the new words that sit there */
  var gap = function (P, k) { return (P.add[k] || '').length; };
  B.spot = function (n, o) {
    if (n.nodeType === 3 && n._m) { var m = n._m; if (m.ins) return { P: m.P, k: m.k, i: Math.min(o, gap(m.P, m.k)) }; var k = m.k + o; return { P: m.P, k: k, i: o === 0 ? gap(m.P, k) : 0 }; }
    var e = n.nodeType === 1 ? n : n.parentNode, p = e; for (var q = e; q && q !== this.wrap; q = q.parentNode) if (q._a) return { P: q._a.P, k: q._a.k + (o > 0 ? 1 : 0), i: o > 0 ? 0 : gap(q._a.P, q._a.k) };
    while (p && p !== this.wrap && !p._P) p = p.parentNode;
    if (!p || !p._P) { /* between paragraphs: the next one that can be changed, or the one before */ var R = document.createRange(); R.setStart(n, o); for (var j = 0; j < this.seq.length; j++) if (this.seq[j].dom[0].compareDocumentPosition && R.comparePoint(this.seq[j].dom[0], 0) >= 0) return { P: this.seq[j], k: 0, i: 0 }; var Z = this.seq[this.seq.length - 1]; return Z ? { P: Z, k: Z.text.length, i: gap(Z, Z.text.length) } : null; }
    var P = p._P, w = document.createTreeWalker(p, 5), x, last = null, r = document.createRange(); r.setStart(n, o);
    while ((x = w.nextNode())) { if (!(x._m || x._a)) continue; if (r.comparePoint(x._a ? x.parentNode : x, x._a ? Array.prototype.indexOf.call(x.parentNode.childNodes, x) : 0) >= 0) return x._a ? { P: P, k: x._a.k, i: gap(P, x._a.k) } : x._m.ins ? { P: P, k: x._m.k, i: 0 } : { P: P, k: x._m.k, i: gap(P, x._m.k) }; last = x; }
    if (!last) return { P: P, k: 0, i: gap(P, 0) }; if (last._a) return { P: P, k: last._a.k + 1, i: 0 }; return last._m.ins ? { P: P, k: last._m.k, i: last.data.length } : { P: P, k: last._m.k + last.data.length, i: 0 };
  };
  B.caret = function (c) {
    var hit = null, back = null, by = null; c.P.dom.forEach(function (p) { var w = document.createTreeWalker(p, 5), x; while ((x = w.nextNode())) { var m = x._m; if (x._a && x._a.k + 1 === c.k) by = x; if (!m) continue; if (m.ins) { if (m.k === c.k) hit = [x, c.i]; } else if (!hit) { if (m.k < c.k && m.k + x.data.length >= c.k) back = [x, c.k - m.k]; else if (m.k === c.k && !back) back = [x, 0]; } } });
    if (!hit || !gap(c.P, c.k)) hit = back; var s = getSelection(), r = document.createRange(); if (hit) r.setStart(hit[0], Math.min(hit[1], hit[0].data.length)); else if (by) r.setStartAfter(by); else r.setStart(c.P.dom[0], 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); this.at = c;
    var y = r.getBoundingClientRect(); if (y.height && (y.bottom > innerHeight - 30 || y.top < 90)) scrollBy(0, y.top - innerHeight / 2);
  };
  B.where = function (range) { var s = getSelection(); if (!range) { if (!s.rangeCount || !this.wrap.contains(s.getRangeAt(0).commonAncestorContainer)) return null; range = s.getRangeAt(0); } var a = this.spot(range.startContainer, range.startOffset), z = this.spot(range.endContainer, range.endOffset); if (!a || !z) return null; return a.P.n > z.P.n || a.P === z.P && (a.k > z.k || a.k === z.k && a.i > z.i) ? { a: z, z: a } : { a: a, z: z }; };
  var flat = function (r) { return r.a.P === r.z.P && r.a.k === r.z.k && r.a.i === r.z.i; };

  /* ---- the changes themselves */
  function wipe(P, k0, i0, k1, i1) { /* true when something protected was stepped over */
    var s = P.add[k0] || '', held = false; if (k0 === k1) { P.add[k0] = s.slice(0, i0) + s.slice(i1); return false; }
    var t = P.add[k1] || ''; P.add[k0] = s.slice(0, i0); for (var k = k0; k < k1; k++) { if (k > k0) delete P.add[k]; if (P.text[k] === HOLD) held = true; else { P.dead = P.dead || new Uint8Array(P.text.length); P.dead[k] = 1; } } P.add[k1] = t.slice(i1); return held;
  }
  function tidy(P, c) { /* one change for one place: first the crossed out words, then the new ones */
    var n = P.text.length, H = [], here = c && c.P === P;
    if (P.dead) for (var a = 0; a < n; a++) { if (!P.dead[a]) continue; var b = a, s = ''; while (b < n && P.dead[b]) b++; for (var k = a; k <= b; k++) { var w = P.add[k] || ''; if (here && c.k === k && (w || k === b)) { c.i += s.length; c.k = b; here = false; } s += w; delete P.add[k]; } var d = P.text.slice(a, b); if (s === d) { for (k = a; k < b; k++) P.dead[k] = 0; if (c && c.P === P && c.k === b) { c.k = a + Math.min(c.i, d.length); c.i = 0; } } else { if (s) P.add[b] = s; H.push({ at: a, del: d, ins: s }); } a = b; }
    Object.keys(P.add).forEach(function (k) { if (!P.add[k]) return delete P.add[k]; k = +k; if (!H.some(function (h) { return h.del && h.at + h.del.length === k; })) H.push({ at: k, del: '', ins: P.add[k] }); });
    H.sort(function (x, y) { return x.at - y.at; }); var old = P.edits.slice(); /* a change keeps its name while it grows */
    H.forEach(function (h) { for (var j = 0; j < old.length; j++) { var o = old[j]; if (h.at <= o.at + o.del.length && o.at <= h.at + h.del.length) { h.id = o.id; old.splice(j, 1); return; } } h.id = crypto.randomUUID ? crypto.randomUUID() : 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); }); P.edits = H;
  }
  var copyOf = function (P) { return { P: P, dead: P.dead ? P.dead.slice() : null, add: Object.assign({}, P.add), edits: P.edits.slice() }; };
  B._do = function (Ps, kind, act) {
    var self = this, bad = Ps.filter(function (P) { return P.locked; }).length; Ps = Ps.filter(function (P) { return !P.locked; }); if (!Ps.length) { this.say('locked'); return; }
    var was = Ps.map(copyOf), from = this.at, c = act(Ps), top = this.past[this.past.length - 1], now = Date.now(); Ps.forEach(function (P) { tidy(P, c); self.show(P); });
    if (kind === 'type' && top && top.kind === 'type' && top.was.length === 1 && top.was[0].P === Ps[0] && now - top.time < 1500) top.time = now; else this.past.push({ was: was, kind: kind, time: now, at: from }); if (this.past.length > 300) this.past.shift(); this.next = [];
    if (c) this.caret(c); if (bad) this.say('locked'); this.change(Ps);
  };
  B.replace = function (r, s, kind) {
    var self = this; s = s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\uFFFC]/g, ''); if (flat(r) && !s) return;
    this._do(this.seq.slice(r.a.P.n, r.z.P.n + 1), kind || 'cut', function (Ps) {
      var held = false; Ps.forEach(function (P) { if (P === r.a.P && P === r.z.P) held = wipe(P, r.a.k, r.a.i, r.z.k, r.z.i) || held; else if (P === r.a.P) held = wipe(P, r.a.k, r.a.i, P.text.length, gap(P, P.text.length)) || held; else if (P === r.z.P) held = wipe(P, 0, 0, r.z.k, r.z.i) || held; else held = wipe(P, 0, 0, P.text.length, gap(P, P.text.length)) || held; });
      if (held) self.say('held'); var one = r.a.P === r.z.P && r.a.k === r.z.k, c = one ? { P: r.a.P, k: r.a.k, i: r.a.i } : r.a.P === r.z.P ? { P: r.a.P, k: r.z.k, i: 0 } : { P: r.a.P, k: r.a.P.text.length, i: gap(r.a.P, r.a.P.text.length) };
      if (c.P.locked) c = { P: Ps[0], k: 0, i: 0 }; if (s) { var t = c.P.add[c.k] || ''; c.P.add[c.k] = t.slice(0, c.i) + s + t.slice(c.i); c.i += s.length; } return c;
    });
  };
  B.back = function (c) { /* Backspace */
    var P = c.P, s = P.add[c.k] || '', self = this; if (c.i > 0) { var n = /[\uDC00-\uDFFF]/.test(s[c.i - 1]) && c.i > 1 ? 2 : 1; return this._do([P], 'type', function () { P.add[c.k] = s.slice(0, c.i - n) + s.slice(c.i); return { P: P, k: c.k, i: c.i - n }; }); }
    var j = c.k - 1; while (j >= 0 && P.dead && P.dead[j]) j--; if (j < 0) return; if (P.add[j + 1] && j + 1 < c.k) return this.back({ P: P, k: j + 1, i: gap(P, j + 1) });
    if (P.text[j] === HOLD) { this.say('held'); return this.caret({ P: P, k: j, i: gap(P, j) }); }
    this._do([P], 'type', function () { P.dead = P.dead || new Uint8Array(P.text.length); P.dead[j] = 1; if (/[\uDC00-\uDFFF]/.test(P.text[j]) && j) P.dead[--j] = 1; return { P: P, k: j, i: gap(P, j) }; });
  };
  B.fore = function (c) { /* Delete */
    var P = c.P, s = P.add[c.k] || '', j = c.k; if (c.i < s.length) return this._do([P], 'type', function () { P.add[c.k] = s.slice(0, c.i) + s.slice(c.i + 1); return { P: P, k: c.k, i: c.i }; });
    while (j < P.text.length && P.dead && P.dead[j]) { j++; if (P.add[j]) return this.fore({ P: P, k: j, i: 0 }); } if (j >= P.text.length) return;
    if (P.text[j] === HOLD) { this.say('held'); return this.caret({ P: P, k: j + 1, i: 0 }); }
    this._do([P], 'type', function () { P.dead = P.dead || new Uint8Array(P.text.length); P.dead[j] = 1; if (/[\uD800-\uDBFF]/.test(P.text[j]) && j + 1 < P.text.length) P.dead[++j] = 1; return { P: P, k: j + 1, i: 0 }; });
  };
  B.undo = function (redo) { var a = redo ? this.next : this.past, b = redo ? this.past : this.next, u = a.pop(), self = this; if (!u) return false; b.push({ was: u.was.map(function (w) { return copyOf(w.P); }), kind: 'undo', time: 0, at: this.at }); u.was.forEach(function (w) { w.P.dead = w.dead; w.P.add = w.add; w.P.edits = w.edits; self.show(w.P); }); var c = u.at && !u.at.P.locked ? { P: u.at.P, k: Math.min(u.at.k, u.at.P.text.length), i: Math.min(u.at.i, gap(u.at.P, u.at.k)) } : { P: u.was[0].P, k: 0, i: 0 }; if (this.on === 'type') this.caret(c); this.change(u.was.map(function (w) { return w.P; })); return true; };
  B.drop = function (id) { /* takes one change back: the crossed out words return, the new ones go */
    var P = this.seq.filter(function (P) { return P.edits.some(function (h) { return h.id === id; }); })[0]; if (!P) return; var on = this.on, h = P.edits.filter(function (h) { return h.id === id; })[0], was = [copyOf(P)]; if (P.dead) for (var i = 0; i < h.del.length; i++) P.dead[h.at + i] = 0; if (h.ins) delete P.add[h.at + h.del.length]; this.past.push({ was: was, kind: 'drop', time: 0, at: this.at }); this.next = []; tidy(P, null); this.show(P); this.change([P]); };

  /* ---- a paragraph as plain text, for phones: tap it, change it in a box, and the two versions are compared word by word */
  var SHOWN = '\u25A2';
  B.plain = function (P) { var s = ''; for (var k = 0; k <= P.text.length; k++) { s += P.add[k] || ''; if (k < P.text.length && !(P.dead && P.dead[k])) s += P.text[k] === HOLD ? SHOWN : P.text[k]; } return s; };
  B.rewrite = function (P, s) {
    s = s.replace(/\r\n?/g, '\n'); if (s === this.plain(P)) return; var cutUp = function (t) { return t.match(/\n|[^\S\n]+|[\p{L}\p{N}\p{M}'\u2019]+|[^]/gu) || []; }, A = cutUp(P.text), Z = cutUp(s.split(SHOWN).join(HOLD)), n = A.length, m = Z.length, i, j, T = [];
    for (i = n; i >= 0; i--) { T[i] = new Uint16Array(m + 1); if (i < n) for (j = m - 1; j >= 0; j--) T[i][j] = A[i] === Z[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]); }
    var O = []; i = 0; j = 0; while (i < n || j < m) { if (i < n && j < m && A[i] === Z[j]) { O.push(['=', A[i++]]); j++; } else if (j < m && (i >= n || T[i][j + 1] >= T[i + 1][j])) O.push(['+', Z[j++]]); else O.push(['-', A[i++]]); }
    this._do([P], 'box', function () { P.dead = new Uint8Array(P.text.length); P.add = {}; var k = 0; O.forEach(function (o, x) {
      var gone = o[0] === '-', come = o[0] === '+'; if (o[0] === '=' && /^[^\S\n]+$/.test(o[1]) && x && O[x - 1][0] !== '=' && O[x + 1] && O[x + 1][0] !== '=') gone = come = true; /* two changed words side by side are one change */
      if (o[1] === HOLD) { if (!come) k++; return; } if (gone) for (var q = 0; q < o[1].length; q++) P.dead[k + q] = 1; if (o[0] !== '+') k += o[1].length; if (come) P.add[k] = (P.add[k] || '') + o[1]; });
      return null; });
  };

  /* ---- typing in the page. The browser never changes the text by itself: each key is turned into a change, and the paragraph is drawn again */
  B.start = function (how) { this.on = how; this.wrap.classList.add('open-' + how); if (how === 'type') { this.wrap.contentEditable = 'true'; this.wrap.spellcheck = false; this.wrap.setAttribute('role', 'textbox'); this.wrap.setAttribute('aria-multiline', 'true'); this.wrap.setAttribute('aria-label', 'The text of the draft. Your changes are shown to Mahsa.'); } };
  B.stop = function () { this.wrap.classList.remove('open-type', 'open-tap'); this.on = false; ['contenteditable', 'role', 'aria-multiline', 'aria-label'].forEach(function (a) { this.wrap.removeAttribute(a); }, this); };
  B._beforeinput = function (e) {
    var y = e.inputType, r = this.where(), t = e.getTargetRanges && e.getTargetRanges()[0], c; if (y === 'insertCompositionText' || this.composing) return; e.preventDefault(); if (!r) return; this.at = r.a;
    if (/^delete/.test(y)) { if (!flat(r)) return this.replace(r, '', 'cut'); if (y === 'deleteContentBackward') return this.back(r.a); if (y === 'deleteContentForward') return this.fore(r.a); if (t && (c = this.where(t))) { if (flat(c)) return; var P = r.a.P; if (c.a.P !== P) c.a = { P: P, k: 0, i: 0 }; if (c.z.P !== P) c.z = { P: P, k: P.text.length, i: gap(P, P.text.length) }; this.replace(c, '', 'cut'); } return; }
    if (y === 'insertText') return this.replace(r, e.data || '', flat(r) ? 'type' : 'over'); if (y === 'insertParagraph' || y === 'insertLineBreak') return this.replace(r, '\n', 'line');
    if (y === 'insertReplacementText') { var s = e.data || e.dataTransfer && e.dataTransfer.getData('text/plain') || ''; c = t && this.where(t) || r; return this.replace(c, s, 'over'); }
    if (y === 'historyUndo') this.undo(); if (y === 'historyRedo') this.undo(true); if (/^format/.test(y)) this.say('format');
  };
  B._keydown = function (e) { if (!(e.ctrlKey || e.metaKey) || e.altKey) return; var k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); this.undo(k === 'y' || e.shiftKey); } };
  B.live = function (r) { /* the chosen words as they now read, without the crossed out ones */ var out = []; for (var n = r.a.P.n; n <= r.z.P.n; n++) { var P = this.seq[n], s = '', k0 = P === r.a.P ? r.a.k : 0, k1 = P === r.z.P ? r.z.k : P.text.length; for (var k = k0; k <= k1; k++) { var w = P.add[k] || '', f = P === r.a.P && k === k0 ? r.a.i : 0, z = P === r.z.P && k === k1 ? r.z.i : w.length; s += w.slice(f, z); if (k < k1 && P.text[k] !== HOLD && !(P.dead && P.dead[k])) s += P.text[k]; } out.push(s); } return out.join('\n'); };
  B._copy = function (e) { var r = this.where(); if (!r || flat(r)) return; e.preventDefault(); e.clipboardData.setData('text/plain', this.live(r)); };
  B._cut = function (e) { var r = this.where(); e.preventDefault(); if (!r || flat(r)) return; e.clipboardData.setData('text/plain', this.live(r)); this.at = r.a; this.replace(r, '', 'cut'); };
  B._paste = function (e) { var r = this.where(), s = e.clipboardData.getData('text/plain'); e.preventDefault(); if (!r || !s) return; this.at = r.a; this.replace(r, s.replace(/\r\n?/g, '\n').replace(/\n{2,}/g, '\n').replace(/\n$/, '').replace(/\t/g, ' '), 'paste'); };
  B._dragstart = B._drop = function (e) { e.preventDefault(); };
  B._compositionstart = function () { var r = this.where(); this.composing = true; if (r && !flat(r)) { this.at = r.a; this.replace(r, '', 'cut'); } };
  B._compositionend = function () { var self = this; this.composing = false; setTimeout(function () { self.catchUp(); }, 0); };
  B._input = function () { if (!this.composing) this.catchUp(); };
  B.catchUp = function () { /* accents, other alphabets and dictation write into the page directly: read what came, and make it a change */
    var s = getSelection(), n = s.rangeCount ? s.getRangeAt(0).startContainer : null, p = n; while (p && p !== this.wrap && !p._P) p = p.parentNode; if (!p || !p._P || p._P.locked) return; var P = p._P, want = '', pos = [], k, i, got = '';
    for (k = 0; k <= P.text.length; k++) { var w = P.add[k] || ''; for (i = 0; i < w.length; i++) { pos.push([k, i]); want += w[i]; } if (k < P.text.length) { pos.push([k, w.length]); want += P.text[k]; } } pos.push([P.text.length, gap(P, P.text.length)]);
    P.dom.forEach(function f(e) { e.childNodes.forEach(function (c) { if (c._a) got += HOLD; else if (c.nodeType === 3) got += c.data; else if (c.nodeType === 1) { if (c.localName === 'math' || c.querySelector && c.querySelector('math')) got += HOLD; else f(c); } }); });
    if (got === want) return this.show(P); var a = ahead(want, got), z = Math.min(same(want.slice(a), got.slice(a)), want.length - a, got.length - a), x = pos[a], y = pos[want.length - z]; this.at = { P: P, k: x[0], i: x[1] }; this.replace({ a: { P: P, k: x[0], i: x[1] }, z: { P: P, k: y[0], i: y[1] } }, got.slice(a, got.length - z), 'type');
  };
  window.RoomText = { draw: draw, docx: docx, pages: pages, lay: lay, HOLD: HOLD };
})();
