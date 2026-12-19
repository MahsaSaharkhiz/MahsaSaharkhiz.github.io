/* Names (and the lab on the Projects page) open their page in place, on every page of the site: a window over the page
   with the live site in it, and buttons to close it or open it in its own tab. Without this file, or where pages cannot open in place, the names are plain links. */
(function () {
  var links = document.querySelectorAll('a.person[data-live="true"]');
  if (!links.length || !window.HTMLDialogElement) return;
  var box, frame, wait, title, own, from;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function build() {
    box = el('dialog', 'pagebox');
    var top = el('div', 'pagebox-top'), close = el('button', '', 'Close');
    close.type = 'button'; title = el('p', 'pagebox-title'); own = el('a', '', 'Open it in its own tab'); own.target = '_blank'; own.rel = 'noopener';
    var mid = el('div', 'pagebox-in'); wait = el('p', 'pagebox-wait', 'Loading'); frame = el('iframe');
    frame.addEventListener('load', function () { if (frame.src) wait.hidden = true; });
    mid.append(wait, frame); top.append(title, own, close); box.append(top, mid); document.body.append(box);
    close.addEventListener('click', function () { box.close(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('close', function () { frame.removeAttribute('src'); document.documentElement.classList.remove('looking'); if (from) from.focus({ preventScroll: true }); });
  }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); if (!box) build(); from = a;
      var host = a.hostname.replace(/^www\./, '');
      title.textContent = a.dataset.who + ', on ' + host; own.href = a.href; frame.title = a.dataset.who + ' on ' + host;
      wait.hidden = false; frame.src = a.href;
      document.documentElement.classList.add('looking'); box.showModal();
    });
  });
})();
