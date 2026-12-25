/* Side contents bar: built from the page's h2 headings, with scroll tracking. */
(function () {
  var main = document.querySelector('main');
  if (!main) return;
  var me = document.currentScript, firstLabel = me && me.dataset.first;
  var items = [];
  if (firstLabel) {
    var lead = main.querySelector('figure, video');
    if (lead) { lead.id = lead.id || 'toc-top'; items.push({ el: lead, label: firstLabel, sub: false }); }
  }
  main.querySelectorAll('h2').forEach(function (h, i) {
    h.id = h.id || 'sec-' + (i + 1);
    items.push({ el: h, label: h.textContent.trim(), sub: false });
    var sec = h.closest('section') || h.parentElement;
    var subs = [].filter.call(sec.querySelectorAll('h3'), function (x) { return !x.closest('[data-tabpanel]'); });
    if (subs.length >= 3) subs.forEach(function (s, j) {
      s.id = s.id || h.id + '-' + (j + 1);
      items.push({ el: s, label: s.textContent.trim().replace(/^\d+\s*·\s*/, ''), sub: true });
    });
  });
  if (items.length < 3) return;
  var nav = document.createElement('nav');
  nav.className = 'toc';
  nav.setAttribute('aria-label', 'Contents');
  var ul = document.createElement('ul');
  items.forEach(function (it) {
    var li = document.createElement('li');
    if (it.sub) li.className = 'sub';
    var a = document.createElement('a');
    a.href = '#' + it.el.id;
    a.textContent = it.label.replace(/[“”]/g, '"');
    it.a = a;
    li.appendChild(a);
    ul.appendChild(li);
  });
  nav.appendChild(ul);
  document.body.appendChild(nav);

  var ref = document.querySelector('main article') || main;
  var fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'toc-fab';
  fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<span class="ic" aria-hidden="true"></span><span class="cur">Contents</span>';
  document.body.appendChild(fab);
  var curLabel = fab.querySelector('.cur'), compact = false;
  function setOpen(o) {
    nav.classList.toggle('sheet-open', o);
    fab.setAttribute('aria-expanded', o ? 'true' : 'false');
    nav.style.display = (compact && !o) ? 'none' : 'block';
  }
  fab.addEventListener('click', function () { setOpen(!nav.classList.contains('sheet-open')); });
  nav.addEventListener('click', function (e) { if (compact && e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', function (e) {
    if (compact && nav.classList.contains('sheet-open') && !nav.contains(e.target) && !fab.contains(e.target)) setOpen(false);
  });
  function place() {
    var r = ref.getBoundingClientRect();
    var room = r.left;
    compact = room < 215;
    nav.classList.toggle('sheet', compact);
    fab.style.display = compact ? 'flex' : 'none';
    if (compact) { setOpen(nav.classList.contains('sheet-open')); }
    else { nav.classList.remove('sheet-open'); nav.style.display = 'block'; nav.style.left = Math.max(12, room - 200) + 'px'; }
  }
  function spy() {
    var y = window.scrollY + 140, cur = items[0];
    items.forEach(function (it) { if (it.el.getBoundingClientRect().top + window.scrollY <= y) cur = it; });
    items.forEach(function (it) { it.a.classList.toggle('on', it === cur); });
    curLabel.textContent = cur.label.replace(/[“”]/g, '"');
  }
  window.addEventListener('resize', place);
  window.addEventListener('scroll', spy, { passive: true });
  place(); spy();
})();
