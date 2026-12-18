/* The clickable copy of my Figma prototype on the App design page.
   Every screen is a picture from the Figma file. Each button below is [left, top, width, height, label, next screen],
   measured on a 521 x 1131 screen. */
(function () {
  var box = document.getElementById('phone'); if (!box) return;
  var base = box.dataset.src, img = box.querySelector('img'), view = box.querySelector('.screen'), spots = box.querySelector('.spots'), name = document.getElementById('screen-name'), note = document.getElementById('task-note'), hist = [], cur = 'home', inside = false, task = null, show = false;
  var UP = [[403, 597, 80, 32], [403, 645, 80, 32], [403, 698, 80, 32], [403, 751, 80, 32], [403, 805, 80, 32]].map(function (b) { return b.concat(['Upload']); });
  var up = function (to) { return UP.map(function (b) { return b.concat([to]); }); };
  var S = {
    home: ['Home', [[46, 457, 195, 72, 'Pay property taxes', 'find'], [280, 457, 195, 72, 'More information', 'info'], [24, 825, 469, 196, 'Map', 'map']]],
    language: ['Language', [[133, 377, 268, 82, 'Español', 'home'], [133, 460, 268, 81, 'Hindi', 'home'], [133, 542, 268, 82, 'Arabic', 'home'], [133, 626, 268, 80, 'Pashto', 'home'], [133, 707, 268, 80, 'Persian', 'home'], [133, 788, 268, 82, 'Chinese', 'home']]],
    info: ['More information', []], ask: ['Ask your question', []],
    find: ['Find a property', [[73, 345, 198, 31, 'Search box', 'findby'], [272, 345, 33, 31, 'Search', 'findby'], [315, 345, 132, 31, 'Map', 'map']]],
    findby: ['Find a property, by address, owner or number', [[272, 345, 33, 31, 'Search', 'record'], [315, 345, 132, 31, 'Map', 'map']]],
    map: ['Map', [[365, 620, 48, 40, 'House pin', 'record']]],
    record: ['Property record card', [[277, 1722, 213, 46, 'Pay property taxes', function () { return inside ? 'pay' : 'guest'; }], [277, 1792, 212, 46, 'Dispute', function () { return inside ? 'review' : 'login'; }]], 1946],
    guest: ['Log in, or pay as a guest', [[130, 417, 261, 46, 'Log in or create account', 'login'], [130, 499, 261, 73, 'Pay property tax as a guest', 'direct']]],
    login: ['Log in', [[165, 654, 192, 46, 'Log in', 'account'], [80, 805, 362, 47, 'Create account', 'create']]],
    create: ['Create account', [[165, 731, 192, 46, 'Log in', 'account']]],
    account: ['My account', [[35, 248, 457, 73, 'Pay bill', 'pay'], [35, 522, 457, 73, 'Latest assessment', 'record'], [35, 660, 457, 72, 'My property', 'map'], [35, 796, 457, 73, 'Dispute', 'review'], [35, 934, 457, 67, 'Pinned info', 'pinned']]],
    pinned: ['Pinned info', []],
    pay: ['Pay your bill', [[127, 352, 260, 46, 'Payment method', 'method']]],
    method: ['Choose a payment method', [[127, 399, 260, 41, 'Direct', 'direct'], [127, 440, 260, 41, 'Installment', 'installment']]],
    direct: ['Direct payment', [[127, 352, 260, 46, 'Payment method', 'method'], [238, 952, 261, 46, 'Pay now', 'directok']]],
    directok: ['Check your bill', [[30, 953, 191, 47, 'Edit', 'direct'], [262, 953, 237, 46, 'Pay now', 'paid']]],
    installment: ['Pay in installments', [[127, 352, 260, 46, 'Payment method', 'method'], [238, 953, 261, 46, 'Pay now', 'installmentok']]],
    installmentok: ['Check your installments', [[30, 953, 191, 47, 'Edit', 'installment'], [262, 953, 237, 46, 'Pay now', 'paid']]],
    paid: ['Receipt', [[30, 953, 191, 46, 'Back', 'account']]],
    review: ['Ask for an informal review', up('upload').concat([[262, 953, 237, 46, 'Submit', 'sent']])],
    upload: ['Add a document', [[117, 317, 281, 53, 'Upload document from device', 'review'], [117, 409, 281, 54, 'Take photo', 'review'], [117, 503, 281, 53, 'Scan document', 'review']]],
    sent: ['Request sent', [[30, 225, 462, 660, 'See the answer', 'reply'], [30, 953, 191, 46, 'Back', 'account']]],
    reply: ['The assessor’s answer', [[30, 953, 191, 46, 'Dispute', 'appeal'], [262, 953, 237, 46, 'Pay now', 'pay']]],
    appeal: ['Formal appeal, Board of Assessment Review', up('appealupload').concat([[262, 953, 237, 46, 'Submit', 'appealsent']])],
    appealupload: ['Add a document', [[117, 289, 281, 53, 'Upload document from device', 'appeal'], [117, 381, 281, 54, 'Take photo', 'appeal'], [117, 475, 281, 53, 'Scan document', 'appeal']]],
    appealsent: ['Appeal sent', [[30, 225, 462, 660, 'See the answer', 'appealreply'], [30, 953, 191, 46, 'Back', 'account']]],
    appealreply: ['The board’s answer', [[30, 953, 191, 46, 'Back', 'account'], [262, 953, 237, 46, 'Pay now', 'pay']]]
  };
  var top = [[21, 142, 45, 45, 'My account', function () { return inside ? 'account' : 'login'; }], [388, 148, 114, 35, 'Language', 'language']];
  /* what to tap next, for each of the three tasks from the usability test */
  var TASKS = {
    look: { path: { home: 'find', find: 'findby', findby: 'record' }, end: 'record', done: 'That is the whole record, in one place. Scroll down to the two ways forward: pay, or dispute.' },
    dispute: { path: { home: 'login', login: 'account', account: 'review', review: 'sent', sent: 'reply', reply: 'appeal', appeal: 'appealsent', appealsent: 'appealreply' }, end: 'appealreply', done: 'Two steps, informal first and formal second, with the evidence and the tracking in the same place.' },
    pay: { path: { home: 'login', login: 'account', account: 'pay', pay: 'method', method: 'installment', installment: 'installmentok', installmentok: 'paid' }, end: 'paid', done: 'Paid in parts, with a receipt you can save.' }
  };
  var to = function (t) { return typeof t === 'function' ? t() : t; };
  function draw(back) {
    var s = S[cur], H = s[2] || 1131, B = s[1].concat(cur === 'language' ? [] : top);
    B = B.concat([[231, H - 62, 50, 50, 'Ask a question', cur === 'ask' ? null : 'ask']]).concat(cur === 'home' || cur === 'language' ? [] : [[419, H - 60, 50, 48, 'Home', 'home']]).concat(cur === 'home' || cur === 'language' || cur === 'ask' ? [] : [[48, H - 58, 48, 44, 'Back', 'BACK']]);
    img.src = base + cur + '.webp'; img.width = 521; img.height = H; img.alt = 'Prototype screen: ' + s[0]; view.scrollTop = 0; name.textContent = s[0]; spots.textContent = ''; spots.style.aspectRatio = '521 / ' + H;
    var want = task && TASKS[task].path[cur], hit = false;
    B.forEach(function (b) {
      var t = to(b[5]); if (!t) return; var e = document.createElement('button'); e.type = 'button'; e.setAttribute('aria-label', b[4]);
      e.style.cssText = 'left:' + b[0] / 5.21 + '%;top:' + b[1] / H * 100 + '%;width:' + b[2] / 5.21 + '%;height:' + b[3] / H * 100 + '%';
      if (want && t === want && !hit) { e.className = 'next'; hit = true; }
      e.addEventListener('click', function () { if (t === 'BACK') { cur = hist.pop() || 'home'; } else { hist.push(cur); if (t === 'account') inside = true; cur = t; } draw(true); });
      spots.appendChild(e);
    });
    if (task) {
      if (cur === TASKS[task].end) { note.textContent = TASKS[task].done; task = null; } else note.textContent = hit ? 'Click or tap inside the red ring.' : 'You left the path, and that is fine. To start over, pick the task again.';
    }
    if (back && document.activeElement && document.activeElement.tagName !== 'BODY') { view.focus({ preventScroll: true }); }
  }
  /* the live Figma file and the guided copy share one place on the page */
  var live = document.getElementById('live'), guide = document.getElementById('guide');
  function swap(on) { if (!live) return; live.hidden = on; box.hidden = !on; guide.hidden = !on; }
  function reset() { cur = 'home'; hist = []; inside = false; }
  document.querySelectorAll('[data-task]').forEach(function (b) { b.addEventListener('click', function () {
    document.querySelectorAll('[data-task]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); reset(); swap(true); task = b.dataset.task; draw(); var r = box.getBoundingClientRect(); if (r.bottom > innerHeight + 80 || r.top < -80) box.scrollIntoView({ block: 'center' });
  }); });
  var sh = document.getElementById('show-spots'); if (sh) sh.addEventListener('change', function () { box.classList.toggle('all', sh.checked); });
  var re = document.getElementById('restart'); if (re) re.addEventListener('click', function () { reset(); task = null; note.textContent = ''; document.querySelectorAll('[data-task]').forEach(function (x) { x.setAttribute('aria-pressed', false); }); draw(); swap(false); });
  draw();
})();
