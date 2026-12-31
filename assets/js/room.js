/* The advisors' room. The page holds no drafts and no names of drafts: everything comes after the sign-in,
   from a small program in my own account that checks the password and opens one folder for each person. */
(function () {
  var box = document.getElementById('room'); if (!box) return;
  var API = box.dataset.api, LIB = box.dataset.lib, WORDS = box.dataset.mark || '', door = box.querySelector('.door'), msg = door.querySelector('.msg'), inside = box.querySelector('.inside'), intro = document.querySelector('.room-intro'), ses = null, R = null, room = null, files = {}, cur = null;
  var h = function (n, a, kids) { var e = document.createElement(n); for (var k in a || {}) { if (k === 'text') e.textContent = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else if (a[k] != null && a[k] !== false) e.setAttribute(k, a[k] === true ? '' : a[k]); } [].concat(kids || []).forEach(function (c) { if (c) e.append(c); }); return e; };
  var day = function (t) { var d = new Date(/^\d{4}-\d\d-\d\d$/.test(t) ? t + 'T12:00:00' : t); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
  var short = function (n) { var w = String(n).split(' '); return /^(Professor|Prof\.|Dr\.?)$/.test(w[0]) && w.length > 2 ? w[0] + ' ' + w[w.length - 1] : w[0]; }; /* Andrew, or Professor Shibley */
  var clock = function (t) { var d = new Date(t); return isNaN(d) ? '' : day(t) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  var bare = function (n) { return n.replace(/\.(docx?|pdf)$/i, ''); };
  function seenHere(u) { var k = 'room-last:' + u, t = ''; try { t = localStorage.getItem(k) || ''; localStorage.setItem(k, new Date().toISOString()); } catch (e) {} return t; } /* kept only in this browser, to show what is new; nothing is sent */
  var keep = { get: function () { try { return JSON.parse(localStorage.getItem('room') || sessionStorage.getItem('room')); } catch (e) { return null; } }, set: function (v) { try { localStorage.removeItem('room'); sessionStorage.removeItem('room'); if (v) (v.stay ? localStorage : sessionStorage).setItem('room', JSON.stringify(v)); } catch (e) {} } }; /* signed in for this tab only, or on this computer for 30 days */
  /* every question goes to the program in my account; onup and ondown hear how many bytes have gone up or come down */
  function post(body, onup, ondown) { return new Promise(function (ok, no) { var x = new XMLHttpRequest(); x.open('POST', API); x.responseType = 'text';
    if (onup && x.upload) x.upload.onprogress = function (e) { onup(e.loaded, e.total); }; if (ondown) x.onprogress = function (e) { ondown(e.loaded); };
    x.onload = function () { if (x.status !== 200) return no(0); try { ok(JSON.parse(x.responseText)); } catch (e) { no(0); } }; x.onerror = x.ontimeout = function () { no(0); }; x.send(body); }); }
  function ask(q, onup, ondown) {
    if (ses) q.token = ses.token; if (room) q.room = q.room || room;
    var go = window.ROOM_DEMO ? window.ROOM_DEMO(q) : post(JSON.stringify(q), onup, ondown);
    return Promise.resolve(go).catch(function () { return { ok: false, why: 'The room is not answering. Please try again in a minute.' }; }).then(function (r) { if (!r.ok) { if (r.again) leave(true); if (r.must) { choose(); var q2 = new Error(''); q2.quiet = true; throw q2; } throw new Error(r.why || 'Something went wrong. Please try again.'); } return r; });
  }
  function fingerprint(user, pass) { var e = new TextEncoder(); return crypto.subtle.importKey('raw', e.encode(pass.trim()), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('mahsasah-room:' + user.trim().toLowerCase().split(/\s+/)[0]), iterations: 310000 }, k, 256); }).then(function (b) { return Array.from(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }); }
  /* ---- the door */
  if (!API && !window.ROOM_DEMO) { door.replaceWith(h('p', { 'class': 'lead', text: 'The room opens soon. I will write to you when it does.' })); return; }
  door.addEventListener('submit', function (e) {
    e.preventDefault(); var u = door.user.value, p = door.pass.value, b = door.querySelector('button'); if (!u || !p) { msg.textContent = 'Please write both your username and your password.'; return; }
    b.disabled = true; b.textContent = 'Opening'; msg.textContent = '';
    come(u, p, !door.stay || door.stay.checked).catch(function (x) { msg.textContent = x.message; }).then(function () { b.disabled = false; b.textContent = 'Open my room'; });
  });
  function come(u, p, stay) {
    return (window.ROOM_DEMO ? ask({ do: 'enter', user: u, pass: p, stay: stay }) : fingerprint(u, p).then(function (k) { return ask({ do: 'enter', user: u, key: k, stay: stay }); })).then(function (r) { ses = { token: r.token, name: r.name, owner: r.owner, user: u.trim().toLowerCase(), stay: stay }; keep.set(ses); door.pass.value = ''; var o = owed && owed.user === ses.user ? owed : null; owed = null; return r.must ? choose(p) : (o ? ask(o.q).catch(function () {}) : Promise.resolve()).then(enter); });
  }
  function leave(quiet) { if (quiet && T && ses && owes(T)) owed = { user: ses.user, q: bill(T) }; T = null; if (!quiet && ses) ask({ do: 'leave' }).catch(function () {}); shelf.clear(); wanted = {}; ses = null; room = null; R = null; files = {}; cur = null; keep.set(null); document.body.classList.remove('reading'); inside.textContent = ''; inside.hidden = true; door.hidden = false; if (intro) intro.hidden = false; if (quiet) msg.textContent = 'Please sign in again.'; }
  /* the first time, the password I sent is swapped for one only they know */
  function choose(old) {
    door.hidden = true; if (intro) intro.hidden = true; inside.hidden = false; inside.textContent = '';
    var f = h('form', { 'class': 'door mine' }), a = h('input', { type: 'password', name: 'p1', autocomplete: 'new-password' }), b = h('input', { type: 'password', name: 'p2', autocomplete: 'new-password' }), m = h('p', { 'class': 'msg', role: 'alert' }), go = h('button', { type: 'submit', text: 'Save it and open my room' });
    f.append(h('h2', { text: 'Choose your own password' }), h('p', { text: 'The link or password I sent you works only this first time. Please choose a password that only you know, at least 10 characters long. I will not see it.' }), h('label', {}, ['New password', a]), h('label', {}, ['The same password again', b]), go, m);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var p = a.value.trim(); m.textContent = '';
      if (p.length < 10) { m.textContent = 'Please use at least 10 characters.'; return a.focus(); }
      if (p !== b.value.trim()) { m.textContent = 'The two passwords are not the same.'; return b.focus(); }
      if (old && p === old.trim()) { m.textContent = 'Please choose a password that is different from the one I sent you.'; return a.focus(); }
      go.disabled = true; go.textContent = 'Saving';
      (window.ROOM_DEMO ? ask({ do: 'mine', pass: p }) : fingerprint(ses.user, p).then(function (k) { return ask({ do: 'mine', key: k }); })).then(function () { return enter(); }).then(function () { note('Your new password is saved. Use it next time.'); }).catch(function (x) { m.textContent = x.message; go.disabled = false; go.textContent = 'Save it and open my room'; });
    });
    inside.append(f); a.focus(); return Promise.resolve();
  }
  function enter() { return close().then(function () { return ask({ do: 'room' }); }).then(function (r) { R = r; room = r.room.user; R.last = seenHere(r.me); door.hidden = true; if (intro) intro.hidden = true; inside.hidden = false; list(); var f = want && R.files.filter(function (x) { return x.id === want; })[0]; want = null; if (f) read(f); }); }
  var link = {}; location.hash.slice(1).split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) link[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); }), want = link.d || null;
  if (link.u || link.d) history.replaceState(null, '', location.pathname + location.search); /* the link's words leave the address bar at once */
  addEventListener('hashchange', function () { if (/[#&]u=/.test(location.hash)) return location.reload(); var m = location.hash.match(/^#d=([\w-]+)$/); if (!m) return; history.replaceState(null, '', location.pathname + location.search); want = m[1]; if (ses) enter().catch(err); }); /* a draft link opened in a tab where the room is already open */
  if (link.u && link.k && !((ses = keep.get()) && ses.user === link.u.toLowerCase())) { /* a personal link: it signs in with the password I sent, once, and goes straight to choosing their own */
    if (ses) leave();
    door.user.value = link.u; door.hidden = true; inside.hidden = false; inside.append(h('p', { 'class': 'wait', text: 'Opening your room.' }));
    come(link.u, link.k, true).catch(function (x) { inside.textContent = ''; inside.hidden = true; door.hidden = false; msg.textContent = /match/.test(x.message) ? 'This link has been used already. Please sign in with the password you chose.' : x.message; door.pass.focus(); });
  } else if (ses = keep.get()) { door.hidden = true; inside.hidden = false; inside.append(h('p', { 'class': 'wait', text: 'Opening your room.' })); enter().catch(function (x) { if (x.quiet) return; leave(); msg.textContent = x.message; }); }
  /* ---- the list of drafts */
  function note(t, bad) { var n = inside.querySelector('.note') || inside.insertBefore(h('p', { 'class': 'note', role: 'status' }), inside.firstChild); n.textContent = t; n.classList.toggle('bad', !!bad); clearTimeout(note.t); note.t = setTimeout(function () { n.remove(); }, 7000); }
  var err = function (x) { note(x.message, true); };
  function list() {
    close().catch(function () {}); box.classList.remove('editing'); cur = null; document.body.classList.remove('reading'); inside.textContent = ''; var first = short(ses.name), today = new Date().toISOString().slice(0, 10);
    inside.append(h('div', { 'class': 'hello' }, [h('h2', { text: R.owner ? short(R.room.name) + '’s room' : 'Hello, ' + first }), h('button', { type: 'button', 'class': 'quiet', text: 'Sign out', onclick: function () { close().then(function () { leave(); }, function () {}); } })]));
    if (R.owner) inside.append(h('div', { 'class': 'rooms-of' }, R.rooms.map(function (x) { return h('button', { type: 'button', 'aria-pressed': String(x.user === room), text: short(x.name), onclick: function () { room = x.user; files = {}; enter().catch(err); } }); })));
    /* a short note from Mahsa at the top of every advisor's room; in her own view it shows as a preview */
    inside.append(h('aside', { 'class': 'room-note' }, [
      h('b', { text: R.owner ? 'What each advisor reads at the top of their room' : 'A note from me' }),
      h('p', { text: 'This room is only for you. The drafts I share with you, and the comments and changes you make here, are seen only by you and me, not by my other advisors.' }),
      h('p', { text: 'It is built on Google Drive: your drafts sit in a Drive folder I made just for you, and your comments and changes are saved in a Google spreadsheet. I made this system to manage my own work on my different ongoing research projects in one place.' }),
      h('p', { text: 'Please use the room in whatever way suits you, at your own pace. It sends me a short email when you comment, change the text, download or print a draft, so you never have to write to me about it. It does not record your visits or how long you read.' }),
      h('p', null, ['If anything could make it easier for you to use, I would be glad to hear it. Just write to me at ', h('a', { href: 'mailto:mahsasah@buffalo.edu?subject=' + encodeURIComponent('The advisors’ room'), text: 'mahsasah@buffalo.edu' }), '.'])
    ]));
    var F = R.files.slice().sort(function (a, b) { return (a.due && a.due >= today ? a.due : '9') < (b.due && b.due >= today ? b.due : '9') ? -1 : (a.due || '9') === (b.due || '9') && a.time > b.time ? -1 : 1; });
    if (!F.length) inside.append(h('p', { 'class': 'lead', text: R.owner ? 'This room is empty. Put a Word or PDF file into the folder in your Drive and it shows up here.' : 'There is no draft for you right now. I will write to you when there is one.' }));
    /* a folder inside the person's folder becomes a heading; a number in front of its name only sets the order */
    var groups = []; F.forEach(function (f) { var g = f.group || ''; if (groups.indexOf(g) < 0) groups.push(g); }); groups.sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); });
    groups.forEach(function (g) { if (g) inside.append(h('h3', { 'class': 'group', text: g.replace(/^\d+\s*[-.) ]\s*/, '') || g })); var ul = h('ul', { 'class': 'drafts' }); F.filter(function (f) { return (f.group || '') === g; }).forEach(function (f) {
      var C = R.comments.filter(function (c) { return c.file === f.id; }), E = (R.edits || []).filter(function (e) { return e.file === f.id && !e.done; }).length, open = C.filter(function (c) { return !c.done && !c.reply; }).length, news = !R.owner && R.last && f.time > R.last, ans = C.filter(function (c) { return R.last && c.time > R.last && c.who !== R.me; }).length;
      var meta = [f.stage, 'updated ' + day(f.time), C.length ? (open ? open + (open === 1 ? ' open comment' : ' open comments') : 'all comments settled') : 'no comments yet', E ? E + (E === 1 ? ' change' : ' changes') + ' in the text' : ''].filter(Boolean).join(', '); meta = meta.charAt(0).toUpperCase() + meta.slice(1);
      var li = h('li', {}, [h('div', { 'class': 'sheet', 'aria-hidden': 'true' }, [h('i'), h('i'), h('i', { 'class': C.length ? 'hot' : '' }), h('i'), h('i')]), h('div', { 'class': 'what' }, [h('h3', {}, [h('button', { type: 'button', text: bare(f.name), onclick: function () { read(f); } }), news ? h('span', { 'class': 'new', text: 'New since your last visit' }) : ans ? h('span', { 'class': 'new', text: ans + (ans === 1 ? ' new answer' : ' new answers') }) : null]), h('p', { 'class': 'meta', text: meta }), f.ask ? h('p', { 'class': 'ask' }, [h('b', { text: R.owner ? 'You asked' : 'What I would like to hear from you' }), f.ask]) : null, f.due ? h('p', { 'class': 'due', text: (f.due < today ? 'The date was ' : 'Please by ') + day(f.due) }) : null, R.owner && R.took ? h('p', { 'class': 'took', text: taken(f) }) : null, R.owner && !can(f) ? h('p', { 'class': 'took bad', text: 'This kind of file cannot carry the watermark, so ' + short(R.room.name) + ' cannot download it. Please put it in the folder as a Word file (.docx) or a PDF.' }) : null, R.owner ? edit(f) : null]),
        h('div', { 'class': 'acts' + (R.owner ? ' own' : '') }, [h('button', { type: 'button', 'class': 'main', text: R.owner || !R.edits || /\.pdf$/i.test(f.name) ? 'Read and comment' : 'Read, comment or edit', onclick: function () { read(f); } }), h('button', { type: 'button', 'class': 'quiet', text: R.owner ? 'Download my copy' : 'Download', onclick: function (e) { save(f, e.target); } }), R.owner ? h('button', { type: 'button', 'class': 'quiet', text: 'Download as ' + short(R.room.name) + ' gets it', onclick: function (e) { save(f, e.target, true); } }) : null, R.owner ? h('button', { type: 'button', 'class': 'quiet', text: 'Copy a link to this draft', onclick: function (e) { copy(here() + '#d=' + f.id, e.target); } }) : null])]); ul.append(li);
    }); inside.append(ul); });
    if (!window.ROOM_DEMO) { /* while the list is read: the first draft starts coming, and the room makes a quick reading copy of any draft that has none */
      var here = R.room.user, todo = F.filter(function (x) { return !x.ready; });
      setTimeout(function () { if (R && !cur && F[0]) bytes(F[0]).catch(function () {}); (function next() { var x = todo.shift(); if (!x || !R || R.room.user !== here) return; ask({ do: 'keep', id: x.id, room: here }).catch(function () {}).then(next); })(); }, 400);
    }
    var up = h('input', { type: 'file', accept: '.doc,.docx,.pdf', id: 'back', 'class': 'file' }); up.addEventListener('change', function () { if (up.files[0]) send(up.files[0], lab); }); var lab = h('label', { 'for': 'back', text: R.owner ? 'Add a file' : 'Send a file back' });
    inside.append(h('div', { 'class': 'giveback' }, [h('p', {}, [h('b', { text: R.owner ? 'Add a file to this room. ' : 'Prefer Word and tracked changes? ' }), R.owner ? 'It goes into the same folder in your Drive.' : 'Download the draft, mark it up your way, and send it back here.']), up, lab]));
    if (R.owner) inside.append(password());
  }
  /* who took a copy with them: one line for me, under each draft */
  function taken(f) {
    var who = short(R.room.name), say = function (how, did) { var D = R.took.filter(function (x) { return x.file === f.id && (x.how || 'download') === how; }).sort(function (a, b) { return a.time < b.time ? 1 : -1; }); return D.length ? who + did + (D.length > 1 ? D.length + ' times, last on ' : 'on ') + clock(D[0].time) + (f.time > D[0].time ? ', before your last update' : '') + '.' : ''; };
    return [say('download', ' downloaded it '), say('print', ' opened the print window ')].filter(Boolean).join(' ') || who + ' has not downloaded or printed it.';
  }
  function edit(f) {
    var d = h('details', { 'class': 'edit' }, h('summary', { text: f.ask || f.due || f.stage ? 'Change what you ask' : 'Write what you would like to hear' })), a = h('textarea', { rows: 3, 'aria-label': 'What you would like to hear' }), s = h('input', { type: 'text', value: f.stage, placeholder: 'For example: first full draft', 'aria-label': 'Stage' }), u = h('input', { type: 'date', value: f.due, 'aria-label': 'Please by' }); a.value = f.ask;
    d.append(h('label', {}, ['What you would like to hear', a]), h('div', { 'class': 'two-in' }, [h('label', {}, ['Stage', s]), h('label', {}, ['Please by', u])]), h('button', { type: 'button', 'class': 'main', text: 'Save', onclick: function () { ask({ do: 'note', id: f.id, ask: a.value, stage: s.value, due: u.value }).then(function () { f.ask = a.value; f.stage = s.value; f.due = u.value; list(); note('Saved.'); }, err); } })); return d;
  }
  function here() { return location.origin + location.pathname; }
  function copy(t, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1800); }; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(done, function () { window.prompt('Copy this link:', t); }); } /* a link that opens this draft, after signing in if needed */
  function password() {
    var p = h('p', { 'class': 'made' }); return h('details', { 'class': 'edit' }, [h('summary', { text: 'Make a new password for this room' }), h('p', { text: 'The old one stops working. The new one is shown once, so copy it before you leave. The first time it is used, they choose their own.' }), h('button', { type: 'button', 'class': 'main', text: 'Make a new password', onclick: function () {
      fetch(LIB + 'words.txt').then(function (r) { return r.text(); }).then(function (t) { var W = t.trim().split(/\s+/), x = crypto.getRandomValues(new Uint32Array(5)), w = [0, 1, 2, 3].map(function (i) { return W[x[i] % W.length]; }).join('-') + '-' + (10 + x[4] % 90); var login = R.room.login || room; return fingerprint(login, w).then(function (k) { return ask({ do: 'password', user: room, key: k }); }).then(function () { p.textContent = ''; p.append('Username: ', h('b', { text: login }), h('br'), 'Password: ', h('b', { text: w }), h('br'), 'Personal link (works once): ', h('b', { text: here() + '#u=' + encodeURIComponent(login) + '&k=' + encodeURIComponent(w) })); }); }).catch(err);
    } }), p]);
  }
  /* ---- files */
  /* a draft, once fetched, stays in memory while the room is open. On a device where the person chose to stay signed in,
     it is also kept in this browser, so the next visit opens it at once; signing out empties that shelf. */
  var shelf = {
    key: function (f) { return location.origin + '/room-shelf/' + encodeURIComponent((ses && ses.user) + '/' + f.id + '/' + f.time); },
    get: function (f) { if (!ses || !ses.stay || !window.caches) return Promise.resolve(null); return caches.open('room2').then(function (c) { return c.match(shelf.key(f)); }).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }); },
    put: function (f, d) { if (!ses || !ses.stay || !window.caches) return; var mine = location.origin + '/room-shelf/' + encodeURIComponent((ses && ses.user) + '/' + f.id + '/'); caches.open('room2').then(function (c) { return c.keys().then(function (ks) { ks.forEach(function (k) { if (k.url.indexOf(mine) === 0) c.delete(k); }); }).then(function () { return c.put(shelf.key(f), new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } })); }); }).catch(function () {}); },
    clear: function () { try { if (window.caches) caches.delete('room'), caches.delete('room2'); } catch (e) {} }
  };
  var wanted = {};
  function bytes(f, show) {
    var w = wanted[f.id]; if (w) { if (show) w.show = show; return w.p; }
    w = wanted[f.id] = { show: show }; var need = Math.ceil((f.size || 0) / 3) * 4;
    var tell = function (t) { if (w.show) w.show(t); };
    w.p = shelf.get(f).then(function (d) {
      if (d) return d;
      tell('Getting the draft ready.');
      return ask({ do: 'file', id: f.id }, null, function (got) { if (need) tell('Getting the draft: ' + Math.min(99, Math.round(got / need * 100)) + '%'); }).then(function (r) { var d = { type: r.type, name: r.name, data: r.data }; shelf.put(f, d); return d; });
    }).then(function (d) { var s = atob(d.data), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); tell('Opening the draft.'); return { type: d.type, name: d.name, data: a }; });
    w.p.catch(function () { delete wanted[f.id]; }); return w.p;
  }
  /* a Word draft with changes comes down with each of them as a tracked change. Every copy an advisor takes gets the watermark on its way out;
     my own copy (R.owner) stays clean, unless I ask for the one they get */
  function save(f, b, theirs) {
    var t = b.textContent, E = (R.edits || []).filter(function (e) { return e.file === f.id && !e.done; }), stamp = !R.owner || theirs; b.disabled = true; b.textContent = 'Getting it';
    bytes(f).then(function (d) { if (!E.length || !isWord(d)) return d; return tools().then(function () { return window.RoomText.docx(d.data, E); }).then(function (x) { if (x.count) note((x.count === 1 ? 'The change in the text is' : 'The ' + x.count + ' changes in the text are') + ' in the Word file as tracked ' + (x.count === 1 ? 'change.' : 'changes.') + (x.lost.length ? ' ' + x.lost.length + ' could not be placed, because the draft has changed since. You can read ' + (x.lost.length === 1 ? 'it' : 'them') + ' beside the draft.' : '')); return { type: x.type, name: d.name, data: x.data }; }); })
      .then(function (d) { return stamp ? stamped(d, words(f)) : d; })
      .then(function (d) { var u = URL.createObjectURL(new Blob([d.data], { type: d.type })), a = h('a', { href: u, download: /\.(docx?|pdf)$/i.test(d.name) ? d.name : d.name + (/pdf/.test(d.type) ? '.pdf' : '.docx') }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000); if (!R.owner) took(f); }).catch(err).then(function () { b.disabled = false; b.textContent = t; });
  }
  var words = function (f) { return f.mark || WORDS; }, can = function (f) { return /\.(docx|pdf)$/i.test(f.name) || /wordprocessingml|pdf|google-apps\.document/.test(f.type); };
  function stamped(d, t) { /* without the watermark no copy leaves the room */
    var sorry = function () { throw new Error('This draft cannot be downloaded right now. Please write to me at mahsasah@buffalo.edu and I will send it to you.'); }, w = isWord(d), p = /pdf/.test(d.type); if (!t) return d; if (!w && !p) return sorry();
    return script(w ? 'jszip.min.js' : 'pdf-lib.min.js').then(function () { return script('../room-mark.js'); }).then(function () { return window.RoomMark[w ? 'word' : 'pdf'](d.data.slice(), t); }).then(function (u) { return { type: d.type, name: d.name, data: u }; }).catch(sorry);
  }
  function took(f, how) { /* I get an email about a download or a print, as I do about a comment; the note at the top of the room says so */
    var go = function () { return ask({ do: 'took', id: f.id, how: how || 'download' }); }; go().catch(function (x) { if (!x.quiet) setTimeout(function () { if (ses) go().catch(function () {}); }, 6000); });
  }
  var isWord = function (d) { return /wordprocessingml/.test(d.type) || /\.docx$/i.test(d.name); };
  function send(file, lab) { if (file.size > 25e6) return note('This file is too large. Please keep it under 25 MB.', true); lab.textContent = 'Sending'; var r = new FileReader(); r.onload = function () { ask({ do: 'send', name: file.name, data: String(r.result).split(',')[1] }, function (a, b) { lab.textContent = a < b ? 'Sending: ' + Math.round(a / b * 100) + '%' : 'Saving it in the room'; }).then(function () { return enter(); }).then(function () { note(R.owner ? 'The file is in the room.' : 'Thank you, I have it.'); }).catch(function (x) { lab.textContent = R.owner ? 'Add a file' : 'Send a file back'; err(x); }); }; r.readAsDataURL(file); }
  var script = function (n) { return new Promise(function (ok, no) { if (document.querySelector('script[data-n="' + n + '"]')) return ok(); var s = document.createElement('script'); s.src = LIB + n; s.dataset.n = n; s.onload = ok; s.onerror = no; document.head.append(s); }); };
  var tools = function () { return script('jszip.min.js').then(function () { return script('docx-preview.min.js'); }).then(function () { return script('../room-text.js'); }); };
  /* ---- reading a draft, with comments beside it */
  function read(f) {
    inside.textContent = ''; document.body.classList.add('reading'); scrollTo(0, 0); var paper = h('div', { 'class': 'paper' }, h('p', { 'class': 'wait', text: 'Getting the draft.' })), side = h('aside', { 'class': 'talk', 'aria-label': 'Comments' }), dl = h('button', { type: 'button', 'class': 'quiet last', text: 'Download', onclick: function () { save(f, dl); } }); cur = { f: f, paper: paper, side: side }; if (words(f)) mark(paper, words(f));
    var go = cur.pen = h('button', { type: 'button', 'class': 'main', text: 'Edit the text', hidden: true, onclick: function () { pen(!cur.on); } }), un = cur.un = h('button', { type: 'button', 'class': 'quiet', text: 'Undo', hidden: true, onclick: function () { if (cur.book) cur.book.undo(); } }), st = cur.st = h('span', { 'class': 'saved', role: 'status' });
    inside.append(h('div', { 'class': 'over' }, [h('button', { type: 'button', 'class': 'quiet', text: 'All drafts', onclick: function () { list(); } }), h('b', { text: bare(f.name) }), st, un, go, dl]), f.ask ? h('p', { 'class': 'ask' }, [h('b', { text: R.owner ? 'You asked' : 'What I would like to hear from you' }), f.ask]) : '', h('div', { 'class': 'desk' }, [paper, side])); talk();
    var wait = paper.querySelector('.wait'); bytes(f, function (t) { if (wait && cur && cur.f === f) wait.textContent = t; }).then(function (d) { if (/pdf/.test(d.type)) paper.classList.add('is-pdf'); return /pdf/.test(d.type) ? pdf(d.data.slice(), paper) : isWord(d) ? word(d.data, paper) : Promise.reject(new Error('This kind of file can only be downloaded.')); }).then(function () { if (cur && cur.f === f) marks(); }).catch(function (x) { paper.textContent = ''; paper.append(h('p', { 'class': 'wait', text: x.message || 'This draft cannot be shown here. Please download it.' })); });
  }
  /* a draft printed from this page. The browser tells that the print window opened, not whether anything was printed; a PDF is printed from its download */
  addEventListener('beforeprint', function () { if (ses && R && !R.owner && cur && cur.paper.querySelector('.doc section')) took(cur.f, 'print'); });
  /* the watermark of a page printed straight from here: it is only on the paper, never on the screen */
  function mark(el, t) { var e = function (x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }, i = t.indexOf(','), a = i > 0 ? t.slice(0, i) : t, b = i > 0 ? t.slice(i + 1).trim() : '', bb = b ? b[0].toUpperCase() + b.slice(1) : '';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="816" height="1056" viewBox="0 0 816 1056"><g transform="rotate(-45 408 528)" fill="#5f5f5f" fill-opacity=".32" font-family="Calibri,Arial,sans-serif" text-anchor="middle"><text x="408" y="512" font-size="96">' + e(a) + '</text><text x="408" y="580" font-size="31">' + e(bb) + '</text></g></svg>';
    el.style.setProperty('--mark', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'); }
  function word(data, el) { return tools().then(function () { el.textContent = ''; var small = innerWidth < 900, wrap = h('div', { 'class': 'doc' + (small ? ' flow' : '') }); el.append(wrap);
    return window.RoomText.draw(data, wrap, { className: 'dx', inWrapper: false, ignoreWidth: small, ignoreHeight: true, ignoreLastRenderedPageBreak: true, useBase64URL: false, renderComments: false }).then(function (book) {
      if (!small) { var s = wrap.querySelector('section'), w = s ? s.offsetWidth : 0; if (w) wrap.style.zoom = Math.min(1.12, (el.clientWidth - 2) / w); }
      if (cur && cur.paper === el && wrap.querySelector('.was-in,.was-out')) since(el);
      if (cur && cur.paper === el) { cur.book = book; book.load(changes().filter(function (e) { return !e.done; })); book.change = changed; book.say = say; if (R.edits && !R.owner && book.ok) { cur.pen.hidden = false; T = { f: cur.f, book: book, saved: {}, told: true }; book.list().forEach(function (e) { T.saved[e.id] = key(e); }); } }
    }); }); }
  /* a draft that carries my own tracked changes shows them: new words in blue, removed words crossed out. One button turns the marks off */
  function since(el) {
    var old = inside.querySelector('.changed'); if (old) old.remove(); var b = h('button', { type: 'button', 'class': 'mini', text: 'Hide the changes', onclick: function () { b.textContent = el.classList.toggle('no-marks') ? 'Show the changes' : 'Hide the changes'; } });
    inside.querySelector('.desk').before(h('p', { 'class': 'changed' }, [h('b', { text: 'What changed since the last version: ' }), 'new words are ', h('span', { 'class': 'was-in', text: 'blue' }), ', removed words are ', h('s', { text: 'crossed out' }), '. ', b]));
  }
  /* ---- changing the words of a draft. The page keeps the changes, saves them by itself a moment after the last key, and never touches the draft */
  var T = null, owed = null; /* T: the changes on their way to the room; owed: changes that wait for a new sign-in */
  function changes() { return (R.edits || []).filter(function (e) { return e.file === cur.f.id; }); }
  function pen(on) {
    if (!cur || !cur.book || !!cur.on === on) return; cur.on = on; var tap = matchMedia('(pointer:coarse)').matches; box.classList.toggle('editing', on); cur.pen.textContent = on ? 'Done' : 'Edit the text'; cur.un.hidden = !on; cur.st.textContent = '';
    if (!on) { shut(); cur.book.stop(); cur.how.remove(); var some = T && (!T.told || owes(T)); close().then(function () { if (some) note('Thank you. Your changes are saved, and I can see them.'); }, function () {}); cards(); return; }
    inside.querySelector('.over').after(cur.how = h('p', { 'class': 'how' }, [h('b', { text: tap ? 'Tap a paragraph to change its words. ' : 'Click anywhere in the text and type. ' }), 'What you take out is ', h('del', { 'class': 'ed', text: 'crossed out' }), ', what you add is ', h('ins', { 'class': 'ed', text: 'underlined' }), '. It saves by itself, and my file stays as it is.']));
    cur.book.start(tap ? 'tap' : 'type'); cards();
  }
  function say(what) { hint({ held: 'Pictures, equations, tabs and note numbers stay in place. If one should go, please write a comment.', locked: 'This part cannot be changed here. Please select it and write a comment.', format: 'Only the words can be changed here, not how they look.' }[what]); }
  function hint(t) { if (!cur || !cur.on || !t) return; clearTimeout(hint.t); var n = box.querySelector('.tip') || box.appendChild(h('p', { 'class': 'tip', role: 'status' })); n.textContent = t; hint.t = setTimeout(function () { n.remove(); }, 5000); }
  var key = function (e) { return JSON.stringify([e.para, +e.at, e.del, e.ins]); };
  function changed() { /* after every change in the text */
    var had = {}, L = cur.book.list(), id = cur.f.id, now = new Date().toISOString(), aside = cur.book.lost.concat(cur.book.in); R.edits.forEach(function (e) { had[e.id] = e; });
    R.edits = R.edits.filter(function (e) { return e.file !== id || e.done || aside.indexOf(e) > -1; }).concat(L.map(function (x) { var o = had[x.id], n = { id: x.id, file: id, who: R.me, name: ses.name, time: now, para: x.para, at: x.at, del: x.del, ins: x.ins, before: x.before, after: x.after, done: false }; if (o && o.del === n.del && o.ins === n.ins) n.time = o.time; return n; }));
    if (!T) return; clearTimeout(changed.t); changed.t = setTimeout(cards, 250); if (owes(T)) { cur.st.textContent = 'Saving'; clearTimeout(T.t); T.first = T.first || Date.now(); var t = T; T.t = setTimeout(function () { push(t).catch(function () {}); }, Date.now() - T.first > 12000 ? 0 : 1500); } else if (!T.busy) cur.st.textContent = 'Saved';
  }
  function bill(t, last) { /* what the room does not know yet: changes to keep, and changes taken back */
    var now = {}, q = { do: 'edit', id: t.f.id, set: [], drop: [], last: !!last }; t.book.list().forEach(function (e) { now[e.id] = 1; if (t.saved[e.id] !== key(e)) q.set.push(e); }); Object.keys(t.saved).forEach(function (i) { if (!now[i]) q.drop.push(i); }); return q;
  }
  function owes(t) { var q = bill(t); return q.set.length + q.drop.length > 0; }
  function push(t, last) {
    clearTimeout(t.t); if (t.busy) return t.busy.catch(function () {}).then(function () { return push(t, last); });
    var q = bill(t, last), more = q.set.length > 200 || q.drop.length > 200; if (more) { q.set = q.set.slice(0, 200); q.drop = q.drop.slice(0, 200); q.last = false; } if (!q.set.length && !q.drop.length && (!last || t.told)) return Promise.resolve();
    t.first = 0; t.busy = ask(q).then(function () { t.busy = null; q.set.forEach(function (e) { t.saved[e.id] = key(e); }); q.drop.forEach(function (i) { delete t.saved[i]; }); t.told = q.last; if (cur && cur.book === t.book && cur.on) cur.st.textContent = owes(t) ? 'Saving' : 'Saved'; if (more) return push(t, last); },
      function (x) { t.busy = null; if (ses && !x.quiet) { if (cur && cur.book === t.book) cur.st.textContent = 'Not saved yet, trying again'; clearTimeout(t.t); t.t = setTimeout(function () { push(t, last).catch(function () {}); }, 5000); } throw x; }); return t.busy;
  }
  function close() { /* leaving the draft: what is left is saved, and I get one email about all of it */ var t = T; if (!t || !ses) return Promise.resolve(); return push(t, true).then(function () { if (T === t && !(cur && cur.book === t.book)) T = null; }, function (x) { err(new Error('Your last changes are not saved yet. Please keep this page open, I am trying again.')); throw x; }); }
  addEventListener('beforeunload', function (e) { if (T && ses && owes(T)) { push(T).catch(function () {}); e.preventDefault(); e.returnValue = ''; } });
  addEventListener('pagehide', function () { if (!T || !ses || window.ROOM_DEMO || !navigator.sendBeacon || T.told && !owes(T)) return; var q = bill(T, true); q.token = ses.token; navigator.sendBeacon(API, JSON.stringify(q)); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && T && ses && owes(T)) push(T).catch(function () {}); });
  /* on a phone: tap a paragraph, change it in a box right there */
  function shut() { var b = box.querySelector('.para'); if (b) { b._P.dom.forEach(function (p) { p.hidden = false; p.style.removeProperty('display'); }); b.remove(); } }
  function openPara(P) {
    if (P.locked) return say('locked'); var old = box.querySelector('.para'); if (old) { if (old._P === P) return; cur.book.rewrite(old._P, old.querySelector('textarea').value); shut(); }
    var t = h('textarea', { 'aria-label': 'The words of this paragraph', rows: 3 }), fit = function () { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; }, was = cur.book.plain(P); t.value = was; t.addEventListener('input', fit);
    var b = h('div', { 'class': 'para' }, [t, /\u25A2/.test(was) ? h('p', { text: '\u25A2 stands for a tab, a note number, a picture or an equation. It stays in place.' }) : null, h('div', { 'class': 'row' }, [h('button', { type: 'button', 'class': 'main', text: 'Save', onclick: function () { cur.book.rewrite(P, t.value); shut(); } }), h('button', { type: 'button', 'class': 'quiet', text: 'Cancel', onclick: shut })])]); b._P = P;
    P.dom[0].before(b); P.dom.forEach(function (p) { p.style.display = 'none'; }); fit(); t.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' });
  }
  inside.addEventListener('click', function (e) { if (!cur || !cur.on || cur.book.on !== 'tap' || e.target.closest('.para,button,textarea') || String(getSelection()).trim()) return; var p = e.target; while (p && p !== cur.book.wrap && !p._P) p = p.parentNode; if (p && p._P) openPara(p._P); });
  function pdf(data, el) {
    return import(new URL(LIB + 'pdf.min.js', location.href).href).then(function (m) {
      m.GlobalWorkerOptions.workerSrc = new URL(LIB + 'pdf.worker.min.js', location.href).href; return m.getDocument({ data: data }).promise.then(function (doc) {
        el.textContent = ''; var W = el.clientWidth - 2, q = Math.min(2, devicePixelRatio || 1), chain = Promise.resolve(), io = new IntersectionObserver(function (E) { E.forEach(function (e) { if (e.isIntersecting && e.target._draw) { e.target._draw(); e.target._draw = null; } }); }, { rootMargin: '900px' });
        for (var i = 1; i <= doc.numPages; i++) (function (n) { chain = chain.then(function () { return doc.getPage(n); }).then(function (pg) { var v = pg.getViewport({ scale: W / pg.getViewport({ scale: 1 }).width }), d = h('div', { 'class': 'pg' }), c = h('canvas'), t = h('div', { 'class': 'textLayer' }); d.style.height = v.height + 'px'; d.style.setProperty('--total-scale-factor', v.scale); d.append(c, t); el.append(d); d._draw = function () { var vv = pg.getViewport({ scale: v.scale * q }); c.width = vv.width; c.height = vv.height; pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vv }); }; io.observe(d); return new m.TextLayer({ textContentSource: pg.streamTextContent(), container: t, viewport: v }).render(); }); })(i);
        return chain;
      });
    });
  }
  /* where a comment sits is remembered by its words, so it finds its place again */
  function map(root) { var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return /^(STYLE|SCRIPT)$/.test(n.parentNode.nodeName) || n._m && n._m.ins ? 2 : 1; } /* comments hold on to the words of the draft itself, so new words are passed over */ }), L = [], s = '', n; while ((n = w.nextNode())) { L.push([n, s.length]); s += n.data; } return { L: L, s: s }; }
  function find(m, c) { var i = -1, best = -1, score = -1; while ((i = m.s.indexOf(c.quote, i + 1)) > -1) { var b = m.s.slice(Math.max(0, i - c.before.length), i), a = m.s.substr(i + c.quote.length, c.after.length), k = 0; while (k < b.length && b[b.length - 1 - k] === c.before[c.before.length - 1 - k]) k++; var j = 0; while (j < a.length && a[j] === c.after[j]) j++; if (k + j > score) { score = k + j; best = i; } } return best; }
  function paint(m, s, e, id) { m.L.forEach(function (x) { var n = x[0], a = Math.max(s, x[1]) - x[1], b = Math.min(e, x[1] + n.length) - x[1]; if (b <= a || !n.data.slice(a, b).trim()) return; if (n._m) { n._m.P.marks.push({ a: n._m.k + a, b: n._m.k + b, id: id }); return; } var t = a ? n.splitText(a) : n; if (b - a < t.length) t.splitText(b - a); var k = h('mark', { 'data-c': id }); t.parentNode.insertBefore(k, t); k.append(t); }); }
  function marks() {
    if (!cur) return; var B = cur.book ? cur.book.seq : [], had = B.filter(function (P) { var m = P.marks.length; P.marks = []; return m; }); had.forEach(function (P) { cur.book.show(P); }); cur.paper.querySelectorAll('mark[data-c]').forEach(function (k) { var p = k.parentNode; while (k.firstChild) p.insertBefore(k.firstChild, k); k.remove(); p.normalize(); }); cur.lost = {};
    mine().filter(function (c) { return c.quote && !c.done && !c.reply; }).forEach(function (c) { var m = map(cur.paper), i = find(m, c); if (i < 0) cur.lost[c.id] = 1; else { paint(m, i, i + c.quote.length, c.id); c.at = i; } }); B.forEach(function (P) { if (P.marks.length) cur.book.show(P); }); talk();
  }
  function mine() { return R.comments.filter(function (c) { return c.file === cur.f.id; }); }
  cur = null;
  document.addEventListener('selectionchange', function () { clearTimeout(pick.t); pick.t = setTimeout(pick, 180); });
  function pick() {
    var b = document.getElementById('pick'), s = getSelection(); if (!cur || !s.rangeCount || s.isCollapsed || !cur.paper.contains(s.getRangeAt(0).commonAncestorContainer) || !String(s).trim()) { if (b) b.remove(); return; }
    var g = s.getRangeAt(0), m = map(cur.paper), off = function (n, o) { if (n.nodeType !== 3) { var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), k = n.childNodes[o], t = null, q; while ((q = w.nextNode())) { if (k && (k === q || k.contains(q) || k.compareDocumentPosition(q) & 4)) { t = q; break; } } n = t; o = 0; if (!n) return -1; } var x = m.L.filter(function (y) { return y[0] === n; })[0]; return x ? x[1] + o : -1; }, a = off(g.startContainer, g.startOffset), z = off(g.endContainer, g.endOffset); if (z < 0) z = a + String(s).length; if (a < 0 || z <= a) return;
    cur.sel = { quote: m.s.slice(a, Math.min(z, a + 1400)), before: m.s.slice(Math.max(0, a - 40), a), after: m.s.substr(z, 40) };
    if (!b) { b = h('button', { type: 'button', id: 'pick', text: 'Comment on this' }); b.addEventListener('pointerdown', function (e) { e.preventDefault(); var q = cur.sel; b.remove(); getSelection().removeAllRanges(); write(q); }); document.body.append(b); } var r = g.getBoundingClientRect(); if (innerWidth < 704 || matchMedia('(hover:none)').matches) { b.className = 'low'; } else { b.style.left = Math.max(8, Math.min(innerWidth - 170, r.left + r.width / 2 - 75)) + scrollX + 'px'; b.style.top = Math.min(innerHeight - 56, r.bottom + 12) + scrollY + 'px'; }
  }
  function write(q, reply) {
    var old = cur.side.querySelector('.write'); if (old) old.remove(); var t = h('textarea', { rows: 4, placeholder: reply ? 'Your answer' : 'Your comment', 'aria-label': reply ? 'Your answer' : 'Your comment' }), b = h('button', { type: 'button', 'class': 'main', text: reply ? 'Answer' : 'Save comment', onclick: function () {
      if (!t.value.trim()) return t.focus(); b.disabled = true; b.textContent = 'Saving'; ask({ do: 'say', id: cur.f.id, text: t.value, quote: q ? q.quote : '', before: q ? q.before : '', after: q ? q.after : '', reply: reply || '' }).then(function (r) { R.comments.push(r.comment); if (innerWidth < 704 && !reply) { cur.side.classList.remove('open'); note('Your comment is saved.'); } marks(); }).catch(function (x) { b.disabled = false; b.textContent = 'Try again'; w.append(h('p', { 'class': 'bad', text: x.message })); });
    } }), w = h('div', { 'class': 'write' }, [q ? h('blockquote', { text: q.quote.length > 180 ? q.quote.slice(0, 180) + ' ...' : q.quote }) : reply ? null : h('p', { text: 'About the whole draft' }), t, h('div', { 'class': 'row' }, [b, h('button', { type: 'button', 'class': 'quiet', text: 'Cancel', onclick: function () { w.remove(); } })])]);
    var at = reply && cur.side.querySelector('[data-id="' + reply + '"]'); if (at) at.append(w); else cur.side.querySelector('.talk-top').after(w); cur.side.classList.add('open'); t.focus();
  }
  function talk() {
    var S = cur.side, C = mine(), top = C.filter(function (c) { return !c.reply; }), open = top.filter(function (c) { return !c.done; }).sort(function (a, b) { return (a.quote ? a.at || 0 : -1) - (b.quote ? b.at || 0 : -1); }), done = top.filter(function (c) { return c.done; }); S.textContent = '';
    S.append(h('div', { 'class': 'talk-top' }, [h('h3', {}, h('button', { type: 'button', 'class': 'pull', 'aria-expanded': String(S.classList.contains('open')), text: open.length ? open.length + (open.length === 1 ? ' comment' : ' comments') : 'Comments', onclick: function (e) { e.target.setAttribute('aria-expanded', String(S.classList.toggle('open'))); } })), h('button', { type: 'button', 'class': 'quiet', text: 'On the whole draft', onclick: function () { write(null); } })])); if (!top.length) S.append(h('p', { 'class': 'hint', text: 'Select any words in the draft and choose “Comment on this”.' }));
    var one = function (c) {
      var d = h('div', { 'class': 'c' + (c.done ? ' done' : ''), 'data-id': c.id }), me = c.who === R.me, kids = C.filter(function (x) { return x.reply === c.id; });
      if (c.quote) d.append(h('blockquote', { text: c.quote.length > 150 ? c.quote.slice(0, 150) + ' ...' : c.quote }), cur.lost && cur.lost[c.id] ? h('small', { text: 'These words have changed in the draft since then.' }) : ''); var say = function (x) { return h('p', {}, [h('b', { text: x.who === R.me ? 'You' : short(x.name) }), h('small', { text: ' ' + day(x.time) }), h('br'), x.text]); }; d.append(say(c)); kids.forEach(function (x) { var k = say(x); k.className = 'kid'; d.append(k); });
      d.append(h('div', { 'class': 'row' }, [h('button', { type: 'button', 'class': 'mini', text: 'Answer', onclick: function (e) { e.stopPropagation(); write(null, c.id); } }), h('button', { type: 'button', 'class': 'mini', text: c.done ? 'Open again' : 'Settled', onclick: function (e) { e.stopPropagation(); ask({ do: 'change', id: c.id, done: !c.done }).then(function () { c.done = !c.done; marks(); }, err); } }), me && !kids.length ? h('button', { type: 'button', 'class': 'mini', text: 'Remove', onclick: function (e) { e.stopPropagation(); ask({ do: 'change', id: c.id, remove: true }).then(function () { R.comments.splice(R.comments.indexOf(c), 1); marks(); }, err); } }) : null]));
      d.addEventListener('click', function (e) { if (e.target.closest('button,textarea')) return; var m = cur.paper.querySelector('mark[data-c="' + c.id + '"]'); if (m) { if (innerWidth < 704) S.classList.remove('open'); m.scrollIntoView({ block: 'center', behavior: 'smooth' }); light(c.id); } }); return d;
    };
    open.forEach(function (c) { S.append(one(c)); }); if (done.length) S.append(h('details', { 'class': 'old' }, [h('summary', { text: done.length + ' settled' })].concat(done.map(one)))); S.append(h('div', { 'class': 'edits' })); cards();
  }
  /* the changes in the text, one card for each, in the order of the text */
  function cards() {
    var Z = cur && cur.side.querySelector('.edits'); if (!Z || !R.edits) return; var was = Z.querySelector('details'), show = was ? was.open : true, E = changes(), by = {}, n; E.forEach(function (e) { by[e.id] = e; });
    var L = cur.book ? cur.book.list().map(function (x) { return by[x.id]; }).filter(Boolean) : E.filter(function (e) { return !e.done; }), lost = cur.book ? cur.book.lost.filter(function (e) { return !e.done; }) : [], taken = cur.book ? cur.book.in.filter(function (e) { return !e.done; }) : [], done = E.filter(function (e) { return e.done; }); n = L.length + lost.length;
    var pull = cur.side.querySelector('.pull'), k = mine().filter(function (c) { return !c.reply && !c.done; }).length; pull.textContent = k ? k + (k === 1 ? ' comment' : ' comments') : 'Comments'; if (n) pull.append(h('span', { 'class': 'also', text: (k ? ', ' : ' and ') + n + (n === 1 ? ' change' : ' changes') })); Z.textContent = ''; if (!E.length) return;
    var cut = function (t) { t = t.split('\n').join(' \u00B6 '); return t.length > 240 ? t.slice(0, 150) + ' ... ' + t.slice(-60) : t; }, tail = function (t) { t = t.split('\uFFFC').join(' '); var w = t.slice(-34); return t.length > 34 ? w.replace(/^\S*\s/, '') : w; }, head = function (t) { t = t.split('\uFFFC').join(' '); var w = t.slice(0, 34); return t.length > 34 ? w.replace(/\s\S*$/, '') : w; };
    var one = function (e, why) { return h('div', { 'class': 'c e' + (e.done ? ' done' : ''), 'data-id': e.id, onclick: function (x) { if (x.target.closest('button')) return; var m = cur.paper.querySelector('.ed[data-e="' + e.id + '"]'); if (m) { if (innerWidth < 704) cur.side.classList.remove('open'); m.scrollIntoView({ block: 'center', behavior: 'smooth' }); light(e.id); } } }, [why ? h('small', { text: why }) : null,
      h('p', { 'class': 'chg' }, [tail(e.before || ''), e.del ? h('del', { 'class': 'ed', text: cut(e.del) }) : null, e.ins ? h('ins', { 'class': 'ed', text: cut(e.ins) }) : null, head(e.after || '')]), h('div', { 'class': 'row' }, [h('small', { text: (e.who === R.me ? 'You' : short(e.name)) + ', ' + day(e.time) }), R.owner ? h('button', { type: 'button', 'class': 'mini', text: e.done ? 'Open again' : 'Settled', onclick: function () { settle([e], !e.done); } }) : e.who === R.me && !e.done && !why ? h('button', { type: 'button', 'class': 'mini', text: 'Take back', onclick: function () { cur.book.drop(e.id); } }) : null])]); };
    var D = h('details', { 'class': 'old', open: show }, [h('summary', { text: n ? n + (n === 1 ? ' change in the text' : ' changes in the text') : 'Changes in the text' }), R.owner && n ? h('p', { 'class': 'hint', text: 'Download gives you the draft in Word with ' + (n === 1 ? 'this change' : 'these changes') + ' as tracked changes, to accept or reject there. Your own file is not touched. Press Settled when you are done with a change.' }) : null, R.owner && n > 1 ? h('button', { type: 'button', 'class': 'mini', text: 'Settle all ' + n, onclick: function () { settle(L.concat(lost), true); } }) : null]);
    L.forEach(function (e) { D.append(one(e)); }); lost.forEach(function (e) { D.append(one(e, 'The draft has changed here since then.')); }); taken.forEach(function (e) { D.append(one(e, 'This is in the draft now.')); }); if (done.length) D.append(h('details', { 'class': 'old' }, [h('summary', { text: done.length + ' settled' })].concat(done.map(function (e) { return one(e); })))); Z.append(D);
  }
  function settle(E, done) { var ids = E.map(function (e) { return e.id; }); ask({ do: 'settle', id: cur.f.id, ids: ids, done: done }).then(function () { E.forEach(function (e) { e.done = done; }); cur.book.load(changes().filter(function (e) { return !e.done; })); marks(); }, err); }
  function light(id) { box.querySelectorAll('.lit').forEach(function (x) { x.classList.remove('lit'); }); box.querySelectorAll('mark[data-c="' + id + '"],.ed[data-e="' + id + '"],.c[data-id="' + id + '"]').forEach(function (x) { x.classList.add('lit'); }); }
  inside.addEventListener('click', function (e) { var g = e.target.closest('.paper .ed[data-e]'); if (g && !(cur.on && cur.book.on === 'tap')) { light(g.dataset.e); var D = cur.side.querySelector('.edits details'), k = cur.side.querySelector('.e[data-id="' + g.dataset.e + '"]'); if (D && !cur.on) { D.open = true; cur.side.classList.add('open'); } if (k && D.open) k.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; } var m = e.target.closest('mark[data-c]'); if (!m || cur.on && cur.book.on === 'tap') return; light(m.dataset.c); cur.side.classList.add('open'); var c = cur.side.querySelector('[data-id="' + m.dataset.c + '"]'); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
})();
