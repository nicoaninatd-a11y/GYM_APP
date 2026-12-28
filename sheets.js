'use strict';
/* Cuenta con Google y planilla propia de cada persona.
   Permiso pedido: nombre, correo y drive.file, que solo deja ver los archivos que creó esta app.
   El pase de Google dura cerca de una hora y vive en esta pestaña; nunca se guarda en la planilla ni en el repositorio. */

// ---------- Limpieza: nada que venga de afuera (respaldo o planilla) entra sin pasar por aquí ----------
// Resultado de una asesoría, venga de la IA, de la planilla o de un respaldo
function cleanRes(j) {
  const t = (v, n = 300) => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : '', ar = v => Array.isArray(v) ? v : [], nn = (v, m) => Math.min(m, Math.max(0, Math.round(Number(v)) || 0));
  return {
    resumen: t(j?.resumen, 2000), plan: t(j?.plan, 60), avisos: ar(j?.avisos).map(x => t(x, 500)).filter(Boolean).slice(0, 10), fuentes: ar(j?.fuentes).map(f => ({ n: t(f?.n), q: t(f?.q, 500) })).filter(f => f.n).slice(0, 30),
    rutinas: ar(j?.rutinas).slice(0, 10).map(q => ({ id: /^[\w-]{1,40}$/.test(q?.id) ? q.id : '', name: t(q?.name, 60) || T('Rutina'), why: t(q?.why, 800), items: ar(q?.items).slice(0, 25).map(e => ({ name: t(e?.name, 100).trim(), block: t(e?.block, 40) || 'Sesión', cat: Object.hasOwn(CATS, e?.cat) ? e.cat : 'Peso', series: t(e?.series, 20), reps: t(e?.reps, 20), kg: num(e?.kg) > 0 && num(e.kg) < 500 ? String(num(e.kg)) : '', rest: nn(e?.rest, 600), mins: nn(e?.mins, 240), note: t(e?.note, 500) })).filter(e => e.name) })).filter(q => q.items.length),
  };
}
const clean = (() => {
  const id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : null;
  const str = (v, n = 300) => v == null ? '' : String(v).slice(0, n);
  const n = (v, max = 1e6) => { const x = Number(v); return Number.isFinite(x) && x >= 0 && x <= max ? x : 0; };
  const date = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(day(v)) ? v : null;
  const arr = v => Array.isArray(v) ? v : [];
  const cat = v => Object.hasOwn(CATS, v) ? v : 'Solo logro';
  const videos = v => arr(v).filter(x => x && /^[\w-]{11}$/.test(x.id)).map(x => ({ id: x.id, title: str(x.title), ch: str(x.ch), ...(date(x.at) ? { at: x.at } : {}) }));
  const keep = l => l.filter(Boolean);
  return b => {
    const ex = {};
    for (const e of Object.values(b.ex || {})) if (e && id(e.id)) ex[e.id] = { id: e.id, name: str(e.name) || T('Sin nombre'), cat: cat(e.cat), alt: str(e.alt), notes: str(e.notes, 2000), videos: videos(e.videos) };
    return {
      v: 1, start: date(b.start) || SEED.inicio, weeks: Math.min(52, Math.max(1, Math.round(n(b.weeks)) || SEED.semanas)), ex,
      routines: keep(arr(b.routines).map(r => r && id(r.id) && { id: r.id, name: str(r.name) || T('Sin nombre'), color: Math.round(n(r.color, 99)), items: keep(arr(r.items).map(i => i && id(i.id) && ex[i.ex] && { id: i.id, ex: i.ex, block: str(i.block), series: str(i.series), reps: str(i.reps), kg: str(i.kg), rest: n(i.rest), mins: n(i.mins) })) })),
      logs: keep(arr(b.logs).map(l => l && id(l.id) && date(l.date) && {
        id: l.id, rid: id(l.rid) || '', rname: str(l.rname), day: id(l.day) || '', date: l.date, end: n(l.end, 1e14), min: n(l.min),
        entries: keep(arr(l.entries).map(e => {
          if (!e || !id(e.ex)) return null;
          const o = { item: id(e.item) || '', ex: e.ex, block: str(e.block), cat: cat(e.cat), done: !!e.done };
          if (e.note) o.note = str(e.note, 2000);
          if (o.cat === 'Peso') o.sets = arr(e.sets).map(s => ({ w: n(s?.w), r: n(s?.r) }));
          if (o.cat === 'Reps') o.sets = arr(e.sets).map(s => ({ r: n(s?.r) }));
          if (n(e.min)) o.min = n(e.min); if (n(e.km)) o.km = n(e.km);
          return o;
        }))
      })),
      skills: keep(arr(b.skills).map(k => { // lo opcional solo se escribe si existe, para que lo guardado antes siga igual
        if (!k || !id(k.id)) return null;
        const opts = keep(arr(k.opts).map(o => o && id(o.id) && { id: o.id, name: str(o.name, 100) || T('Sin nombre'), videos: videos(o.videos), links: arr(o.links).filter(u => typeof u === 'string' && /^https:\/\/[^\s"'<>]{3,1000}$/.test(u)), moves: arr(o.moves).map(x => str(x, 80)).filter(Boolean), note: str(o.note, 2000) }));
        const wd = keep(arr(k.wd).map(w => w && Number.isInteger(w.d) && w.d >= 0 && w.d < 7 && { d: w.d, o: opts.some(o => o.id === w.o) ? w.o : '' })).filter((w, i, l) => l.findIndex(x => x.d === w.d) === i), plan = k.plan === '*' ? '*' : id(k.plan);
        return { id: k.id, name: str(k.name) || T('Sin nombre'), state: ST.includes(k.state) ? k.state : 'Inactivo', unit: ['m', 'km'].includes(k.unit) ? k.unit : '', videos: videos(k.videos), ...(typeof k.reps === 'boolean' ? { reps: k.reps } : {}), ...(opts.length ? { opts } : {}), ...(plan ? { plan } : {}), ...(wd.length ? { wd } : {}) };
      })),
      profile: b.profile && typeof b.profile === 'object' ? (p => ({ name: str(p.name, 80), born: Math.round(n(p.born, 2100)), height: n(p.height, 260), build: str(p.build, 40), sex: str(p.sex, 40), goal: str(p.goal, 80), level: str(p.level, 40), days: Math.min(7, Math.round(n(p.days))), limits: str(p.limits, 1000) }))(b.profile) : null,
      body: keep(arr(b.body).map(x => x && id(x.id) && date(x.date) && n(x.kg, 500) && { id: x.id, date: x.date, kg: n(x.kg, 500) })),
      src: keep(arr(b.src).map(x => x && id(x.id) && ['web', 'yt', 'file'].includes(x.type) && (x.type === 'file' || /^https:\/\//.test(x.url)) && { id: x.id, type: x.type, title: str(x.title), url: x.type === 'file' ? '' : str(x.url, 1000), on: !!x.on, drive: x.type === 'file' && /^[\w-]{1,100}$/.test(x.drive) ? x.drive : '', pick: x.type === 'file' && !!x.pick })),
      plans: keep(arr(b.plans).map(p => p && id(p.id) && { id: p.id, name: str(p.name, 60) || T('Sin nombre'), days: keep(arr(p.days).map(d => d && id(d.id) && id(d.rid) && { id: d.id, rid: d.rid, label: str(d.label, 60) })) })), plan: id(b.plan) || '',
      adv: keep(arr(b.adv).map(a => a && id(a.id) && date(a.date) && { id: a.id, name: str(a.name, 80) || T('Asesoría'), date: a.date, on: str(a.on, 80), drive: /^[\w-]{1,100}$/.test(a.drive) ? a.drive : '', r: cleanRes(a.r) })),
      cfg: (c => ({ sound: c.sound !== false, auto: c.auto !== false, awake: c.awake !== false, renew: c.renew !== false, bar: n(c.bar ?? 20, 100), km: Math.min(30, Math.round(n(c.km))) || 5 }))(b.cfg || {}),
      presets: keep(arr(b.presets).map(x => x && id(x.id) && { id: x.id, name: str(x.name, 60) || T('Asesoría'), ask: str(x.ask, 2000), src: arr(x.src).filter(id), only: !!x.only, marks: !!x.marks, priv: ['min', 'aprox', 'full'].includes(x.priv) ? x.priv : 'min' })),
      sk: keep(arr(b.sk).map(s => {
        if (!s || !id(s.id) || !id(s.skill) || !date(s.date)) return null;
        const reps = arr(s.reps).map(x => ({ n: str(x?.n, 80), r: Math.round(n(x?.r)) })).filter(x => x.n && x.r);
        return { id: s.id, skill: s.skill, date: s.date, min: n(s.min), dist: n(s.dist), rpe: Math.min(10, Math.round(n(s.rpe))), note: str(s.note, 2000), ...(id(s.opt) ? { opt: s.opt, on: str(s.on, 100) } : {}), ...(reps.length ? { reps } : {}), ...(id(s.plan) ? { plan: s.plan } : {}) };
      })),
    };
  };
})();

// ---------- Unir dos equipos ----------
const hash = o => { const s = JSON.stringify(o); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = a * 33 ^ c; b = b * 31 ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const LISTS = ['routines', 'logs', 'skills', 'sk', 'body', 'src', 'presets', 'plans', 'adv'];
const metaOf = p => hash([p.start, p.weeks, p.profile, p.plan, p.cfg]);
function baseOf(p) { // huella de cada elemento en la última sincronización
  const o = { ex: {}, meta: metaOf(p) };
  for (const e of Object.values(p.ex)) o.ex[e.id] = hash(e);
  for (const k of LISTS) { o[k] = {}; for (const x of p[k]) o[k][x.id] = hash(x); }
  return o;
}
/* Se queda con lo que cambió desde la última sincronización, elemento por elemento.
   Si ambos equipos cambiaron lo mismo, gana este. Si nunca se sincronizó, gana la planilla y se suman las diferencias. */
function merge(loc, rem, base) {
  const pick = (L, M, B) => {
    const out = {}, first = !B; B ||= {};
    for (const id of new Set([...Object.keys(M), ...Object.keys(L)])) {
      const l = L[id], r = M[id], b = B[id];
      if (l && r) out[id] = first || hash(l) === b ? r : l;
      else if (r) { if (first || b === undefined || hash(r) !== b) out[id] = r; } // si no, se borró aquí
      else if (first || b === undefined || hash(l) !== b) out[id] = l;            // si no, se borró allá
    }
    return out;
  };
  const by = a => Object.fromEntries(a.map(x => [x.id, x])), o = { v: 1 };
  const metaL = base && metaOf(loc) !== base.meta; o.start = (metaL ? loc : rem).start; o.weeks = (metaL ? loc : rem).weeks; o.profile = (metaL ? loc : rem).profile || loc.profile; o.plan = (metaL ? loc : rem).plan; o.cfg = (metaL ? loc : rem).cfg;
  o.ex = pick(loc.ex, rem.ex, base?.ex);
  for (const k of LISTS) o[k] = Object.values(pick(by(loc[k]), by(rem[k]), base?.[k]));
  // Ejercicios aún en uso no se pierden, y dos con el mismo nombre se vuelven uno
  const used = new Set([...o.routines.flatMap(r => r.items.map(i => i.ex)), ...o.logs.flatMap(l => l.entries.map(e => e.ex))]);
  for (const id of used) if (!o.ex[id]) { const e = loc.ex[id] || rem.ex[id]; if (e) o.ex[id] = e; }
  const seen = {}, to = {};
  for (const e of Object.values(o.ex)) {
    const k = norm(e.name), f = seen[k]; if (!f) { seen[k] = e; continue; }
    to[e.id] = f.id; o.ex[f.id] = seen[k] = { ...f, videos: f.videos.concat(e.videos.filter(v => !f.videos.some(w => w.id === v.id))) }; delete o.ex[e.id];
  }
  const re = x => to[x.ex] ? { ...x, ex: to[x.ex] } : x;
  o.routines = o.routines.map(r => ({ ...r, items: r.items.map(re) })); o.logs = o.logs.map(l => ({ ...l, entries: l.entries.map(re) }));
  o.plans = o.plans.map(p => ({ ...p, days: p.days.filter(d => o.routines.some(r => r.id === d.rid)) }));
  return clean(o);
}

// ---------- Hojas legibles ----------
function tablas() {
  const v = x => x.videos.map(y => 'https://youtu.be/' + y.id).join(' ');
  const tut = (x, cat) => x.videos.map(y => [x.name, x.notes || '', 'https://youtu.be/' + y.id, y.title, y.ch, cat, y.at ? y.at.split('-').reverse().join('/') : '']);
  const p = S.profile || {};
  return {
    'APP Perfil': [[T('Dato'), T('Valor')], [T('Nombre'), p.name || ''], [T('Año de nacimiento'), p.born || ''], [T('Altura (cm)'), p.height || ''], [T('Contextura'), p.build || ''], [T('Sexo'), p.sex || ''], [T('Objetivo'), p.goal || ''], [T('Nivel'), p.level || ''], [T('Días por semana'), p.days || ''], [T('Lesiones o límites'), p.limits || ''], ['', ''], [T('Fecha'), T('Peso corporal (kg)')], ...[...S.body].sort((a, b) => a.date.localeCompare(b.date)).map(b => [b.date.split('-').reverse().join('/'), b.kg])],
    'APP Registro': registro(true),
    'APP Fuentes': [[T('Fuente'), T('Tipo'), T('Enlace')], ...S.src.map(x => [x.title, { web: T('Sitio web'), yt: 'YouTube', file: T('Archivo') }[x.type], x.url || (x.drive ? 'https://drive.google.com/file/d/' + x.drive : T('Solo en un equipo'))])],
    'APP Asesorías': [[T('Asesoría'), T('Qué pide'), T('Fuentes'), T('Solo esas fuentes'), T('Incluye marcas'), T('Privacidad')], ...S.presets.map(p => [p.name, p.ask, p.src.map(i => S.src.find(x => x.id === i)?.title).filter(Boolean).join('; '), p.only ? T('Sí') : T('No'), p.marks ? T('Sí') : T('No'), { min: T('Protegida'), aprox: T('Aproximada'), full: T('Completa') }[p.priv]])],
    'APP Planes': [[T('Plan'), T('En uso'), T('Orden'), T('Día'), T('Rutina')], ...S.plans.flatMap(p => p.days.map((d, i) => [p.name, p.id === S.plan ? T('Sí') : T('No'), i + 1, dayName(d), R(d.rid)?.name || '']))],
    'APP Asesorías guardadas': [[T('Fecha'), T('Nombre'), T('Sobre'), T('Resumen'), 'PDF'], ...S.adv.map(a => [a.date.split('-').reverse().join('/'), a.name, a.on, a.r.resumen, a.drive ? 'https://drive.google.com/file/d/' + a.drive : ''])],
    'APP Rutinas': [[T('Día'), T('Bloque'), T('Ejercicio'), T('Categoría'), T('Series'), 'Reps', T('Peso (kg)'), T('Descanso (seg)'), T('Tiempo (min)'), T('Alternativa'), T('Descripción')],
    ...S.routines.flatMap(r => r.items.map(i => { const x = E(i.ex); return [r.name, i.block, x.name, x.cat, i.series, i.reps, i.kg, i.rest || '', i.mins || '', x.alt, x.notes]; }))],
    'APP Ejercicios': [[T('Ejercicio'), T('Categoría'), T('Alternativas'), T('Descripción'), T('Videos')], ...Object.values(S.ex).map(x => [x.name, x.cat, x.alt, x.notes, v(x)])],
    'APP Ejercicios guardados': [[T('Ejercicio'), T('Descripción'), T('Enlace'), T('Video'), T('Canal'), T('Categoría'), T('Guardado el')], ...Object.values(S.ex).flatMap(x => tut(x, x.cat)), ...S.skills.flatMap(k => [...tut(k, T('Habilidad')), ...(k.opts || []).flatMap(o => tut({ ...o, notes: o.note }, k.name))])],
    'APP Habilidades': [[T('Fecha'), T('Semana'), T('Habilidad'), T('Entrenamiento'), T('Minutos'), T('Distancia'), T('Unidad'), T('Repeticiones'), T('Esfuerzo'), T('Nota'), T('Plan')], ...[...S.sk].sort((a, b) => a.date.localeCompare(b.date)).map(s => { const k = S.skills.find(k => k.id === s.skill) || { name: '', unit: '' }; return [s.date.split('-').reverse().join('/'), weekOf(s.date), k.name, s.opt ? k.opts?.find(o => o.id === s.opt)?.name || s.on : '', s.min || '', s.dist || '', s.dist ? k.unit : '', (s.reps || []).map(x => `${x.n}: ${x.r}`).join(', '), s.rpe || '', s.note, S.plans.find(p => p.id === s.plan)?.name || '']; })],
    'APP Entrenamientos': [[T('Habilidad'), T('Entrenamiento'), T('Enlaces'), T('Ejercicios'), T('Descripción'), T('Plan'), T('Días')], ...S.skills.flatMap(k => { const pl = k.plan === '*' ? T('El que esté en uso') : S.plans.find(p => p.id === k.plan)?.name || '', ds = o => pl ? (k.wd || []).filter(w => w.o === o).map(w => wdName(w.d)).join(', ') : ''; return [...(k.opts || []).map(o => [k.name, o.name, [...o.videos.map(y => 'https://youtu.be/' + y.id), ...o.links].join(' '), o.moves.join(', '), o.note, ds(o.id) && pl, ds(o.id)]), ...(ds('') ? [[k.name, T('Sesión libre'), '', '', '', pl, ds('')]] : [])]; })],
  };
}

/* Cada plan tiene su propia planilla: el título es el nombre del plan y adentro va una tabla por rutina, una debajo de otra.
   Es una copia para leer, imprimir o compartir: la app nunca la lee de vuelta. */
const PCOLS = 11;
function planTablas(p) {
  const n = v => v !== '' && !isNaN(v) ? Number(v) : v, ds = p.days.filter(d => R(d.rid)), out = [{ k: 'plan', v: [p.name] }];
  for (const rid of new Set(ds.map(d => d.rid))) {
    const r = R(rid), on = ds.flatMap((d, i) => d.rid === rid ? [i + 1 + (d.label ? ` (${d.label})` : '')] : []);
    out.push({ v: [] }, { k: 'rutina', c: colr(r.color), v: [r.name, `${T('Día')} ${on.join(', ')}`] },
      { k: 'cab', v: [T('Ejercicio'), T('Bloque'), T('Categoría'), T('Series'), 'Reps', T('Peso (kg)'), T('Descanso (seg)'), T('Tiempo (min)'), T('Alternativa'), T('Descripción'), T('Videos')] },
      ...r.items.map(i => { const x = E(i.ex); return { v: [x.name, T(i.block), T(x.cat), n(i.series), n(i.reps), n(i.kg), i.rest || '', i.mins || '', x.alt, x.notes, x.videos.map(y => 'https://youtu.be/' + y.id).join(' ')] }; }));
  }
  const sk = S.skills.filter(k => linked(k, p.id) && k.wd?.length); // lo que va en paralelo al gimnasio, al final
  if (sk.length) out.push({ v: [] }, { k: 'rutina', c: ['#23262e', '#ffffff'], v: [T('Habilidades')] }, { k: 'cab', v: [T('Habilidad'), T('Día'), T('Entrenamiento'), '', '', '', '', '', '', T('Ejercicios'), T('Enlaces')] },
    ...sk.flatMap(k => k.wd.map(w => { const o = optOf(k, w.o); return { v: [k.name, wdName(w.d), o?.name || T('Sesión libre'), '', '', '', '', '', '', o?.moves.join(', ') || '', o ? [...o.videos.map(y => 'https://youtu.be/' + y.id), ...o.links].join(' ') : ''] }; })));
  return out;
}
function planCeldas(rows) { // pasa las filas al formato de Google Sheets; el texto va como texto y nunca se ejecuta como fórmula
  const rgb = h => ({ rgbColor: Object.fromEntries(['red', 'green', 'blue'].map((k, i) => [k, parseInt(h.length === 4 ? h[i + 1] + h[i + 1] : h.slice(1 + i * 2, 3 + i * 2), 16) / 255])) });
  return rows.map(({ k, c, v }) => {
    const f = k === 'plan' ? { textFormat: { bold: true, fontSize: 18 } } : k === 'rutina' ? { backgroundColorStyle: rgb(c[0]), textFormat: { bold: true, fontSize: 13, foregroundColorStyle: rgb(c[1]) } }
      : { ...(k === 'cab' ? { backgroundColorStyle: rgb('#e9e9e6'), textFormat: { bold: true } } : {}), wrapStrategy: 'WRAP', verticalAlignment: 'TOP' };
    return { values: Array.from({ length: k === 'plan' ? 1 : v.length && PCOLS }, (_, i) => ({ userEnteredFormat: f, ...(v[i] === undefined || v[i] === '' ? {} : { userEnteredValue: typeof v[i] === 'number' ? { numberValue: v[i] } : { stringValue: String(v[i]) } }) })) };
  });
}

// ---------- Cuenta ----------
const SCOPE = 'openid email profile https://www.googleapis.com/auth/drive.file';
const Auth = (() => {
  let tok = null, client = null, waiting = [];
  try { tok = JSON.parse(sessionStorage.getItem('nagym.tok')); } catch { }
  const valid = () => !!tok && tok.exp > Date.now() + 6e4 && tok.sub === ACC?.sub;
  const setTok = t => { tok = t; try { t ? sessionStorage.setItem('nagym.tok', JSON.stringify(t)) : sessionStorage.removeItem('nagym.tok'); } catch { } };
  const ready = new Promise(ok => {
    if (DEMO || !CONFIG.googleClientId) return;
    const load = () => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => { client = google.accounts.oauth2.initTokenClient({ client_id: CONFIG.googleClientId, scope: SCOPE, callback: got, error_callback: e => done(Error(e.type === 'popup_failed_to_open' ? T('El navegador bloqueó la ventana de Google. Permite ventanas emergentes para esta página.') : T('No se completó el inicio de sesión.'))) }); ok(); }; s.onerror = () => { s.remove(); addEventListener('online', load, { once: true }); }; document.head.append(s); };
    load();
  });
  const done = e => { const w = waiting; waiting = []; w.forEach(([ok, no]) => e ? no(e) : ok()); };
  async function got(r) {
    try {
      if (r.error) throw Error(T('Google no dio el permiso.'));
      if (!String(r.scope).includes('drive.file')) throw Error(T('Falta el permiso para crear tu planilla. Vuelve a entrar y deja marcada esa casilla.'));
      const u = await (await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + r.access_token } })).json();
      if (!/^\d{5,40}$/.test(u.sub)) throw Error(T('Google no respondió bien. Intenta de nuevo.'));
      setTok({ t: r.access_token, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000, sub: u.sub });
      if (ACC?.sub !== u.sub) enter({ sub: u.sub, name: String(u.name || ''), email: String(u.email || '') });
      done();
    } catch (e) { done(e); }
  }
  // Debe llamarse desde un toque de la persona: Google abre una ventana
  function ask() {
    if (!client) return Promise.reject(Error(navigator.onLine === false ? T('Necesitas internet para entrar.') : T('Google todavía está cargando. Intenta en unos segundos.')));
    const p = new Promise((ok, no) => waiting.push([ok, no]));
    client.requestAccessToken(ACC ? { prompt: '', login_hint: ACC.email } : { prompt: 'select_account' });
    return p;
  }
  return { valid, ask, ready, token: () => tok?.t, drop: () => setTok(null) };
})();
function enter(acc) { // entra a una cuenta: cada una tiene su propio espacio en el dispositivo
  ACC = acc; try { localStorage.setItem(ACK, JSON.stringify(acc)); } catch { }
  try { // lo que había antes de crear la cuenta pasa a la primera que entra
    const old = localStorage.getItem('nagym.v1');
    if (!DEMO && old && !localStorage.getItem(keyOf())) { localStorage.setItem(keyOf(), old); localStorage.removeItem('nagym.v1'); }
  } catch { }
  S = load(); ui.tab = 'hoy'; ui.rid = ui.edit = ui.open = null; closeSheet(); Sync.open(); draw(); scrollTo(0, 0);
}

// ---------- Planilla ----------
const Sync = window.Sync = (() => {
  const K = () => 'nagym.sync.' + ACC?.sub;
  let L = null, timer = null, busy = false, again = false;
  const put = () => { try { if (ACC && L) localStorage.setItem(K(), JSON.stringify(L)); } catch { } };
  const on = () => !!ACC && !DEMO;
  async function api(url, method = 'GET', body) {
    let r; const sub = ACC.sub;
    try { r = await fetch(url, { method, headers: { Authorization: 'Bearer ' + Auth.token(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout?.(40000) }); }
    catch { throw Error(T('Sin conexión con Google. Se reintenta solo.')); }
    if (ACC?.sub !== sub) throw Error(T('Cambió la cuenta.'));
    if (r.status === 401) { Auth.drop(); throw Error(T('Toca Sincronizar para renovar el permiso de Google.')); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(/accessNotConfigured|SERVICE_DISABLED|has not been used/.test(JSON.stringify(j)) ? T('Falta habilitar Google Drive API y Google Sheets API en Google Cloud.') : r.status === 429 ? T('Google pide esperar un momento. Se reintenta solo.') : T('Google devolvió un error (') + r.status + ').'), { status: r.status });
    return j;
  }
  const DR = 'https://www.googleapis.com/drive/v3/files', SH = 'https://sheets.googleapis.com/v4/spreadsheets/';
  /* Todo lo que la app crea en el Drive vive en una sola carpeta: la planilla y, adentro, una carpeta por tipo de archivo.
     Cada cosa se reconoce por su marca y no por su nombre: la persona puede renombrarlas. */
  const ROOT = 'tolift', DIRS = { fuentes: 'Fuentes', asesorias: 'Asesorías' };
  const alive = async id => { try { const f = await api(`${DR}/${id}?fields=id,name,trashed,parents`); return f.trashed ? null : f; } catch (e) { if (e.status !== 404) throw e; return null; } };
  const find = async k => (await api(`${DR}?q=${encodeURIComponent("appProperties has { key='nagym' and value='" + k + "' } and trashed=false")}&orderBy=createdTime&fields=files(id,name,parents)`)).files?.[0];
  const make = (k, name, type, parents, extra) => api(`${DR}?fields=id,parents`, 'POST', { name, mimeType: 'application/vnd.google-apps.' + type, appProperties: { nagym: k, ...extra }, ...(parents ? { parents } : {}) });
  async function folder(k) { // 'raiz' es tolift; las demás van adentro
    L.dirs ||= {}; const top = k === 'raiz', up = top ? null : [await folder('raiz')];
    const f = L.dirs[k] && await alive(L.dirs[k]) || await find(k) || await make(k, top ? ROOT : DIRS[k], 'folder', up);
    L.dirs[k] = f.id; put(); return f.id;
  }
  async function move(f, to) {
    if (f.parents?.includes(to)) return;
    const name = f.name?.replace(/^NA Gym - (?=Fuentes$|Asesorías$)/, '').replace(/^NA Gym - /, ROOT + ' - '); // la app se llamaba así
    try { await api(`${DR}/${f.id}?addParents=${to}${f.parents?.length ? '&removeParents=' + f.parents.join(',') : ''}&fields=id`, 'PATCH', name && name !== f.name ? { name } : {}); }
    catch (e) { if (!e.status) throw e; console.warn(e.message); } // si Drive no deja moverla, igual se sincroniza
  }
  async function file() { // encuentra la planilla de esta cuenta o la crea
    let f = L.file && await alive(L.file);
    if (!f) {
      if (L.file) { L.file = ''; L.rev = ''; L.base = null; L.plans = ''; } // la borraron: se hace otra con lo que hay aquí
      f = await find('1') || await make('1', `${ROOT} - ${S.profile?.name || ACC.name || T('mi progreso')}`, 'spreadsheet', [await folder('raiz')]);
      L.file = f.id; put();
    }
    if (f.parents?.includes(L.dirs?.raiz)) return;
    const to = await folder('raiz'); // lo que quedó suelto en el Drive entra a la carpeta; la planilla al final
    for (const x of [await find('fuentes'), await find('asesorias'), f]) if (x) await move(x, to);
  }
  const tabs = async () => Object.fromEntries((await api(`${SH}${L.file}?fields=sheets.properties(sheetId,title,gridProperties(rowCount))`)).sheets.map(s => [s.properties.title, s.properties]));
  const rg = (t, a) => `'${t}'!${a}`;
  async function read(tb) {
    if (!tb['APP Respaldo']) return { rev: '', datos: '' };
    const v = (await api(`${SH}${L.file}/values/${encodeURIComponent(rg('APP Respaldo', 'A1:C'))}`)).values || [], n = Number(v[0]?.[2]) || 0;
    if (!v[0]?.[1]) return { rev: '', datos: '' };
    return { rev: String(v[0][1]), datos: v.slice(1, n + 1).map(x => String(x[0] || '').slice(1)).join('') };
  }
  async function write(tb, text) {
    const rev = uid() + uid(), parts = []; for (let i = 0; i < text.length; i += 40000) parts.push(['|' + text.slice(i, i + 40000), '', '']);
    const all = { ...tablas(), 'APP Respaldo': [[T('No edites esta hoja'), rev, parts.length], ...parts] }, req = [], names = Object.keys(all), first = Object.values(tb)[0], fresh = !names.some(n => tb[n]);
    names.forEach((n, i) => {
      const rows = all[n].length + 50, t = tb[n];
      if (t) { if (t.gridProperties.rowCount < all[n].length) req.push({ updateSheetProperties: { properties: { sheetId: t.sheetId, gridProperties: { rowCount: rows } }, fields: 'gridProperties.rowCount' } }); }
      else if (fresh && i === 0 && first) req.push({ updateSheetProperties: { properties: { sheetId: first.sheetId, title: n, gridProperties: { rowCount: Math.max(rows, first.gridProperties.rowCount) } }, fields: 'title,gridProperties.rowCount' } });
      else req.push({ addSheet: { properties: { title: n, gridProperties: { rowCount: rows, columnCount: 14, frozenRowCount: 1 } } } });
    });
    if (req.length) await api(`${SH}${L.file}:batchUpdate`, 'POST', { requests: req });
    const vis = names.filter(n => n !== 'APP Respaldo');
    await api(`${SH}${L.file}/values:batchClear`, 'POST', { ranges: vis.map(n => rg(n, 'A1:Z')) });
    // RAW: el texto se guarda tal cual y nunca se ejecuta como fórmula
    await api(`${SH}${L.file}/values:batchUpdate`, 'POST', { valueInputOption: 'RAW', data: names.map(n => ({ range: rg(n, 'A1'), values: all[n] })) });
    return rev;
  }
  async function planes() { // una planilla por plan. Solo escribe las que cambiaron
    const want = S.plans.map(p => { const rows = planTablas(p); return { id: p.id, name: p.name, rows, h: hash(rows) }; }), key = hash(want.map(w => [w.id, w.h]));
    if (L.plans === key) return;
    const q = encodeURIComponent("appProperties has { key='nagym' and value='plan' } and trashed=false"), to = await folder('raiz');
    const have = (await api(`${DR}?q=${q}&orderBy=createdTime&pageSize=1000&fields=files(id,parents,appProperties)`)).files || [], pf = {};
    for (const w of want) {
      let f = have.find(f => f.appProperties?.plan === w.id);
      if (!f && w.rows.length < 2) continue; // un plan sin días todavía no necesita planilla
      f ||= await make('plan', w.name, 'spreadsheet', [to], { plan: w.id });
      pf[w.id] = f.id; await move(f, to);
      if (f.appProperties?.h === w.h) continue; // otro equipo ya la dejó al día
      await planWrite(f, w);
      await api(`${DR}/${f.id}?fields=id`, 'PATCH', { name: w.name, appProperties: { h: w.h } });
    }
    for (const f of have) if (!want.some(w => w.id === f.appProperties?.plan)) await drive.trash(f.id); // planes eliminados: a la papelera
    L.pf = pf; L.plans = key; put();
  }
  async function planWrite(f, w) { // todo en un solo pedido: o queda completa o queda como estaba. Las otras hojas que haya no se tocan
    const all = (await api(`${SH}${f.id}?fields=sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))`)).sheets.map(s => s.properties), t = all.find(s => s.sheetId === 0), g = t?.gridProperties;
    const title = w.name.replace(/[[\]*?:/\\]/g, '-'), free = !all.some(s => s !== t && norm(s.title) === norm(title)), sh = { sheetId: 0 };
    const width = (a, b, px) => ({ updateDimensionProperties: { range: { ...sh, dimension: 'COLUMNS', startIndex: a, endIndex: b }, properties: { pixelSize: px }, fields: 'pixelSize' } });
    await api(`${SH}${f.id}:batchUpdate`, 'POST', { requests: [
      ...(t ? [] : [{ addSheet: { properties: { ...sh, index: 0 } } }]),
      { updateSheetProperties: { properties: { ...sh, ...(free ? { title } : {}), gridProperties: { rowCount: Math.max(g?.rowCount || 1000, w.rows.length + 20), columnCount: Math.max(g?.columnCount || 26, PCOLS) } }, fields: (free ? 'title,' : '') + 'gridProperties.rowCount,gridProperties.columnCount' } },
      { updateCells: { range: sh, fields: 'userEnteredValue,userEnteredFormat' } },
      { updateCells: { start: { ...sh, rowIndex: 0, columnIndex: 0 }, rows: planCeldas(w.rows), fields: 'userEnteredValue,userEnteredFormat' } },
      ...(t && f.appProperties?.h ? [] : [width(0, 1, 220), width(1, 3, 110), width(3, 8, 85), width(8, 11, 230)]), // solo la primera vez, para respetar los anchos que elija la persona
    ] });
  }
  const raw = async (url, o = {}) => { const r = await fetch(url, { ...o, headers: { Authorization: 'Bearer ' + Auth.token(), ...o.headers }, signal: AbortSignal.timeout?.(120000) }); if (!r.ok) throw Error(T('Drive devolvió un error (') + r.status + ').'); return r; };
  const drive = {
    ready: () => on() && Auth.valid(),
    async up(name, type, b64, dir = 'fuentes') {
      const bd = 'nagym' + uid(), meta = JSON.stringify({ name, parents: [await folder(dir)], appProperties: { nagym: 'fuente' } });
      const body = `--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${bd}\r\nContent-Type: ${type}\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}\r\n--${bd}--`;
      return (await (await raw('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', body, headers: { 'Content-Type': 'multipart/related; boundary=' + bd } })).json()).id;
    },
    down: async id => (await raw(`${DR}/${encodeURIComponent(id)}?alt=media`)).blob(),
    async read(id) { // archivo elegido por la persona: siempre la versión actual; los de Google se convierten
      const u = `${DR}/${encodeURIComponent(id)}`, m = await api(`${u}?fields=mimeType,size`), G = 'application/vnd.google-apps.';
      const to = { [G + 'document']: 'application/pdf', [G + 'presentation']: 'application/pdf', [G + 'spreadsheet']: 'text/csv' }[m.mimeType];
      if (Number(m.size) > 12e6) throw Object.assign(Error('big'), { big: true });
      return { type: to || m.mimeType, blob: await (await raw(to ? `${u}/export?mimeType=${encodeURIComponent(to)}` : `${u}?alt=media`)).blob() };
    },
    trash: id => api(`${DR}/${encodeURIComponent(id)}`, 'PATCH', { trashed: true }),
  };
  function adopt(raw) { // une lo que hay en la planilla con lo de este equipo
    let b; try { b = JSON.parse(raw); } catch { } if (!okBackup(b)) throw Error(T('La hoja APP Respaldo está dañada. Recupérala desde el historial de versiones de la planilla.'));
    const rem = clean(b), mine = clean(S), fresh = !L.base && !S.logs.length && !S.sk.length && !S.profile && JSON.stringify(baseOf(mine)) === JSON.stringify(baseOf(clean(seed())));
    Object.assign(S, fresh ? rem : merge(mine, rem, L.base));
    L.base = baseOf(rem); localSave();
    if (!$('#sheet').open && !document.activeElement?.matches('input,textarea')) draw();
  }
  async function run(manual) {
    if (!on() || !L) return; if (busy) { again = true; return; }
    if (!Auth.valid()) { paint(); return; }
    const me = L; busy = true; clearTimeout(timer); timer = null; paint();
    try {
      await file(); const tb = await tabs(), r = await read(tb);
      if (r.rev !== L.rev) { if (r.datos) adopt(r.datos); else L.base = null; L.rev = r.rev; put(); }
      if (S.profile && window.Coach) await Coach.upload(); // un archivo que falle no detiene lo demás
      const p = clean(S), b = baseOf(p);
      if (S.profile && !(L.rev && L.base && JSON.stringify(b) === JSON.stringify(L.base))) { L.rev = await write(tb, JSON.stringify(p)); L.base = b; put(); }
      if (S.profile) await planes();
      L.at = Date.now(); L.err = ''; put(); if (manual) toast(T('Planilla al día'));
    } catch (e) { me.err = e.message; if (L === me) put(); if (manual) toast(e.message); }
    busy = false; paint();
    if (!S.profile && !$('#sheet').open) draw();
    if (again) { again = false; changed(); }
  }
  const dirty = () => on() && !!L && JSON.stringify(baseOf(clean(S))) !== JSON.stringify(L.base);
  function changed() { if (!on()) return; clearTimeout(timer); timer = setTimeout(run, 4000); }
  // Desde un toque: renueva el permiso si venció y sincroniza
  async function tap(manual) { if (!on()) return; try { if (!Auth.valid()) await Auth.ask(); await run(manual); } catch (e) { if (manual) toast(e.message); paint(); } }
  const paint = () => { const b = $('#g-acc'); if (b) b.innerHTML = panel(); document.querySelectorAll('[data-a=settings].ic').forEach(b => b.classList.toggle('warn', on() && (!!L?.err || !Auth.valid()))); const g = $('#sync-bar'); if (g) g.hidden = !on() || Auth.valid() || !navigator.onLine; };
  function panel() {
    if (DEMO) return `<p>«Vista de prueba. En la app instalada aquí ves tu cuenta y el estado de tu planilla.»</p><div class="btns"><button class="btn" data-a="profile">«Editar perfil»</button><button class="btn del" data-a="logout">«Cerrar sesión»</button></div>`;
    if (!ACC) return `<p class="mut">«Esta copia funciona sin cuentas: los datos quedan solo en este dispositivo. Para activar el inicio de sesión con Google, completa config.js como explica LEEME.md.»</p><div class="btns"><button class="btn" data-a="profile">«Mi perfil»</button></div>`;
    const st = busy ? T('Sincronizando…') : L?.err ? `<b style="color:var(--red)">${esc(L.err)}</b>` : L?.at ? `«Última sincronización:» ${new Date(L.at).toLocaleString(LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : T('Aún sin sincronizar.');
    return `<p><b>${esc(S.profile?.name || ACC.name)}</b><br><span class="mut">${esc(ACC.email)}</span></p><p class="mut" style="margin-top:6px">${st}</p><div class="duo"><button class="btn pri w2" data-a="syncNow" ${busy ? 'disabled' : ''}>«Sincronizar»</button>${L?.file ? `<a class="btn" target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(L.file)}">«Abrir planilla»</a>` : ''}<button class="btn" data-a="profile">«Editar perfil»</button><button class="btn del w2" data-a="logout">«Cerrar sesión»</button></div>`;
  }
  const open = () => { L = null; if (!on()) return; try { L = JSON.parse(localStorage.getItem(K())); } catch { } L ||= { file: '', rev: '', base: null, at: 0, err: '' }; if (Auth.valid()) run(); };
  function logout() {
    if (!DEMO && ACC) { // si todo está en la planilla, no deja copia en el equipo
      if (!dirty() && L?.at && !L.err) { try { localStorage.removeItem(keyOf()); localStorage.removeItem(K()); indexedDB.deleteDatabase('nagym-fuentes'); } catch { } }
      try { localStorage.removeItem('nagym.gemini'); } catch { }
      Auth.drop();
    }
    clearTimeout(timer); L = null; ACC = null; try { localStorage.removeItem(ACK); } catch { } S = seed(); rest = null; tickRest(); ui.edit = ui.rid = null; ui.tab = 'hoy'; closeSheet(); draw();
  }
  /* La cuenta se vincula una sola vez. El pase de Google vence cada hora, y Google exige un toque para renovarlo:
     se aprovecha el primero que la persona haga, sin volver a pedirle permisos. */
  let tried = 0;
  document.addEventListener('click', e => {
    if (!on() || !L || Auth.valid() || !S.cfg.renew || !navigator.onLine || Date.now() - tried < 6e5 || e.target.closest('[data-a=syncNow],[data-a=login],[data-a=cRun],[data-a=cDrive],[data-a=finish],a,input,textarea,select')) return;
    tried = Date.now(); Auth.ask().then(() => run()).catch(() => paint());
  });
  addEventListener('online', () => { paint(); run(); });
  document.addEventListener('visibilitychange', () => { if (on() && L) document.visibilityState === 'visible' ? Date.now() - (L.at || 0) > 6e4 && run() : timer && run(); });
  const planUrl = id => on() && L?.pf?.[id] ? 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(L.pf[id]) : '';
  return { drive, planUrl, changed, panel, mark: paint, run, tap, open, logout, dirty, state: () => L };
})();

// ---------- Entrada y perfil ----------
const optSel = (id, v, o) => `<select id="${id}"><option value="">«Prefiero no decir»</option>${o.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${T(x)}</option>`).join('')}</select>`;
function viewGate() {
  return `<div class="gate top" style="--c:#c4161c;--cf:#fff;--p:0"><div class="disc"></div><h1>tolift</h1><p>«Registra tus entrenamientos, arma tus rutinas y mira cómo avanzas.»</p>
  <button class="btn" data-a="login" style="background:#fff;color:#161616;min-height:54px">«Continuar con Google»</button>
  <p class="fine">${DEMO ? T('Vista de prueba: no se abre Google ni se usa tu cuenta.') : T('Tu progreso se guarda en una planilla de tu propio Google Drive. La app solo puede ver los archivos que ella misma crea y los que tú elijas.')} <button data-a="mine" style="text-decoration:underline;min-height:32px">«Qué se guarda y qué permisos pide»</button> · <a target="_blank" href="privacidad.html">«Privacidad»</a> · <button data-a="lang" data-id="${LANG === 'es' ? 'en' : 'es'}" style="text-decoration:underline;min-height:32px">${LANG === 'es' ? 'English' : 'Español'}</button></p></div>`;
}
function viewWait() {
  const L = Sync.state(), bad = L?.err || !Auth.valid();
  return `${plainTop(T('Hola') + (ACC.name ? ', ' + esc(ACC.name.split(' ')[0]) : ''))}<div class="pad" style="padding-top:20px"><p>${bad ? esc(L?.err || T('Falta renovar el permiso de Google para buscar tus datos.')) : T('Buscando tus datos en Google Drive…')}</p>${bad ? '<div class="btns"><button class="btn pri" data-a="syncNow">«Intentar de nuevo»</button><button class="btn" data-a="logout">«Usar otra cuenta»</button></div>' : ''}</div>`;
}
function profileForm(first) {
  const p = S.profile || { name: ACC?.name || '' }, kg = [...S.body].sort((a, b) => b.date.localeCompare(a.date))[0]?.kg;
  return `<form data-form="profile" data-first="${first ? 1 : ''}"><label class="f">«Nombre»<input id="p-name" required maxlength="80" autocomplete="name" value="${esc(p.name)}"></label>
  <div class="g2"><label class="f">«Año de nacimiento»<input id="p-born" inputmode="numeric" value="${p.born || ''}"></label><label class="f">«Sexo»${optSel('p-sex', p.sex, ['Femenino', 'Masculino', 'Otro'])}</label>
  <label class="f">«Altura (cm)»<input id="p-height" inputmode="decimal" value="${p.height || ''}"></label><label class="f">«Peso (kg)»<input id="p-kg" inputmode="decimal" value="${kg ?? ''}"></label>
  <label class="f">«Contextura»${optSel('p-build', p.build, ['Delgada', 'Media', 'Robusta', 'Musculosa'])}</label><label class="f">«Nivel»${optSel('p-level', p.level, ['Principiante', 'Intermedio', 'Avanzado'])}</label>
  <label class="f">«Objetivo»${optSel('p-goal', p.goal, ['Ganar fuerza', 'Ganar músculo', 'Mejorar resistencia', 'Salud general', 'Rendimiento en un deporte'])}</label><label class="f">«Días por semana»<input id="p-days" inputmode="numeric" value="${p.days || ''}"></label></div>
  <label class="f">«Lesiones o límites»<textarea id="p-limits" rows="2">${esc(p.limits || '')}</textarea></label>
  ${first && !S.logs.length ? '<label class="f">«Empezar con»<select id="p-start"><option value="na">«Las rutinas de tolift»</option><option value="0">«Sin rutinas, las creo yo»</option></select></label>' : ''}
  <p class="mut">«Solo el nombre es obligatorio. Lo demás se usa para las sugerencias.»</p><div class="btns"><button class="btn pri wide">${first ? T('Crear mi cuenta') : T('Guardar')}</button></div></form>`;
}
const viewNew = () => `${plainTop(T('Tu perfil'))}<div class="pad" style="padding-top:20px">${profileForm(true)}</div>`;
function setWeight(date, kg) { S.body = S.body.filter(b => b.date !== date); S.body.push({ id: 'b' + uid(), date, kg }); }
function mineHtml() {
  const L = !DEMO && Sync.state(), li = a => `<ul class="steps">${a.map(x => `<li>${x}</li>`).join('')}</ul>`, dir = (k, n) => L?.dirs?.[k] ? `<a target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/${encodeURIComponent(L.dirs[k])}">${n}</a>` : `<b>${n}</b>`;
  return `<p>«tolift no tiene una base de datos propia. Tu información se guarda en» <b>«tu»</b> «Google Drive, a tu nombre. Puedes abrirla, copiarla o borrarla cuando quieras, incluso sin la app.»</p>
  <h2>«Qué se guarda en tu Drive»</h2><p>«Todo queda en una sola carpeta,» ${dir('raiz', 'tolift')}:</p>${li([`«Una planilla»${L?.file ? ` (<a target="_blank" rel="noopener" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(L.file)}">«abrirla»</a>)` : ''} «con tu perfil, peso corporal, planes, rutinas, ejercicios con sus enlaces de YouTube, sesiones, habilidades, fuentes, asesorías y ajustes.»`, T('Una planilla por cada plan de entrenamiento, con su nombre y una tabla por rutina.'), `«La carpeta» ${dir('fuentes', 'Fuentes')}«, con los archivos que agregas desde tu equipo.»`, `«La carpeta» ${dir('asesorias', 'Asesorías')}«, con tus asesorías en PDF.»`])}
  <h2>«Qué permite vincular Google»</h2>${li([T('Ver tu nombre y tu correo, para reconocer tu cuenta.'), T('Crear y actualizar los archivos de tolift en tu Drive.'), T('Leer los archivos que tú elijas con Explorar mi Drive. El permiso de Google también dejaría editarlos, pero la app solo los lee.')])}
  <h2>«Qué no puede hacer»</h2>${li([T('Ver tus otros archivos de Drive ni la lista de ellos.'), T('Entrar a tu Gmail, Calendario, Contactos, Fotos o tu cuenta de YouTube.'), T('Saber tu contraseña de Google.'), T('Mostrarle tus datos a otra persona, tampoco a quien administra la app.')])}
  <h2>«Qué queda fuera de tu Drive»</h2>${li([T('En este equipo: una copia para usarla sin internet, la sesión que estás anotando, el idioma, la apariencia, los archivos de más de 5 MB y tu clave de Gemini. La clave nunca se sube.'), T('En YouTube: los enlaces que pegas, para mostrar su título, su miniatura y el video.'), T('En el servicio de IA: solo lo que tú decidas enviar al pedir una asesoría.'), T('En OpenStreetMap: solo si buscas centros cercanos, tu ubicación redondeada o la comuna que escribas. No se guarda.'), T('En los enlaces que compartes: la rutina o el plan, sin tus sesiones ni tu perfil.')])}
  <h2>«¿Cuántas veces hay que vincular?»</h2><p>«Una sola por persona. Google entrega un pase que dura cerca de una hora. Cuando vence, la app lo renueva con tu primer toque: puede asomarse una ventana un instante, sin volver a pedirte permisos. En un equipo nuevo hay que entrar una vez.»</p>
  <div class="btns"><button class="btn" data-a="backup">«Descargar todo»</button><a class="btn" target="_blank" rel="noopener" href="https://myaccount.google.com/permissions">«Quitar el permiso»</a></div>`;
}
Object.assign(A, {
  mine: () => sheet(T('Tus datos son tuyos'), mineHtml(), needLogin() ? null : sheetSettings),
  login: async () => { if (DEMO) return enter({ sub: 'demo', name: 'Nombre Prueba', email: '' }); try { await Auth.ask(); } catch (e) { toast(e.message); } },
  syncNow: () => { if (!S.profile) setTimeout(draw, 50); Sync.tap(true); },
  logout: () => sheet(T('Cerrar sesión'), `<p>${Sync.dirty() ? T('Hay cambios que todavía no llegan a tu planilla. Quedarán guardados en este equipo hasta que vuelvas a entrar con esta cuenta.') : T('Tu información queda en tu planilla. Al volver a entrar se carga de nuevo. De este equipo se borran los archivos que agregaste como fuentes y tu clave de Gemini. Los archivos que ya están en tu Drive siguen ahí.')}</p><div class="btns"><button class="btn pri" data-a="logoutYes">«Cerrar sesión»</button><button class="btn" data-a="close">«Cancelar»</button></div>`),
  logoutYes: () => Sync.logout(),
  profile: () => sheet(T('Mi perfil'), profileForm(false)),
  delWeight: (_, d) => undoable(T('Peso eliminado'), () => S.body = S.body.filter(b => b.id !== d.id)),
});
FORMS.profile = f => {
  const v = id => $('#' + id).value.trim(), z = id => num(v(id)) || 0, born = Math.round(z('p-born')), y = new Date().getFullYear();
  if (!v('p-name')) return; if (born && (born < 1900 || born > y)) return toast(T('Revisa el año de nacimiento'));
  if (z('p-height') && (z('p-height') < 80 || z('p-height') > 250)) return toast(T('Escribe la altura en centímetros')); if (z('p-days') > 7) return toast(T('La semana tiene 7 días'));
  const kg = z('p-kg'), last = [...S.body].sort((a, b) => b.date.localeCompare(a.date))[0]?.kg; if (kg > 400) return toast(T('Revisa el peso'));
  S.profile = { name: v('p-name'), born, height: z('p-height'), sex: v('p-sex'), build: v('p-build'), level: v('p-level'), goal: v('p-goal'), days: Math.round(z('p-days')), limits: v('p-limits') };
  if (kg && kg !== last) setWeight(today(), kg);
  if ($('#p-start')?.value === '0') S.routines = [];
  save(); if (f.dataset.first) { draw(); scrollTo(0, 0); Sync.tap(); } else { closeSheet(); toast(T('Perfil guardado')); }
};
FORMS.weight = () => { const kg = num($('#w-kg').value); if (!(kg > 0 && kg <= 400)) return toast(T('Anota tu peso en kg')); setWeight(today(), kg); save(); draw(); toast(T('Peso guardado')); };
Sync.open();
