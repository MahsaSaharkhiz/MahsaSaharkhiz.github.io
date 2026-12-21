/* Publications: show everything, one method (remote sensing, agent-based modeling) or one subject. */
(function () {
  var f = document.querySelector('.filter'); if (!f) return; f.hidden = false;
  function show(t, m) {
    f.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', m ? x.dataset.m === m : !x.dataset.m && x.dataset.t === t); });
    document.querySelectorAll('.pubs').forEach(function (s) {
      var n = 0; s.querySelectorAll('li').forEach(function (l) { l.hidden = m ? l.dataset.m !== m : t !== 'all' && l.dataset.t !== t; if (!l.hidden) n++; });
      s.hidden = !n; var j = document.querySelector('.jump a[href="#' + s.id + '"]'); if (j) j.hidden = !n;
    });
  }
  f.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) show(b.dataset.t, b.dataset.m); });
})();
