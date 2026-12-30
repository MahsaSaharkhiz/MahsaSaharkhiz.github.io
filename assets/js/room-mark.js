/* The watermark on every copy that leaves the advisors' room.
   On the page a draft stays clean. The moment someone downloads it, the words are put into the copy they get:
   in a Word file as Word's own kind of watermark, in the header of every section, behind the text; in a PDF across every page.
   The draft in the Drive folder is never touched. */
(function () {
  'use strict';
  var DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', S = 'http://purl.oclc.org/ooxml/wordprocessingml/main', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  /* the words before the first comma are drawn large, the rest small under them */
  function lines(t) { var i = t.indexOf(','), a = (i > 0 ? t.slice(0, i) : t).trim(), b = i > 0 ? t.slice(i + 1).trim() : ''; return [a, b && b[0].toUpperCase() + b.slice(1)]; }
  var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var plain = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
  var all = function (x, n) { return Array.prototype.slice.call(x.getElementsByTagNameNS('*', n)); };
  var kid = function (e, n) { return Array.prototype.filter.call(e.children, function (c) { return c.localName === n; })[0] || null; };
  var val = function (e, n) { if (!e) return null; for (var i = 0; i < e.attributes.length; i++) if (e.attributes[i].localName === n) return e.attributes[i].value; return null; };
  var yes = function (e) { return !!e && !/^(0|false|off)$/.test(val(e, 'val') || '1'); };
  function read(s) { var x = new DOMParser().parseFromString(s, 'text/xml'); if (x.getElementsByTagName('parsererror').length) throw new Error('This Word file could not be read.'); x.top = (s.match(/^\uFEFF?<\?xml[^>]*\?>/) || [''])[0].replace(/^\uFEFF/, ''); return x; }
  function save(x) { var s = new XMLSerializer().serializeToString(x); return /^<\?xml/.test(s) ? s : (x.top ? x.top + '\n' : XML) + s; }

  /* the two lines as Word draws a watermark (WordArt in the header), centered in the text area and turned 45 degrees */
  function art(L, g, no) {
    var k = Math.min(1, Math.min(g.w, g.h) / 468), cx = g.w / 2, cy = g.h / 2, d = L[1] ? 24 * k : 0, wide = function (t, h, max) { return Math.min(max, t.length * h * .47); };
    var shape = function (t, h, w, dx, n) { return '<v:shape id="PowerPlusWaterMarkObject' + (no + n) + '" o:spid="_x0000_s' + (2049 + no + n) + '" type="#_x0000_t136" style="position:absolute;margin-left:' + (cx - w / 2 + dx).toFixed(1) + 'pt;margin-top:' + (cy - h / 2 + dx).toFixed(1) + 'pt;width:' + w.toFixed(0) + 'pt;height:' + h.toFixed(0) + 'pt;rotation:315;z-index:-' + (251657216 + no + n) + ';mso-position-horizontal-relative:margin;mso-position-vertical-relative:margin" o:allowincell="f" fillcolor="#8c8c8c" stroked="f"><v:fill opacity=".5"/><v:textpath style="font-family:&quot;Calibri&quot;;font-size:1pt" string="' + esc(t) + '"/><w10:wrap anchorx="margin" anchory="margin"/></v:shape>'; };
    var type = '<v:shapetype id="_x0000_t136" coordsize="21600,21600" o:spt="136" adj="10800" path="m@7,l@8,m@5,21600l@6,21600e"><v:formulas><v:f eqn="sum #0 0 10800"/><v:f eqn="prod #0 2 1"/><v:f eqn="sum 21600 0 @1"/><v:f eqn="sum 0 0 @2"/><v:f eqn="sum 21600 0 @3"/><v:f eqn="if @0 @3 0"/><v:f eqn="if @0 21600 @1"/><v:f eqn="if @0 0 @2"/><v:f eqn="if @0 @4 21600"/><v:f eqn="mid @5 @6"/><v:f eqn="mid @8 @5"/><v:f eqn="mid @7 @8"/><v:f eqn="mid @6 @7"/><v:f eqn="sum @6 0 @5"/></v:formulas><v:path textpathok="t" o:connecttype="custom" o:connectlocs="@9,0;@10,10800;@11,21600;@12,10800" o:connectangles="270,180,90,0"/><v:textpath on="t" fitshape="t"/><v:handles><v:h position="#0,bottomRight" xrange="6629,14971"/></v:handles><o:lock v:ext="edit" text="t" shapetype="t"/></v:shapetype>';
    var run = function (x) { return '<w:r><w:rPr><w:noProof/></w:rPr><w:pict>' + x + '</w:pict></w:r>'; };
    return run(type + shape(L[0], 68 * k, wide(L[0], 68 * k * 1.15, 400 * k), -d, 1)) + (L[1] ? run(shape(L[1], 28 * k, wide(L[1], 28 * k * 1.1, 540 * k), d, 2)) : '');
  }
  var NS = function (w) { return 'xmlns:w="' + w + '" xmlns:r="' + (w === S ? 'http://purl.oclc.org/ooxml/officeDocument/relationships' : 'http://schemas.openxmlformats.org/officeDocument/2006/relationships') + '" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w10="urn:schemas-microsoft-com:office:word"'; };

  function word(data, words) {
    var L = lines(words);
    return window.JSZip.loadAsync(data).then(function (zip) {
      var get = function (n) { var f = zip.file(n); return f ? f.async('string') : Promise.resolve(null); }, put = function (n, s) { zip.file(n, s, { createFolders: false }); };
      return get('_rels/.rels').then(function (s) {
        var m = s && all(read(s), 'Relationship').filter(function (x) { return /\/officeDocument$/.test(x.getAttribute('Type')); })[0], doc = m ? m.getAttribute('Target').replace(/^\//, '') : 'word/document.xml', dir = doc.replace(/[^/]*$/, ''), rel = dir + '_rels/' + doc.slice(dir.length) + '.rels';
        return Promise.all([get(doc), get(rel), get('[Content_Types].xml'), get(dir + 'settings.xml')]).then(function (t) {
          if (!t[0] || !t[2]) throw new Error('This Word file could not be read.');
          var D = read(t[0]), R = read(t[1] || XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>'), T = read(t[2]), w = D.documentElement.namespaceURI, rns = w === S ? 'http://purl.oclc.org/ooxml/officeDocument/relationships' : 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
          var odd = !!t[3] && yes(all(read(t[3]), 'evenAndOddHeaders')[0]), body = kid(D.documentElement, 'body'), secs = all(D, 'sectPr').filter(function (e) { return e.parentNode.localName !== 'sectPrChange'; });
          if (!secs.length) { var s0 = D.createElementNS(w, 'w:sectPr'); body.append(s0); secs = [s0]; }
          var where = {}; all(R, 'Relationship').forEach(function (x) { where[x.getAttribute('Id')] = x.getAttribute('Target'); });
          var path = function (x) { return x[0] === '/' ? x.slice(1) : (dir + x).replace(/[^/]+\/\.\.\//g, ''); }, inch = function (e, n, or) { var v = parseFloat(val(e, n)); return isNaN(v) ? or : v / 20; };
          var on = {}, parts = {}, own = null, name = 1, id = 1;
          /* a section without its own header takes the one before it; where there is none at all, it gets a new one that holds only the watermark */
          secs.forEach(function (sec) {
            var z = kid(sec, 'pgSz'), mg = kid(sec, 'pgMar'), g = { w: inch(z, 'w', 612) - inch(mg, 'left', 72) - inch(mg, 'right', 72), h: inch(z, 'h', 792) - Math.abs(inch(mg, 'top', 72)) - Math.abs(inch(mg, 'bottom', 72)) }; if (!(g.w > 72 && g.h > 72)) g = { w: 468, h: 648 };
            Array.prototype.forEach.call(sec.children, function (c) { if (c.localName !== 'headerReference') return; var to = where[c.getAttributeNS(rns, 'id') || c.getAttribute('r:id')]; if (to) { on[val(c, 'type') || 'default'] = to; if (!parts[to]) parts[to] = g; } });
            ['default'].concat(yes(kid(sec, 'titlePg')) ? 'first' : [], odd ? 'even' : []).forEach(function (k) {
              if (on[k]) return;
              if (!own) {
                while (zip.file(dir + 'headerMark' + name + '.xml')) name++; while (where['rIdMark' + id]) id++; own = { file: 'headerMark' + name + '.xml', id: 'rIdMark' + id }; where[own.id] = own.file; parts[own.file] = g;
                put(dir + own.file, XML + '<w:hdr ' + NS(w) + '><w:p/></w:hdr>');
                var r = R.createElementNS(R.documentElement.namespaceURI, 'Relationship'); r.setAttribute('Id', own.id); r.setAttribute('Type', rns + '/header'); r.setAttribute('Target', own.file); R.documentElement.append(r);
                var o = T.createElementNS(T.documentElement.namespaceURI, 'Override'); o.setAttribute('PartName', '/' + dir + own.file); o.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml'); T.documentElement.append(o);
              }
              var h = D.createElementNS(w, 'w:headerReference'); h.setAttributeNS(w, 'w:type', k); h.setAttributeNS(rns, 'r:id', own.id); sec.insertBefore(h, sec.firstChild); on[k] = own.file;
            });
          });
          var no = 0;
          return Object.keys(parts).reduce(function (p, to) { return p.then(function () { return get(path(to)); }).then(function (s) {
            if (!s) throw new Error('This Word file could not be read.'); var H = read(s), key = plain(L[0]);
            if (all(H, 'textpath').some(function (e) { return plain(val(e, 'string') || '').indexOf(key) > -1; })) return; /* the file already carries these words */
            var p = all(H, 'p').filter(function (e) { return e.namespaceURI === w && !/^(txbxContent|AlternateContent)$/.test(e.parentNode.localName); })[0]; if (!p) { p = H.createElementNS(w, 'w:p'); H.documentElement.append(p); }
            var F = read('<x ' + NS(w) + '>' + art(L, parts[to], no) + '</x>'); no += 2; Array.prototype.slice.call(F.documentElement.children).forEach(function (r) { p.append(H.importNode(r, true)); }); put(path(to), save(H));
          }); }, Promise.resolve()).then(function () {
            put(doc, save(D)); put(rel, save(R)); put('[Content_Types].xml', save(T)); Object.keys(zip.files).forEach(function (k) { if (zip.files[k].dir) delete zip.files[k]; }); /* Word has refused files that carry folder entries */
            return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', mimeType: DOCX });
          });
        });
      });
    });
  }

  /* across every page of a PDF, turned with the page when the page itself is turned */
  function pdf(data, words) {
    var P = window.PDFLib, L = lines(words);
    return P.PDFDocument.load(data, { updateMetadata: false }).then(function (doc) {
      return doc.embedFont(P.StandardFonts.Helvetica).then(function (font) {
        doc.getPages().forEach(function (pg) {
          var b = pg.getCropBox(), r = ((pg.getRotation().angle % 360) + 360) % 360, k = Math.min(b.width, b.height) / 612, a = (45 + r) * Math.PI / 180, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
          var line = function (t, size, down) { var w = font.widthOfTextAtSize(t, size); pg.drawText(t, { x: cx - Math.cos(a) * w / 2 + Math.sin(a) * down, y: cy - Math.sin(a) * w / 2 - Math.cos(a) * down, size: size, font: font, color: P.rgb(.45, .45, .45), opacity: .32, rotate: P.degrees(45 + r) }); };
          line(L[0], 76 * k, L[1] ? 4 * k : 26 * k); if (L[1]) line(L[1], Math.min(24, 24 * 560 / font.widthOfTextAtSize(L[1], 24)) * k, 46 * k);
        });
        return doc.save({ useObjectStreams: false });
      });
    });
  }
  window.RoomMark = { word: word, pdf: pdf, lines: lines };
})();
