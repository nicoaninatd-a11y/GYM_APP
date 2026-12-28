'use strict';
/* Centros deportivos cercanos. Opcional: solo pide la ubicación cuando la persona toca el botón.
   La ubicación se usa redondeada (unos 100 m), no se guarda y no llega a la planilla. Datos y mapa: OpenStreetMap. */
const Places = (() => {
  // habilidad: [cómo se busca, etiqueta en OpenStreetMap, palabras en el nombre del lugar, búsqueda en Google Maps]
  const KINDS = [
    [/nata|swim|pisci|acua/, 'swimming', 'nataci|piscina|swim|acuatic', 'piscina natación'],
    [/kick|muay|mma/, 'kickboxing|muay_thai|mixed_martial_arts|martial_arts', 'kick|muay|mma', 'kickboxing'],
    [/cross/, 'crossfit', 'cross ?fit|cross ?training', 'crossfit'],
    [/box/, 'boxing', 'box', 'gimnasio de boxeo'], [/escal|climb|boulder/, 'climbing|bouldering', 'escalad|climb|boulder', 'escalada indoor'],
    [/basq|bask|balonc/, 'basketball', 'basket|b.squet', 'cancha de básquetbol'], [/futbol|soccer|futsal/, 'soccer|futsal', 'f.tbol|futsal', 'cancha de fútbol'],
    [/padel/, 'padel|paddle_tennis', 'p.del', 'cancha de pádel'], [/tenis|tennis/, 'tennis', 'tenis|tennis', 'cancha de tenis'], [/vole|volley/, 'volleyball|beachvolleyball', 'vole|volley', 'cancha de vóleibol'],
    [/yoga/, 'yoga', 'yoga', 'yoga'], [/pilates/, 'pilates', 'pilates', 'pilates'], [/judo|karate|jiu|taek|marcial|martial|aikido/, 'judo|karate|jiu-?jitsu|taekwondo|martial_arts|aikido', 'judo|karate|jiu|taekwondo|marcial', 'artes marciales'],
    [/patin|skat/, 'skateboard|roller_skating|ice_skating', 'skate|patin', 'pista de patinaje'], [/atlet|correr|running|trote/, 'athletics|running', 'atletismo|estadio', 'pista atlética'], [/gim|gym|pesas|fitness|muscul|hiit|funcional|calis/, 'fitness', 'gym|gimnasio|fitness', 'gimnasio'],
  ];
  const kind = name => { const n = norm(name), k = KINDS.find(k => k[0].test(n)); if (k) return { tag: k[1], word: k[2], g: k[3], gym: k[1] === 'fitness' }; const w = n.replace(/[^a-z0-9 ]/g, '').trim(); return { tag: w.replace(/ /g, '_') || 'x', word: w || 'x', g: name }; };
  let pos = null, sid = '', list = [], map = null, layer = null, seq = 0, state = '', timer = null; // pos vive solo en memoria
  const km = () => Math.min(30, Math.max(1, S.cfg.km || 5)), sport = () => S.skills.find(s => s.id === sid) || S.skills[0];
  const dist = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const far = d => d < 1 ? `${Math.round(d * 100) * 10} m` : `${nf(Math.round(d * 10) / 10)} km`;
  const gmaps = () => { const q = encodeURIComponent(LANG === 'en' ? sport().name : kind(sport().name).g); return pos ? `https://www.google.com/maps/search/${q}/@${pos.lat},${pos.lon},${Math.round(15 - Math.log2(km()))}z` : `https://www.google.com/maps/search/?api=1&query=${q}`; };
  const TYPE = { sports_centre: 'Centro deportivo', fitness_centre: 'Gimnasio', swimming_pool: 'Piscina', pitch: 'Cancha', stadium: 'Estadio', dance: 'Estudio', sports_hall: 'Centro deportivo', ice_rink: 'Pista', track: 'Pista' };

  function read(j) {
    const seen = [], s = (v, n = 120) => typeof v === 'string' ? v.slice(0, n) : '';
    for (const e of Array.isArray(j?.elements) ? j.elements : []) {
      const lat = Number(e.lat ?? e.center?.lat), lon = Number(e.lon ?? e.center?.lon), t = e.tags || {}; if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
      if (/^(private|no)$/.test(t.access)) continue; if (t.leisure === 'swimming_pool' && !t.name && !/^(yes|public|customers|permissive)$/.test(t.access)) continue; // piscinas de casas
      const p = { lat, lon, name: s(t.name), type: TYPE[t.leisure] || 'Lugar', addr: [s(t['addr:street']), s(t['addr:housenumber'], 12)].filter(Boolean).join(' '), hours: s(t.opening_hours, 80), web: /^https:\/\/[^\s"<>]+$/.test(t.website || t['contact:website'] || '') ? s(t.website || t['contact:website'], 300) : '', d: dist(pos, { lat, lon }) };
      if (p.d > km() * 1.05 || seen.some(q => norm(q.name) === norm(p.name) && dist(q, p) < .15)) continue; seen.push(p);
    }
    return seen.sort((a, b) => (!a.name - !b.name) || a.d - b.d).slice(0, 40);
  }
  async function search() {
    if (!pos) return paint(); const n = ++seq, k = kind(sport().name), ar = `(around:${km() * 1000},${pos.lat},${pos.lon})`; state = T('Buscando…'); list = []; paint();
    if (DEMO) { list = [['Club Ejemplo Norte', .8, 'Centro deportivo'], ['Gimnasio Inventado', 2.4, 'Gimnasio'], ['Polideportivo de Prueba', 4.6, 'Centro deportivo']].map(([name, d, type], i) => ({ name, d, type, addr: '', hours: '', web: '', lat: pos.lat + d / 111, lon: pos.lon })).filter(p => p.d <= km()); state = ''; return paint(); }
    const q = `[out:json][timeout:25];(nwr["sport"~"${k.tag}",i]${ar};nwr["leisure"~"^(sports_centre|fitness_centre|sports_hall|swimming_pool)$"]["name"~"${k.word}",i]${ar};${k.gym ? `nwr["leisure"="fitness_centre"]${ar};` : ''});out center tags 200;`;
    try {
      const r = await fetch(CONFIG.lugaresUrl, { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout?.(30000) }); if (n !== seq) return;
      if (!r.ok) throw Error(r.status === 429 || r.status === 504 ? T('El mapa gratuito está ocupado. Intenta en un minuto o usa Google Maps.') : T('No se pudo buscar. Usa Google Maps.'));
      list = read(await r.json()); state = list.length ? '' : T('No aparece ninguno en este radio. Amplíalo o busca en Google Maps, que suele tener más lugares.');
    } catch (e) { if (n !== seq) return; state = navigator.onLine === false ? T('Sin conexión.') : e.name === 'Error' ? e.message : T('No se pudo buscar. Usa Google Maps.'); }
    paint();
  }
  function rows() {
    return `${state ? `<p class="empty">${esc(state)}</p>` : ''}${pos ? `<div class="btns"><a class="btn" target="_blank" rel="noopener" href="${esc(gmaps())}">«Buscar en Google Maps»</a></div>` : ''}<ul class="list">${list.map((p, i) => `<li id="pl-${i}"><button class="go" data-a="nearShow" data-i="${i}"><b>${esc(p.name || T(p.type) + ' ' + T('sin nombre'))}</b><small>${esc([T(p.type), p.addr, p.hours].filter(Boolean).join(' · '))}</small></button><span class="val">${far(p.d)}</span><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}">«Ir»</a></li>`).join('')}</ul>${list.length ? `<p class="mut" style="margin-top:10px">${DEMO ? '«Lugares inventados para la vista de prueba.»' : '«Llama o revisa antes de ir: el mapa lo mantienen voluntarios y puede estar desactualizado.»'}</p>` : ''}`;
  }
  async function paint() {
    const b = $('#pl-list'); if (!b) return; b.innerHTML = rows(); const m = $('#pl-map'); m.hidden = !pos || DEMO; if (m.hidden) return;
    try { await lib(); } catch { m.hidden = true; return; } if (!m.isConnected) return;
    if (!map || map.getContainer() !== m) { map?.remove(); map = L.map(m, { zoomAnimation: false }).setView([pos.lat, pos.lon], 12); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map); map.attributionControl.setPrefix(false); layer = L.layerGroup().addTo(map); }
    layer.clearLayers(); L.circle([pos.lat, pos.lon], { radius: km() * 1000, color: '#161616', weight: 1.5, fillOpacity: .04 }).addTo(layer); L.circleMarker([pos.lat, pos.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#1552b5', fillOpacity: 1 }).addTo(layer);
    list.forEach((p, i) => L.circleMarker([p.lat, p.lon], { radius: 9, color: '#fff', weight: 2, fillColor: '#c4161c', fillOpacity: 1 }).on('click', () => pickRow(i)).addTo(layer)); map.invalidateSize(); map.fitBounds(L.latLng(pos.lat, pos.lon).toBounds(km() * 2000));
  }
  let libP = null;
  const lib = () => libP ||= new Promise((ok, no) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'vendor/leaflet.css'; const s = document.createElement('script'); s.src = 'vendor/leaflet.js'; s.onload = ok; s.onerror = () => { libP = null; no(); }; document.head.append(c, s); });
  function pickRow(i) { document.querySelectorAll('#pl-list li').forEach((l, j) => l.classList.toggle('sel', i === j)); $('#pl-' + i)?.scrollIntoView({ block: 'center' }); }
  const round = v => Math.round(v * 1000) / 1000;
  function open(id) {
    if (id) sid = id; else sid ||= ([...S.skills].sort((a, b) => ST.indexOf(a.state) - ST.indexOf(b.state))[0] || {}).id;
    if (!S.skills.length) return toast(T('Primero agrega una habilidad'));
    sheet(T('Dónde practicar'), `<label class="f">«Habilidad»<select id="pl-sport">${S.skills.map(s => `<option value="${s.id}" ${s.id === sport().id ? 'selected' : ''}>${esc(T(s.name))}</option>`).join('')}</select></label>
    <label class="f">«Radio»: <span id="pl-km">${km()}</span> km<input type="range" id="pl-r" min="1" max="30" step="1" value="${km()}"></label>
    <div class="btns" style="margin-top:0"><button class="btn pri wide" data-a="nearMe">«Usar mi ubicación»</button></div>
    <form class="srch" data-form="near" style="margin-top:10px"><input class="in" id="pl-q" required placeholder="«O escribe una comuna o dirección»" aria-label="«Comuna o dirección»"><button class="btn">«Buscar»</button></form>
    <p class="mut" style="margin:10px 0">«Es opcional. Tu ubicación se usa solo para esta búsqueda: se envía redondeada a OpenStreetMap, no se guarda y no va a tu planilla.»</p>
    <div id="pl-map" class="map" hidden></div><div id="pl-list">${pos ? '' : `<div class="btns"><a class="btn" id="pl-g" target="_blank" rel="noopener" href="${esc(gmaps())}">«Buscar en Google Maps»</a></div>`}</div>`, id ? () => sheetSkill(id) : null);
    if (pos) search();
  }
  Object.assign(A, {
    near: (_, d) => open(d.id),
    nearShow: (_, d) => { const p = list[+d.i]; pickRow(+d.i); if (map && !DEMO) { map.setView([p.lat, p.lon], 16); $('#pl-map').scrollIntoView({ block: 'center' }); } },
    nearMe: () => {
      if (DEMO) { pos = { lat: -33.437, lon: -70.65 }; return search(); }
      if (!navigator.geolocation) return toast(T('Este equipo no permite usar la ubicación. Escribe una comuna.'));
      state = T('Buscando tu ubicación…'); list = []; const b = $('#pl-list'); b.innerHTML = `<p class="empty">${esc(state)}</p>`;
      navigator.geolocation.getCurrentPosition(p => { pos = { lat: round(p.coords.latitude), lon: round(p.coords.longitude) }; search(); }, e => { state = e.code === 1 ? T('No diste permiso para usar la ubicación. Puedes escribir una comuna.') : T('No se pudo obtener tu ubicación. Escribe una comuna.'); if (pos) search(); else if ($('#pl-list')) $('#pl-list').innerHTML = `<p class="empty">${esc(state)}</p>`; }, { timeout: 15000, maximumAge: 3e5 });
    },
  });
  FORMS.near = async f => { // una consulta por envío, sin autocompletar: así lo pide OpenStreetMap
    const q = $('#pl-q').value.trim(), b = f.querySelector('button'); if (!q) return; if (DEMO) return A.nearMe();
    b.disabled = true;
    try { const r = await fetch(`${CONFIG.direccionesUrl}?format=jsonv2&limit=1&accept-language=${LANG}&q=${encodeURIComponent(q.slice(0, 200))}`, { signal: AbortSignal.timeout?.(15000) }), j = await r.json(), lat = Number(j?.[0]?.lat), lon = Number(j?.[0]?.lon); if (!j?.[0] || !Number.isFinite(lat) || !Number.isFinite(lon)) toast(T('No encontré ese lugar. Agrega la ciudad o el país.')); else { pos = { lat: round(lat), lon: round(lon) }; search(); } }
    catch { toast(T('No se pudo buscar esa dirección. Intenta de nuevo.')); }
    setTimeout(() => b.disabled = false, 1200);
  };
  document.addEventListener('input', e => { if (e.target.id === 'pl-r') $('#pl-km').textContent = e.target.value; });
  document.addEventListener('change', e => {
    if (e.target.id === 'pl-r') { S.cfg.km = +e.target.value; save(); clearTimeout(timer); timer = setTimeout(search, 400); }
    else if (e.target.id === 'pl-sport') { sid = e.target.value; const g = $('#pl-g'); if (g) g.href = gmaps(); if (pos) search(); }
  });
  return { kind, read, at: p => { pos = p; } };
})();
draw();
