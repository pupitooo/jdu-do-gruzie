/* Minimal dependency-free lightbox: click a photo, flip through all photos on the page. */
/* Videos hosted in Google Photos: try the best stream first, fall back step by step. */
(function () {
  var vs = document.querySelectorAll('video[data-b]');
  vs.forEach(function (v) {
    var q = ['=m37', '=m22', '=m18', '=dv'], i = 0, b = v.getAttribute('data-b');
    v.src = b + q[0];
    v.addEventListener('error', function () {
      if (++i < q.length) { var t = v.currentTime; v.src = b + q[i]; v.load(); v.addEventListener('loadedmetadata', function f() { v.removeEventListener('loadedmetadata', f); try { v.currentTime = t; } catch (e) {} v.play().catch(function () {}); }); }
    });
  });
})();

(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.gallery a'));
  if (!links.length) return;
  var box, img, cnt, dl, idx = 0, sx = 0;
  function build() {
    box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<button class="lb-x" aria-label="Close">×</button><button class="lb-p" aria-label="Previous">‹</button>' +
      '<figure><img alt=""><figcaption><span class="lb-c"></span> <a class="lb-o" target="_blank" rel="noopener">↗</a></figcaption></figure>' +
      '<button class="lb-n" aria-label="Next">›</button>';
    document.body.appendChild(box);
    img = box.querySelector('img'); cnt = box.querySelector('.lb-c'); dl = box.querySelector('.lb-o');
    box.querySelector('.lb-x').onclick = close;
    box.querySelector('.lb-p').onclick = function (e) { e.stopPropagation(); go(-1); };
    box.querySelector('.lb-n').onclick = function (e) { e.stopPropagation(); go(1); };
    box.onclick = function (e) { if (e.target === box || e.target.tagName === 'FIGURE') close(); };
    box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      var d = e.changedTouches[0].clientX - sx;
      if (Math.abs(d) > 50) go(d < 0 ? 1 : -1);
    });
  }
  function show(i) {
    idx = (i + links.length) % links.length;
    var a = links[idx], thumb = a.querySelector('img');
    img.src = thumb ? thumb.currentSrc || thumb.src : '';      // instant placeholder
    var full = new Image();
    full.onload = function () { if (links[idx] === a) img.src = full.src; };
    full.src = a.href;
    cnt.textContent = (idx + 1) + ' / ' + links.length;
    dl.href = a.getAttribute('data-orig') || a.href;
    [1, -1].forEach(function (d) { var n = links[(idx + d + links.length) % links.length]; (new Image()).src = n.href; });
  }
  function go(d) { show(idx + d); }
  function open(i) { if (!box) build(); box.classList.add('on'); document.documentElement.classList.add('lb-open'); show(i); }
  function close() { box.classList.remove('on'); document.documentElement.classList.remove('lb-open'); img.src = ''; }
  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault(); open(i);
    });
  });
  document.addEventListener('keydown', function (e) {
    if (!box || !box.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  });
})();
