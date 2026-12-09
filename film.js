(() => {
  const player = document.getElementById('film-player');
  const error = document.getElementById('film-error');
  const lists = [...document.querySelectorAll('.film-list')];
  const switches = [...document.querySelectorAll('[data-show]')];
  const previous = document.getElementById('prev');
  const next = document.getElementById('next');
  const languageLinks = [...document.querySelectorAll('.langs a')].map(link => [link, link.getAttribute('href')]);
  // Diary links work without JavaScript. Enhance them with shareable scene addresses.
  for (const list of lists) {
    list.dataset.group = list.id;
    list.removeAttribute('id');
    for (const [index, link] of [...list.querySelectorAll('li a')].entries()) {
      link.dataset.diary = link.getAttribute('href');
      link.href = '#' + list.dataset.group + (index ? '-' + link.dataset.entry : '');
    }
  }
  let playlist;
  let clips;
  let position;

  function select(list, index, play, historyMethod) {
    player.pause();
    playlist = list;
    clips = [...list.querySelectorAll('li a')];
    position = index;
    const link = clips[index];
    const fragment = link.getAttribute('href');
    if (historyMethod && location.hash !== fragment) {
      history[historyMethod](null, '', fragment);
    }
    for (const [anchor, page] of languageLinks) anchor.href = page + fragment;
    for (const section of lists) section.hidden = section !== list;
    for (const tab of switches) {
      if (tab.dataset.show === list.dataset.group) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    }
    document.querySelectorAll('.film-list a[aria-current]').forEach(current => current.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'step');
    const title = link.querySelector('strong').textContent;
    document.getElementById('current-name').textContent = title;
    document.getElementById('current-meta').textContent = link.querySelector('small').textContent;
    document.getElementById('diary-link').href = link.dataset.diary;
    document.getElementById('fb-link').href = 'https://www.facebook.com/jdudogruzie/videos/' + link.dataset.video + '/';
    previous.disabled = !index;
    next.disabled = index === clips.length - 1;
    error.hidden = true;
    player.setAttribute('aria-label', title);
    player.poster = link.querySelector('img').getAttribute('src');
    player.src = 'videos/' + link.dataset.video + '.mp4';
    if (play) player.play().catch(() => { /* Native controls remain available if playback requires a tap. */ });
  }

  function restore() {
    const [group, entry] = location.hash.slice(1).split('-');
    const list = lists.find(section => section.dataset.group === group) || lists[0];
    const index = [...list.querySelectorAll('li a')].findIndex(link => link.dataset.entry === entry);
    select(list, Math.max(0, index), false);
  }
  function isPlainClick(event) {
    return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }

  document.getElementById('screen').hidden = false;
  restore();
  for (const tab of switches) {
    tab.addEventListener('click', event => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      select(lists.find(list => list.dataset.group === tab.dataset.show), 0, false, 'pushState');
    });
  }
  for (const list of lists) {
    [...list.querySelectorAll('li a')].forEach((link, index) => {
      link.addEventListener('click', event => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        select(list, index, true, 'pushState');
        if (player.getBoundingClientRect().top < 55) document.getElementById('screen').scrollIntoView();
      });
    });
  }
  previous.onclick = () => select(playlist, position - 1, !player.paused, 'pushState');
  next.onclick = () => select(playlist, position + 1, !player.paused, 'pushState');
  player.addEventListener('ended', () => {
    if (position + 1 < clips.length) select(playlist, position + 1, true, 'replaceState');
  });
  player.addEventListener('error', () => { error.hidden = !player.error; });
  window.addEventListener('hashchange', restore);
})();
