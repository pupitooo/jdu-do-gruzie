// Dates and cumulative kilometres from Petr’s walking itinerary (post e289).
// Each record is [first journey day, last journey day, destination, km to date].
(() => {
  'use strict';
  const stages = [
    [3, 3, "Edirne", 19],
    [4, 4, "Musabeyli", 36],
    [5, 5, "Bostanlı", 73],
    [6, 7, "Müsellim", 109],
    [8, 8, "Karabeyli", 142],
    [9, 9, "Sarılar", 176],
    [10, 10, "Seymen", 202],
    [14, 14, "Anadolu Kavaği", 232],
    [15, 15, "Riva", 260],
    [16, 16, "Sofular", 291],
    [17, 17, "Karaca", 317],
    [18, 18, "Bağırganlı", 345],
    [19, 19, "Kerpe", 370],
    [20, 20, "Ihsaniye", 409],
    [21, 21, "Melenağzı", 442],
    [22, 22, "Tahirli", 454],
    [23, 23, "Akçakoca", 462],
    [24, 24, "Sabırlı", 492],
    [25, 25, "Ortacı", 522],
    [26, 26, "Sakallar", 555],
    [27, 27, "Alparslan", 581],
    [28, 28, "", 584],
    [29, 29, "Yenice", 617],
    [30, 30, "Kayacik", 649],
    [31, 32, "Safranbolu", 666],
    [33, 33, "Akbaş", 693],
    [34, 34, "Kutlubey Demirci", 722],
    [35, 35, "Amasra", 751],
    [36, 36, "Karaman", 781],
    [37, 37, "Cide", 825],
    [38, 38, "Çayyaka", 860],
    [39, 39, "Kayran", 901],
    [40, 40, "Evrenye", 936],
    [41, 41, "ışıklı", 975],
    [42, 42, "Tevfikiye", 1010],
    [43, 43, "Yeniçam", 1045],
    [44, 44, "Lala", 1085],
    [45, 45, "Hacıselli", 1121],
    [46, 46, "Yenice", 1156],
    [47, 47, "Lengerli", 1186],
    [48, 48, "Samsun", 1213],
    [49, 49, "", 1245],
    [50, 50, "Tekkeköy", 1249],
    [51, 51, "Söğütlü", 1286],
    [52, 52, "Ünye", 1336],
    [53, 54, "Yalıköy", 1363],
    [55, 55, "Boztepe", 1403],
    [56, 56, "Bulancak", 1440],
    [57, 57, "Giresun", 1457],
    [74, 74, "Mestia", 1472],
    [75, 75, "Ushguli", 1490],
    [76, 76, "Mele", 1528],
    [77, 77, "Babili", 1562],
    [78, 78, "Bardnala", 1604]
  ];

  const lang = document.documentElement.lang;
  const labels = {
    cs: { map: 'Zobrazit na mapě', prefix: 'den', day: 'Den', stage: 'za etapu', total: 'celkem pěšky', unnamed: 'Etapa bez názvu', missing: 'Tento den má záznam jen v soupisu pěší trasy.' },
    en: { map: 'Show on map', prefix: 'day', day: 'Day', stage: 'this stage', total: 'walked in total', unnamed: 'Unnamed stage', missing: 'This day is recorded only in the walking itinerary.' },
    tr: { map: 'Haritada göster', prefix: 'gun', day: 'Gün', stage: 'bu etapta', total: 'toplam yürüyüş', unnamed: 'İsimsiz etap', missing: 'Bu gün yalnızca yürüyüş güzergâhı listesinde kayıtlı.' }
  }[lang];
  const root = document.querySelector('.walking-distance');
  const select = root.querySelector('#walking-select');
  const chart = root.querySelector('.walking-plot');
  const reading = root.querySelector('.walking-reading');
  const previous = root.querySelector('.walking-prev');
  const next = root.querySelector('.walking-next');
  const modes = root.querySelectorAll('.walking-modes button');
  const source = root.querySelector('.walking-source');
  const dates = new Intl.DateTimeFormat(lang, {month: 'short', day: 'numeric', timeZone: 'UTC'});
  const months = new Intl.DateTimeFormat(lang, {month: 'short', timeZone: 'UTC'});
  const numbers = new Intl.NumberFormat(lang);
  const journeyDate = day => new Date(Date.UTC(2017, 3, day));
  const distance = value => numbers.format(value) + ' km';
  const dateRange = (first, last) => dates.formatRange(journeyDate(first), journeyDate(last));
  const stageDistance = index => stages[index][3] - (index ? stages[index - 1][3] : 0);

  const tripDays = 81;
  const originalGoal = 2000;
  const mapLinks = new Map();
  let mode = 'stage';
  let selected = stages.findIndex(stage => stage[2] === 'Ünye');

  // Use calendar days for the horizontal scale, keeping undocumented intervals open.
  const monthAxis = root.querySelector('.walking-months');
  for (const day of [1, 31, 62]) {
    const tick = document.createElement('span');
    tick.textContent = months.format(journeyDate(day));
    tick.style.left = (day - 1) / tripDays * 100 + '%';
    monthAxis.append(tick);
  }

  const bars = stages.map(([first, last, name, total], index) => {
    const label = dateRange(first, last) + ' · ' + (name || labels.unnamed);
    select.add(new Option(label, String(index)));
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'walking-bar';
    bar.style.left = (first - 1) / tripDays * 100 + '%';
    bar.style.width = (last - first + 1) / tripDays * 100 + '%';
    bar.title = label + ' · +' + distance(stageDistance(index)) + ' · ' + distance(total);
    bar.setAttribute('aria-label', bar.title);
    bar.addEventListener('click', () => showStage(index));
    chart.append(bar);
    return bar;
  });

  function showStage(index) {
    selected = index;
    select.value = String(index);
    previous.disabled = index === 0;
    next.disabled = index === stages.length - 1;
    bars.forEach((bar, i) => {
      bar.tabIndex = i === index ? 0 : -1;
      bar.setAttribute('aria-pressed', String(i === index));
    });
    const [first, last, name, total] = stages[index];
    const title = document.createElement('h3');
    title.textContent = name || labels.unnamed;
    const values = document.createElement('p');
    values.className = 'walking-values';
    values.textContent = '+' + distance(stageDistance(index)) + ' ' + labels.stage + ' · ' + distance(total) + ' ' + labels.total;
    const links = document.createElement('p');
    if (first === 36) {
      const recap = source.cloneNode(true);
      recap.removeAttribute('class');
      links.append(labels.missing + ' ', recap);
    } else {
      for (let day = first; day <= last; day++) {
        const entry = document.createElement('a');
        entry.href = labels.prefix + '-' + String(day).padStart(2, '0') + '.html';
        entry.textContent = labels.day + ' ' + day + ' →';
        if (day > first) links.append(' · ');
        links.append(entry);
      }
    }
    if (mapLinks.has(index)) {
      const mapLink = document.createElement('a');
      mapLink.className = 'walking-map-link';
      mapLink.href = mapLinks.get(index);
      mapLink.textContent = labels.map;
      links.append(' · ', mapLink);
    }
    reading.replaceChildren(title, values, links);
  }

  function showMode(value) {
    mode = value;
    const max = mode === 'stage' ? Math.max(...stages.map((_, i) => stageDistance(i))) : originalGoal;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.value === mode)));
    const scale = root.querySelector('.walking-scale');
    scale.replaceChildren();
    for (const km of [max, max / 2, 0]) {
      const tick = document.createElement('span');
      tick.textContent = distance(km);
      scale.append(tick);
    }
    bars.forEach((bar, i) => {
      const km = mode === 'stage' ? stageDistance(i) : stages[i][3];
      bar.style.setProperty('--walking-height', km / max * 100 + '%');
    });
  }

  select.addEventListener('change', () => showStage(Number(select.value)));
  previous.addEventListener('click', () => showStage(selected - 1));
  next.addEventListener('click', () => showStage(selected + 1));
  modes.forEach(button => button.addEventListener('click', () => showMode(button.value)));
  chart.addEventListener('keydown', event => {
    let index = selected;
    if (event.key === 'ArrowLeft') index = Math.max(0, index - 1);
    else if (event.key === 'ArrowRight') index = Math.min(stages.length - 1, index + 1);
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = stages.length - 1;
    else return;
    event.preventDefault();
    showStage(index);
    bars[index].focus();
  });
  // A named stage ends at the recorded stop on its last day. Some towns recur.
  document.addEventListener('journey-map-ready', event => {
    const stops = event.detail;
    stages.forEach(([, last, place], index) => {
      if (!place) return;
      const canonical = place === 'Karabeyli' ? 'Kayabeyli (Karabeyli)' : place;
      const stop = stops.find(stop => stop.point && stop.day === last && typeof stop.name === 'string'
        && stop.name.toLocaleLowerCase('tr') === canonical.toLocaleLowerCase('tr'));
      if (stop) {
        const hash = '#' + new URLSearchParams({stop: stop.name, day: stop.day});
        mapLinks.set(index, hash);
      }
    });
    function syncLinkedStage() {
      const match = Array.from(mapLinks).find(([, hash]) => hash === location.hash);
      showStage(match ? match[0] : selected);
    }
    syncLinkedStage();
    window.addEventListener('hashchange', syncLinkedStage);
  }, {once: true});
  showMode(mode);
  showStage(selected);
  root.querySelector('.walking-interactive').hidden = false;
})();
