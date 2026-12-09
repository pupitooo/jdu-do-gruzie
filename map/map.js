'use strict';

const lang = document.documentElement.lang;
const copy = {
  cs: {
    day: 'Den',
    before: 'Před výpravou',
    stops: 'Zastávky',
    story: 'Číst příspěvek',
    diary: 'Číst zápis z tohoto dne',
    summary: 'Místo v soupisu trasy',
    chart: 'Zpět ke kilometrové ose',
    approximate: 'Přibližná poloha v tomto úseku cesty.',
    photo: 'Fotografie z příspěvku',
    published: 'Zveřejněno',
    detail: 'Detail na OpenStreetMap',
    failed: 'Mapu se nepodařilo načíst. Obnov stránku nebo otevři soupis pěší trasy níže.',
    after: 'po',
    about: 'kolem',
    evening: 'večer',
    afternoon: 'odpoledne',
    cluster: 'Přiblížit skupinu',
    zoomIn: 'Přiblížit',
    zoomOut: 'Oddálit',
    unlocated: 'Přesné místo v deníku chybí.',
    blackSea: 'Černé moře'
  },
  en: {
    day: 'Day',
    before: 'Before departure',
    stops: 'Stops',
    story: 'Read the post',
    diary: 'Read this day’s entry',
    summary: 'Stop in the walking itinerary',
    chart: 'Back to walking distances',
    approximate: 'Approximate location along this part of the route.',
    photo: 'Photo from the diary entry',
    published: 'Posted',
    detail: 'View on OpenStreetMap',
    failed: 'The map could not load. Reload the page or open the walking itinerary below.',
    after: 'after',
    about: 'around',
    evening: 'evening',
    afternoon: 'afternoon',
    cluster: 'Zoom in on group',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    unlocated: 'The diary does not give the exact location.',
    blackSea: 'Black Sea'
  },
  tr: {
    day: 'Gün',
    before: 'Yolculuk öncesi',
    stops: 'Duraklar',
    story: 'Gönderiyi oku',
    diary: 'Günün yazısını oku',
    summary: 'Yürüyüş güzergâhındaki durak',
    chart: 'Mesafe grafiğine dön',
    approximate: 'Rotanın bu bölümündeki yaklaşık konum.',
    photo: 'Gönderiden fotoğraf',
    published: 'Yayımlanma',
    detail: 'OpenStreetMap’te göster',
    failed: 'Harita yüklenemedi. Sayfayı yenile veya aşağıdaki yürüyüş güzergâhını aç.',
    after: 'sonrası',
    about: 'yaklaşık',
    evening: 'akşam',
    afternoon: 'öğleden sonra',
    cluster: 'Grubu yakınlaştır',
    zoomIn: 'Yakınlaştır',
    zoomOut: 'Uzaklaştır',
    unlocated: 'Günlükte tam konum belirtilmemiş.',
    blackSea: 'Karadeniz'
  }
}[lang];
const $ = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat(lang, {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'});
const visitDate = day => dateFormat.format(Date.UTC(2017, 3, day));
const dayLabel = day => day ? copy.day + ' ' + day : copy.before;
const placeName = stop => typeof stop.name === 'string' ? stop.name : stop.name[lang];
const dailyPrefix = {cs:'den-', en:'day-', tr:'gun-'}[lang];
const prePage = {cs:'pred', en:'before', tr:'oncesi'}[lang];
const recapUrl = document.querySelector('.map-notes p a').href;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response.json();
}

function createAtlasLayer(map, region) {
  const atlas = L.layerGroup([], {attribution:'<a href="https://www.naturalearthdata.com/">Natural Earth</a>'});
  const pane = map.createPane('geography');
  pane.style.zIndex = '210';
  pane.style.pointerEvents = 'none';
  const options = {pane:'geography', interactive:false};
  L.geoJSON(region.land, {...options, color:'#a4a28d', weight:1, fillColor:'#f2ecda', fillOpacity:1}).addTo(atlas);
  const reliefPane = map.createPane('relief');
  reliefPane.style.zIndex = '215';
  reliefPane.style.pointerEvents = 'none';
  reliefPane.style.mixBlendMode = 'multiply';
  L.imageOverlay('map/relief.webp', [[29,0],[59,60]], {pane:'relief', opacity:0.46}).addTo(atlas);
  L.geoJSON(region.rivers, {...options,color:'#a2c6c5',weight:1,opacity:.8}).addTo(atlas);
  L.geoJSON(region.lakes, {...options,color:'#a7c7c7',weight:1,fillColor:'#bdd8d7',fillOpacity:1}).addTo(atlas);
  const roads = L.geoJSON(region.roads, {...options,color:'#ccaa79',weight:1.6,opacity:.75});
  const labels = L.layerGroup().addTo(atlas);
  const countries = new Intl.DisplayNames([lang], {type:'region'});
  const landLabels = [
    [49.92,15.2,'CZ'],[48.73,19.7,'SK'],[47.1,19.2,'HU'],[46.12,24.6,'RO'],
    [42.76,25.15,'BG'],[44,20.72,'RS'],[39.1,34.4,'TR'],[42.07,43.72,'GE'],
    [48.2,31.1,'UA'],[40.3,22,'GR'],[40,44.9,'AM'],[43.55,17.4,'BA'],[47.6,13.4,'AT']
  ];
  const cities = [[50.08,14.44,'Praha'],[48.21,16.37,'Wien'],[48.15,17.11,'Bratislava'],[44.43,26.1,'București'],[42.7,23.32,'Sofia'],[39.93,32.85,'Ankara'],[41.46,31.80,'Zonguldak'],[42.03,35.15,'Sinop'],[42.27,42.70,'Kutaisi'],[41.15,42.82,'Ardahan']];
  function label(lat, lon, name, style) {
    L.marker([lat,lon], {interactive:false, keyboard:false, icon:L.divIcon({
      className:'atlas-label '+style, html:element('span',name), iconSize:[0,0]
    }), pane:'shadowPane'}).addTo(labels);
  }
  function update() {
    const zoom = map.getZoom();
    if (zoom >= 7) roads.addTo(atlas);
    else atlas.removeLayer(roads);
    labels.clearLayers();
    if (zoom < 8) {
      landLabels.forEach(([lat,lon,cc]) => label(lat,lon,countries.of(cc),'country'));
      label(43.1,34.3,copy.blackSea,'sea');
    }
    if (zoom >= 6) cities.forEach(([lat,lon,name]) => label(lat,lon,name,'city'));
  }
  map.on('zoomend',update);
  update();
  return atlas;
}

// Mapy.com browser key for this project, restricted to pupitooo.github.io.
const mapyPublicKey = '7BzeRJyJgw2ifI2PieLrk4ZGIkoVAmFUg5taxMX0Ukw';

function addBasemapPicker(map, atlas) {
  const ui = {
    cs: {label:'Podklad', atlas:'Mapa výpravy', streets:'Ulice · OpenStreetMap', satellite:'Satelit · 2017', outdoor:'Turistická · Mapy.com', failed:'Podklad se nenačetl. Zobrazena je mapa výpravy.'},
    en: {label:'Basemap', atlas:'Journey map', streets:'Streets · OpenStreetMap', satellite:'Satellite · 2017', outdoor:'Outdoor · Mapy.com', failed:'The basemap could not load. Showing the journey map.'},
    tr: {label:'Altlık harita', atlas:'Yolculuk haritası', streets:'Sokaklar · OpenStreetMap', satellite:'Uydu · 2017', outdoor:'Doğa · Mapy.com', failed:'Altlık yüklenemedi. Yolculuk haritası gösteriliyor.'}
  }[lang];
  const wmts = 'https://tiles.maps.eox.at/wmts/1.0.0/';
  const layers = {
    atlas,
    streets: L.tileLayer(wmts+'osm_3857/default/g/{z}/{y}/{x}.jpg', {
      attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://maps.eox.at/">EOX</a> / <a href="https://github.com/mapserver/basemaps">MapServer</a>'
    }),
    satellite: L.tileLayer(wmts+'s2cloudless-2017_3857/default/g/{z}/{y}/{x}.jpg', {
      attribution:'<a href="https://cloudless.eox.at/">EOxCloudless</a> by <a href="https://maps.eox.at/">EOX</a> · Modified Copernicus Sentinel data 2017 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'
    })
  };
  if (mapyPublicKey) {
    const query = new URLSearchParams({apikey:mapyPublicKey, lang});
    layers.outdoor = L.tileLayer('https://api.mapy.com/v1/maptiles/outdoor/256/{z}/{x}/{y}?'+query, {
      attribution:'<a href="https://mapy.com/"><img class="mapy-logo" src="https://api.mapy.com/img/api/logo.svg" alt="Mapy.com"></a> <a href="https://api.mapy.com/copyright">© Seznam.cz a.s. and others</a>'
    });
  }

  const panel = element('div','','basemap-picker');
  const label = element('label',ui.label);
  const select = document.createElement('select');
  const status = element('small','');
  status.setAttribute('role','status');
  for (const id of Object.keys(layers)) select.add(new Option(ui[id],id));
  label.append(select);
  panel.append(label,status);
  L.DomEvent.disableClickPropagation(panel);
  L.DomEvent.disableScrollPropagation(panel);
  L.DomEvent.on(select,'keydown',L.DomEvent.stopPropagation);
  const control = L.control({position:'topright'});
  control.onAdd = () => panel;
  control.addTo(map);

  let active = atlas.addTo(map);
  function switchTo(id) {
    active.remove();
    active = layers[id];
    select.value = id;
    status.textContent = '';
    active.addTo(map);
  }
  select.onchange = () => switchTo(select.value);
  for (const layer of Object.values(layers)) {
    if (layer === atlas) continue;
    let loaded = 0;
    let errors = 0;
    layer.on('loading remove',() => { loaded = 0; errors = 0; });
    layer.on('tileload',() => { loaded++; });
    layer.on('tileerror',() => { errors++; });
    layer.on('load',() => {
      if (layer === active && errors && !loaded) {
        // Let Leaflet finish its tile-load callback before detaching the layer.
        queueMicrotask(() => {
          if (active !== layer) return;
          switchTo('atlas');
          status.textContent = ui.failed;
        });
      }
    });
  }
}

async function init() {
  const [{stops,posts,days},region] = await Promise.all([json('map/stops.json'), json('map/region.json')]);
  const map = L.map('map',{minZoom:3,maxZoom:13,zoomSnap:.25,zoomDelta:1,
    maxBounds:[[29,0],[59,60]],maxBoundsViscosity:1,zoomControl:false,scrollWheelZoom:false});
  L.control.zoom({zoomInTitle:copy.zoomIn, zoomOutTitle:copy.zoomOut}).addTo(map);
  const points = stops.map(s => s.point);
  const bounds = L.latLngBounds(points.filter(Boolean));
  const fit = () => map.fitBounds(bounds,{paddingTopLeft:[46,32],paddingBottomRight:[26,30],animate:false});
  fit();
  addBasemapPicker(map,createAtlasLayer(map,region));
  const route = L.polyline([], {color:'#a44029',weight:2.5,opacity:.85,dashArray:'5 5',interactive:false}).addTo(map);
  const clusters = L.markerClusterGroup({maxClusterRadius:32,showCoverageOnHover:false,animate:false,
    iconCreateFunction: group => {
      const count = group.getChildCount();
      const label = element('span',count);
      label.setAttribute('aria-label',copy.cluster+' ('+count+')');
      return L.divIcon({className:'map-cluster',html:label,iconSize:[32,32]});
    }
  }).addTo(map);
  const pin = L.divIcon({className:'route-pin',iconSize:[18,23],iconAnchor:[9,20]});
  const activePin = L.divIcon({className:'route-pin active-pin',iconSize:[23,29],iconAnchor:[12,26]});
  const markers = stops.map((s,i) => s.point && L.marker(s.point,{icon:pin,title:placeName(s),alt:placeName(s)})
    .on('click',() => openPin(i)));
  const selected = L.marker(points[0],{icon:activePin,interactive:false,keyboard:false,zIndexOffset:1000});
  const slider = $('slider');
  slider.max = stops.length-1;
  let horizon = -1;
  let overviewMode = true;
  const jump = $('jump');
  stops.forEach((s,i) => jump.add(new Option(dayLabel(s.day)+' · '+placeName(s),String(i))));
  function timeText(s) {
    if (!s.time) return '';
    return s.time.split(' ').map(word => copy[word] || word).join(' ');
  }
  function showPlace(i) {
    const s = stops[i];
    const name = placeName(s);
    jump.value = String(i);
    $('intro').hidden = true;
    const card = $('detail');
    card.hidden = false;
    $('card').scrollTop = 0;
    card.replaceChildren(element('p',dayLabel(s.day),'eyebrow'),element('h2',name));
    const dateTime = [s.day ? visitDate(s.day) : '',timeText(s)].filter(Boolean).join(' · ');
    if (dateTime) card.append(element('p',dateTime));
    if (s.approx) card.append(element('small',copy.approximate));
    selected.remove().unbindTooltip();
    if (s.point) {
      selected.setLatLng(s.point).bindTooltip(name,{permanent:true,direction:'top',offset:[0,-24]}).addTo(map);
    } else {
      card.append(element('small',copy.unlocated));
    }
    const id = s.post || days[s.day];
    const post = posts[id];
    if (post) {
      const page = post.day ? dailyPrefix+String(post.day).padStart(2,'0') : prePage;
      const link = element('a',(s.post ? copy.story : copy.diary)+' →');
      link.href = page+'.html#'+id;
      if (post.photo) {
        const image = new Image();
        image.className = 'story-photo';
        image.alt = copy.photo;
        image.referrerPolicy = 'no-referrer';
        image.onerror = () => image.remove();
        image.src = post.photo;
        card.append(image,element('small',copy.photo));
      }
      if (post.text[lang]) card.append(element('p',post.text[lang]));
      card.append(link);
      if (post.published) {
        const [date,clock] = post.published.split('T');
        card.append(element('small',copy.published+' '+dateFormat.format(new Date(date+'T12:00:00Z'))+' · '+clock));
      }
    }
    if (s.itinerary) {
      const source = element('a',copy.summary, 'source');
      source.href = recapUrl;
      const line = element('div','');
      line.append(source);
      card.append(line);
    }
    if (!s.point) return;
    const osm = element('a',copy.detail+' ↗','source');
    osm.href = 'https://www.openstreetmap.org/?mlat='+s.point[0]+'&mlon='+s.point[1]+'#map=14/'+s.point.join('/');
    const footer = element('div','');
    const mapy = element('a','Mapy.com ↗','source');
    const [lat,lon] = s.point;
    mapy.href = 'https://mapy.com/fnc/v1/showmap?mapset=outdoor&center='+lon+','+lat+'&zoom=14&marker=true';
    footer.append(osm,' · ',mapy);
    card.append(footer);
  }

  function setHorizon(i) {
    if (i > horizon) clusters.addLayers(markers.slice(horizon+1,i+1).filter(Boolean));
    if (i < horizon) clusters.removeLayers(markers.slice(i+1,horizon+1).filter(Boolean));
    horizon = i;
    route.setLatLngs(points.slice(0,i+1).filter(Boolean));
    slider.value = i;
    const label = dayLabel(stops[i].day)+' · '+placeName(stops[i]);
    slider.setAttribute('aria-valuetext',label);
    $('position').textContent = overviewMode ? copy.stops+' · '+stops.length : label;
    $('previous').disabled = i === 0;
    $('next').disabled = i === stops.length-1;
  }
  function openPin(i) {
    go(i);
    selected.closeTooltip();
    const card = $('detail');
    const popup = element('div','','pin-popup');
    popup.append(element('strong',placeName(stops[i])), element('small',dayLabel(stops[i].day)));
    popup.append(card.querySelector('a').cloneNode(true));
    L.popup({offset:[0,-22],maxWidth:215}).setLatLng(points[i]).setContent(popup).openOn(map);
  }
  function go(i) {
    map.closePopup();
    overviewMode = false;
    setHorizon(i);
    if (points[i]) {
      map.setView(points[i],Math.max(map.getZoom(),9),{animate:false});
    } else {
      const before = points.slice(0,i).filter(Boolean).pop();
      const after = points.slice(i+1).find(Boolean);
      map.fitBounds([before,after],{padding:[30,30],maxZoom:9,animate:false});
    }
    showPlace(i);
  }
  function overview() {
    map.closePopup();
    overviewMode = true;
    selected.remove();
    setHorizon(stops.length-1);
    fit();
    $('intro').hidden = false;
    $('detail').hidden = true;
    jump.value = '';
  }
  slider.oninput = () => go(Number(slider.value));
  $('previous').onclick = () => go(horizon-1);
  $('next').onclick = () => go(horizon+1);
  $('start').onclick = () => go(0);
  $('overview').onclick = overview;
  jump.onchange = () => jump.value === '' ? overview() : go(Number(jump.value));
  const initialDay = new URLSearchParams(location.search).get('day');
  const available = stops.filter(stop => String(stop.day) === initialDay && stop.point);
  const firstOnDay = available.find(stop => stop.post) || available[0];
  function showLinkedStop() {
    const target = new URLSearchParams(location.hash.slice(1));
    const index = stops.findIndex(stop => stop.point && String(stop.day) === target.get('day') && stop.name === target.get('stop'));
    if (index < 0) return false;
    go(index);
    const back = element('a', '← ' + copy.chart);
    back.href = '#kilometry';
    const footer = element('div', '');
    footer.append(back);
    $('detail').append(footer);
    $('map').focus({preventScroll: true});
    $('map').scrollIntoView({block: 'start'});
    return true;
  }
  window.addEventListener('hashchange', showLinkedStop);
  document.addEventListener('click', event => {
    const link = event.target.closest('.walking-map-link');
    if (link && link.hash === location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) showLinkedStop();
  });
  if (!showLinkedStop()) {
    if (firstOnDay) go(stops.indexOf(firstOnDay));
    else overview();
  }
  document.dispatchEvent(new CustomEvent('journey-map-ready', {detail: stops}));
}

init().catch(error => {
  console.error(error);
  $('map').textContent = copy.failed;
  for (const id of ['overview','start','previous','next','slider','jump']) $(id).disabled = true;
});
