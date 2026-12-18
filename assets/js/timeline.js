/* The buttons above the timeline on the About page. */
(function () {
  var f = document.querySelector('.life-filter'); if (!f) return; f.hidden = false; var life = document.querySelector('.life');
  f.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var k = b.dataset.k;
    f.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    life.querySelectorAll('.m').forEach(function (m) { m.hidden = k !== 'all' && m.dataset.k !== k; });
    life.querySelectorAll('.year').forEach(function (y) { y.hidden = !y.querySelector('.m:not([hidden])'); });
    life.querySelectorAll('.era').forEach(function (y) { y.classList.toggle('quiet', !y.querySelector('.m:not([hidden])')); });
  });
})();

(function () {
  var e = document.getElementById('edu'); if (!e || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return; e.classList.add('wait');
  var io = new IntersectionObserver(function (x) { if (!x[0].isIntersecting) return; io.disconnect(); e.classList.remove('wait'); e.classList.add('go'); }, { threshold: 0.2 }); io.observe(e);
})();

/* tap a picture of the sewn city to open its caption */
(function () {
  var e = document.getElementById('edu'); if (!e) return; var L = [].slice.call(e.querySelectorAll('li'));
  function set(li) { L.forEach(function (x) { var on = x === li && !x.classList.contains('on'); x.classList.toggle('on', on); x.querySelector('button').setAttribute('aria-expanded', on); }); }
  L.forEach(function (li) { li.querySelector('.view').addEventListener('click', function (v) { if (window.getSelection && String(window.getSelection())) return; var m = matchMedia('(hover: hover)').matches && v.detail; if (m && innerWidth > 704) return; set(li); }); });
  document.addEventListener('click', function (v) { if (!e.contains(v.target)) set(null); }); document.addEventListener('keydown', function (v) { if (v.key === 'Escape') { set(null); if (e.contains(document.activeElement)) document.activeElement.blur(); } });
})();
