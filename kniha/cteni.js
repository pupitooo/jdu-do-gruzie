(() => {
  const get = id => document.getElementById(id);
  const articles = [...document.querySelectorAll('#window article')];
  const cover = get('titul');
  const pages = [cover, ...articles];
  const selector = get('chapters');
  const frame = get('window');
  const reading = document.querySelector('.reading');
  const groups = new Map();
  selector.add(new Option('Titulní list', 'titul'));
  for (const article of articles) {
    const part = article.dataset.part;
    if (!groups.has(part)) {
      const group = document.createElement('optgroup');
      group.label = part;
      selector.append(group);
      groups.set(part, group);
    }
    groups.get(part).append(new Option(article.dataset.title, article.id));
  }

  let chapter = 0;
  let first = 0;
  let count = 1;
  let visible = 1;
  let stride = 0;

  function measure() {
    const article = pages[chapter];
    const style = getComputedStyle(article);
    visible = Number(style.columnCount);
    const gap = parseFloat(style.columnGap);
    stride = (article.clientWidth + gap) / visible;
    // A short final column may have no element reaching its right margin.
    const range = document.createRange();
    range.selectNodeContents(article);
    const end = range.getBoundingClientRect().right - article.getBoundingClientRect().left;
    count = Math.max(1, Math.ceil((end - 1) / stride));
  }

  function show(index, column = 0) {
    pages[chapter].hidden = true;
    chapter = index;
    const article = pages[chapter];
    const isCover = chapter === 0;
    reading.hidden = isCover;
    article.hidden = false;
    selector.value = article.id;
    first = 0;
    if (!isCover) {
      article.style.transform = '';
      measure();
      const last = Math.floor((count - 1) / visible) * visible;
      first = Math.max(0, Math.min(last, Math.floor(column / visible) * visible));
      article.style.transform = 'translateX(' + (-first * stride) + 'px)';
      const page = first + 1;
      const end = Math.min(count, first + visible);
      const label = end === page ? String(page) : page + '–' + end;
      get('position').value = label + ' / ' + count;
      get('leaf').textContent = article.dataset.title;
      get('part-name').textContent = article.dataset.part;
      const diary = get('diary');
      if (article.dataset.diary) {
        diary.href = article.dataset.diary;
        diary.textContent = 'Otevřít deník a média ↗';
      } else {
        diary.removeAttribute('href');
        diary.textContent = 'Den je zachycen pouze v rukopisu.';
      }
    } else {
      get('position').value = 'Titulní list';
    }
    get('prev').disabled = isCover;
    get('next').disabled = chapter === pages.length - 1 && first + visible >= count;
  }

  function go(index, column, animate = true) {
    show(index, column);
    const hash = '#' + pages[index].id + (first ? '/' + (first + 1) : '');
    if (location.hash !== hash) history.pushState(null, '', hash);
    if (animate && chapter) {
      frame.classList.remove('turned');
      void frame.offsetWidth;
      frame.classList.add('turned');
    }
  }

  function turn(direction) {
    if (direction > 0) {
      if (chapter && first + visible < count) go(chapter, first + visible);
      else if (chapter + 1 < pages.length) go(chapter + 1, 0);
    } else if (chapter && first > 0) go(chapter, first - visible);
    else if (chapter) go(chapter - 1, Infinity);
  }

  function followHash() {
    const [id, number] = location.hash.slice(1).split('/');
    const index = pages.findIndex(page => page.id === id);
    show(Math.max(0, index), /^\d+$/.test(number || '') ? Number(number) - 1 : 0);
  }

  document.documentElement.classList.add('ready');
  articles.forEach(article => { article.hidden = true; });
  get('controls').hidden = false;
  followHash();
  window.addEventListener('hashchange', followHash);
  get('prev').addEventListener('click', () => turn(-1));
  get('next').addEventListener('click', () => turn(1));
  selector.addEventListener('change', () => go(pages.findIndex(page => page.id === selector.value), 0));

  window.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest('select, input, textarea')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      turn(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  // Recalculate the column geometry when the window changes size.
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => followHash());
  });

  let start;
  const sheet = document.querySelector('.binding');
  sheet.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  sheet.addEventListener('touchend', event => {
    if (!start || !getSelection().isCollapsed) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) turn(dx < 0 ? 1 : -1);
    start = null;
  }, {passive: true});
  sheet.addEventListener('touchcancel', () => { start = null; });
  // Keep keyboard focus visible even when the next link is on another leaf.
  frame.addEventListener('focusin', event => {
    if (!chapter || !event.target.matches('a')) return;
    const diff = event.target.getBoundingClientRect().left - frame.getBoundingClientRect().left;
    if (diff < -1 || diff >= frame.clientWidth) go(chapter, first + Math.floor(diff / stride), false);
  });
})();
