(() => {
  const scenes = Array.from(document.querySelectorAll('.wilson-scene'));
  const picker = document.querySelector('.wilson-picker');
  const select = picker.querySelector('select');
  const languages = document.querySelectorAll('.langs a');
  const byId = new Map(scenes.map(scene => [scene.id, scene]));

  function showScene(focus) {
    const current = byId.get(location.hash.slice(1)) || scenes[0];
    for (const scene of scenes) {
      scene.hidden = scene !== current;
      if (scene.hidden) scene.querySelector('video')?.pause();
    }
    select.value = current.id;
    for (const language of languages) language.hash = current.id;
    if (focus) {
      current.querySelector('h2').focus({preventScroll: true});
      current.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  picker.hidden = false;
  select.addEventListener('change', () => { location.hash = select.value; });
  window.addEventListener('hashchange', () => showScene(true));
  showScene(false);
})();
