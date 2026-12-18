(function () {
  var f = document.querySelector('.filter'); if (!f) return; f.hidden = false;
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    f.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    document.querySelectorAll('.pubs').forEach(function (s) {
      var n = 0; s.querySelectorAll('li').forEach(function (l) { l.hidden = b.dataset.t !== 'all' && l.dataset.t !== b.dataset.t; if (!l.hidden) n++; });
      s.hidden = !n; var j = document.querySelector('.jump a[href="#' + s.id + '"]'); if (j) j.hidden = !n;
    });
  });
})();
