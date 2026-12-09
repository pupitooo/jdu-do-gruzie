(() => {
  const overview = document.querySelector('.pack-intro');
  const stories = Array.from(document.querySelectorAll('.pack-story'));
  const choices = Array.from(document.querySelectorAll('.pack-items a, .pack-pin'));
  const languages = document.querySelectorAll('.langs a');
  let lastChoice;
  const narrow = window.matchMedia('(max-width: 760px)');

  function display(moveFocus) {
    const active = stories.find(story => '#' + story.id === location.hash);
    if (active && lastChoice?.hash !== location.hash) {
      lastChoice = choices.find(choice => choice.hash === location.hash);
    }
    overview.hidden = Boolean(active);
    for (const story of stories) story.hidden = story !== active;
    for (const choice of choices) {
      if (active && choice.hash === location.hash) choice.setAttribute('aria-current', 'true');
      else choice.removeAttribute('aria-current');
    }
    for (const language of languages) language.hash = active ? active.id : '';
    if (!moveFocus) return;
    if (active) {
      active.querySelector('h2').focus({ preventScroll: true });
      if (narrow.matches || active.getBoundingClientRect().top < 60) active.scrollIntoView({ block: 'start' });
    } else {
      const target = lastChoice || choices[0];
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest' });
    }
  }

  // The anchors still open the matching entry when JavaScript is unavailable.
  for (const link of [...choices, ...document.querySelectorAll('.pack-back')]) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (choices.includes(link)) lastChoice = link;
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      display(true);
    });
  }
  window.addEventListener('hashchange', () => display(true));
  display(false);
})();
