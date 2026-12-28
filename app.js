'use strict';
/* tolift. Sin dependencias ni servidor: todo se guarda en este dispositivo (localStorage). */

// ---------- Utilidades ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"'«»]/g, c => ({ '«': '&#171;', '»': '&#187;', '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const num = s => { const n = parseFloat(String(s ?? '').replace(',', '.')); return n >= 0 ? n : NaN; };
const nf = n => Number(n).toLocaleString(LOC, { maximumFractionDigits: 2 });
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fecha = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => day(s).toLocaleDateString(LOC, o);
const weekOf = s => Math.floor(Math.round((day(s) - day(S.start)) / 864e5) / 7) + 1;
const hm = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + Math.round(m % 60) + ' min' : ''}` : `${nf(m)} min`;
const seg = s => s >= 60 && s % 60 === 0 ? s / 60 + ' min' : s + T(' seg');
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const P = {
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  check: '<path d="M4 12l6 6L20 6"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', up: '<path d="M12 20V4M5 11l7-7 7 7"/>', down: '<path d="M12 4v16M5 13l7 7 7-7"/>',
  plus: '<path d="M12 4v16M4 12h16"/>', play: '<path d="M7 4l13 8-13 8z"/>', bar: '<path d="M2 12h20M6 6v12M18 6v12"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  book: '<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5"/>', chart: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', wave: '<circle cx="17" cy="7" r="2.5"/><path d="M2 12l6-5 6 6M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

const CATS = { Peso: 'kg', Reps: 'reps', Tiempo: 'min', Distancia: 'km', 'Solo logro': '' };
const COLS = [['#c4161c', '#fff'], ['#1552b5', '#fff'], ['#f4c20d', '#161616'], ['#0b7a43', '#fff'], ['#4a4d52', '#fff'], ['#d9560b', '#fff'], ['#7d2e8d', '#fff'], ['#0a7f8c', '#fff']];

// ---------- Datos ----------
const DEMO = window.NADEMO; // solo existe en la vista de prueba
const ACK = DEMO ? 'nagym.demo.cuenta' : 'nagym.cuenta', YT = 'nagym.youtube';
let ACC = null; try { ACC = JSON.parse(localStorage.getItem(ACK)); } catch { }
if (!DEMO && !CONFIG.googleClientId) ACC = null;
const keyOf = () => DEMO ? 'nagym.demo6' : ACC ? 'nagym.v1.' + ACC.sub : 'nagym.v1';
const needLogin = () => !ACC && !!(DEMO || CONFIG.googleClientId);
let S, saveFailed = false;

function seed() {
  const s = { v: 1, start: SEED.inicio, weeks: SEED.semanas, ex: {}, routines: [], logs: [], skills: [], sk: [], body: [], src: [], profile: null, presets: [], plans: [], plan: '', adv: [], drafts: {}, cfg: { renew: true, sound: true, auto: true, awake: true, bar: 20 } };
  const byName = {};
  Object.entries(SEED.rutinas).forEach(([name, rows], i) => {
    s.routines.push({
      id: 'r' + i, name, color: i, items: rows.map((row, j) => {
        const [block, en, cat, series, reps, kg, rest, mins] = row.split('|');
        if (!byName[en]) {
          const id = byName[en] = 'e' + Object.keys(byName).length;
          s.ex[id] = { id, name: en, cat, alt: SEED.alternativas[en] || '', notes: SEED.notas[en] || '', videos: [] };
        }
        return { id: `i${i}_${j}`, ex: byName[en], block, series, reps, kg, rest: +rest || 0, mins: +mins || 0 };
      })
    });
  });
  s.plans = [{ id: 'p0', name: 'Plan tolift', days: s.routines.map((r, i) => ({ id: 'd' + i, rid: r.id, label: '' })) }]; s.plan = 'p0';
  s.skills = SEED.habilidades.map(([name, state, unit], i) => ({ id: 's' + i, name, state, unit, videos: [] }));
  DEMO?.fill(s);
  return s;
}
function load() {
  try {
    const raw = localStorage.getItem(keyOf());
    if (raw) { const o = { body: [], src: [], profile: null, presets: [], plans: [], plan: '', adv: [], ...JSON.parse(raw) }; o.cfg = { renew: true, ...o.cfg }; return o; }
  } catch (e) { console.error(e); }
  return seed();
}
function save() { localSave(); window.Sync?.changed(); }
function localSave() {
  try { localStorage.setItem(keyOf(), JSON.stringify(S)); saveFailed = false; }
  catch (e) { if (!saveFailed) toast(T('No se pudo guardar. Descarga un respaldo en Ajustes.')); saveFailed = true; }
}
S = load();
const ytSlot = () => ACC ? YT + '.' + ACC.sub : YT; // cada persona usa su propia clave, también si comparten el equipo
const ytKey = () => { try { return localStorage.getItem(ytSlot()) || ''; } catch { return ''; } };

const ui = { tab: 'hoy', rid: null, open: null, edit: null, q: '' };
const R = id => S.routines.find(r => r.id === id);
const E = id => S.ex[id] || { id, name: T('Ejercicio eliminado'), cat: 'Solo logro', alt: '', notes: '', videos: [] };
const colr = i => COLS[i % COLS.length];
const sorted = () => [...S.logs].sort((a, b) => b.date.localeCompare(a.date) || b.end - a.end);
const findEx = name => Object.values(S.ex).find(e => norm(e.name) === norm(name));
function getEx(name, cat) {
  const f = findEx(name); if (f) return f;
  const id = 'e' + uid();
  return S.ex[id] = { id, name: name.trim(), cat, alt: '', notes: '', videos: [] };
}
function mark(e) {
  if (e.cat === 'Peso') { const w = (e.sets || []).map(s => s.w); return w.length ? Math.max(...w) : null; }
  if (e.cat === 'Reps') { const t = (e.sets || []).reduce((a, s) => a + s.r, 0); return t || null; }
  if (e.cat === 'Tiempo') return e.min || null;
  if (e.cat === 'Distancia') return e.km || null;
  return null;
}
function histOf(ex) { // más nuevo primero
  const out = [];
  for (const l of sorted()) for (const e of l.entries) if (e.ex === ex && e.done) out.push({ ...e, log: l });
  return out;
}
const lastOf = (ex, notLog) => histOf(ex).find(h => h.log.id !== notLog);
function entryText(e) {
  if (e.cat === 'Peso') return (e.sets || []).map(s => `${nf(s.w)}×${s.r}`).join(' · ') + ' (kg×reps)';
  if (e.cat === 'Reps') return (e.sets || []).map(s => s.r).join(' · ') + ' reps';
  if (e.cat === 'Tiempo') return e.min ? hm(e.min) : T('Hecho');
  if (e.cat === 'Distancia') return [e.km && nf(e.km) + ' km', e.min && hm(e.min), e.km && e.min && ritmo(e.min / e.km)].filter(Boolean).join(' · ') || T('Hecho');
  return T('Hecho');
}
const ritmo = p => { const t = Math.round(p * 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} min/km`; };
const rm1 = e => Math.max(0, ...(e.sets || []).filter(s => s.r > 0 && s.r <= 12).map(s => s.r === 1 ? s.w : s.w * (1 + s.r / 30)));

// ---------- Sesión en curso ----------
const planOf = () => S.plans.find(p => p.id === S.plan);
const daysNow = () => { // días del plan en uso; sin plan, todas las rutinas
  const d = (planOf()?.days || []).filter(d => R(d.rid)); return d.length ? d : S.routines.map(r => ({ id: r.id, rid: r.id, label: '' }));
};
const dayName = d => d.label || R(d.rid)?.name || '';
function nextDay() { // el día que sigue al último registrado
  const ds = daysNow(), rids = ds.map(d => d.rid), dr = ds.find(d => S.drafts[d.rid]); if (dr) return dr;
  const l = sorted().find(l => ds.some(d => d.id === l.day) || rids.includes(l.rid)); if (!l) return ds[0];
  let i = ds.findIndex(d => d.id === l.day); if (i < 0) i = rids.indexOf(l.rid);
  return ds[(i + 1) % ds.length];
}
const cur = () => ui.edit || S.drafts[ui.rid] || { rid: ui.rid, date: today(), e: {}, extra: [] };
function touch() {
  if (ui.edit) return ui.edit;
  return S.drafts[ui.rid] ||= { rid: ui.rid, date: today(), start: Date.now(), e: {}, extra: [] };
}
const itemsOf = d => d.logId ? d.items : (R(d.rid)?.items || []).concat(d.extra || []);
const itemOf = (d, id) => itemsOf(d).find(i => i.id === id);
const exFor = (d, it) => { const sub = d.e[it.id]?.sub; return sub ? findEx(sub) || { ...E(it.ex), id: '?', name: sub, alt: '', notes: '', videos: [] } : E(it.ex); };
const nSeries = (it, last) => Math.min(10, parseInt(it.series) || last?.sets?.length || 3);
function entryOf(d, it) {
  const e = d.e[it.id] ||= {};
  const cat = exFor(d, it).cat;
  if ((cat === 'Peso' || cat === 'Reps') && !e.sets) e.sets = Array.from({ length: nSeries(it, lastOf(exFor(d, it).id, d.logId)) }, () => ({ w: '', r: '', ok: false }));
  return e;
}
// Valor sugerido de una serie: la serie anterior de hoy, la última sesión o el plan
function guess(d, it, i) {
  const e = d.e[it.id], last = lastOf(exFor(d, it).id, d.logId), ls = last?.sets?.[i] || last?.sets?.at(-1);
  const plan = String(it.reps || '').match(/^\d+/)?.[0], prev = e?.sets?.slice(0, i).reverse().find(s => s.w !== '')?.w;
  return { w: prev ?? ls?.w ?? (it.kg !== '' && !d.e[it.id]?.sub ? it.kg : ''), r: ls?.r ?? plan ?? '' };
}
const isDone = (e, cat) => !!e && (cat === 'Peso' || cat === 'Reps' ? !!e.sets?.some(s => s.ok) : !!e.done);
const fullDone = (e, cat) => isDone(e, cat) && (!e.sets || !(cat === 'Peso' || cat === 'Reps') || e.sets.every(s => s.ok));

function planText(it) {
  return [it.series && it.reps ? `${it.series} × ${it.reps}` : it.series || it.reps, it.kg && it.kg + ' kg', it.mins && it.mins + ' min', it.rest && T('desc. ') + seg(it.rest)].filter(Boolean).join(' · ');
}
function progHint(it, x, last) { // completó todas las series en el tope de reps: subir
  if (x.cat !== 'Peso' || !last?.sets?.length) return '';
  const top = Math.max(0, ...(String(it.reps).match(/\d+/g) || []).map(Number));
  if (!top || last.sets.length < (parseInt(it.series) || 1) || !last.sets.every(s => s.r >= top)) return '';
  return `«La última vez completaste todo. Prueba con» ${nf(mark(last) + 2.5)} kg.`;
}

// ---------- Vista: Hoy ----------
const wbr = s => esc(s).replace(/\//g, '/<wbr>');
function viewHoy() {
  if (!S.routines.length) return `${plainTop(T('Hoy'))}<div class="pad"><div class="empty" style="margin-top:16px"><p>«No tienes rutinas todavía.»</p><div class="btns"><button class="btn pri" data-a="newRoutine">«Crear rutina»</button></div></div></div>`;
  if (!ui.edit && !R(ui.rid)) { const n = nextDay(); ui.rid = n.rid; ui.day = n.id; }
  const dn = !ui.edit && daysNow().find(x => x.id === ui.day && x.rid === ui.rid);
  const d = cur(), r = R(d.rid), its = itemsOf(d), [c, cf] = colr(r?.color ?? 4);
  const n = its.filter(it => fullDone(d.e[it.id], exFor(d, it).cat)).length;
  const w = weekOf(d.date);
  let blk = null, h = `<header class="top pad" style="--c:${c};--cf:${cf}"><div class="disc" style="--p:${its.length ? n / its.length * 100 : 0}"><b id="cnt">${n}/${its.length}<span>«hechos»</span></b></div>
  <div class="row1"><small>${w < 1 ? T('Antes del programa') : w > S.weeks ? `«Semana» ${w} «(programa de» ${S.weeks})` : `«Semana» ${w} «de» ${S.weeks}`}</small><button class="ic" data-a="settings" aria-label="«Ajustes»">${ic('gear')}</button></div>
  <h1 class="${Math.max(...(d.rname || dn?.label || r?.name || '').split(/[\s/]/).map(t => t.length)) > 8 ? 'long' : ''}">${wbr(d.rname || dn?.label || r?.name || 'Sesión')}</h1><p class="sub">${ui.edit ? T('Editando la sesión del ') : ''}${fecha(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p></header><div class="pad"><button id="sync-bar" class="btn wide" data-a="syncNow" hidden style="margin-top:14px">«Sincronizar con Google»</button>${DEMO ? '<p class="mut" style="padding-top:12px">«Vista de prueba: las sesiones anteriores son inventadas.»</p>' : ''}`;
  if (!ui.edit) h += `<div class="chips" role="group" aria-label="«Rutina»">${daysNow().map(x => `<button class="chip ${x === dn || x.id === dn?.id ? 'on' : ''}" aria-pressed="${x.id === dn?.id}" style="--k:${colr(R(x.rid).color)[0]}" data-a="pick" data-id="${x.id}">${esc(dayName(x))}</button>`).join('')}</div>`;
  for (const it of its) {
    if (it.block !== blk) h += `<h2 class="blk">${esc(T(blk = it.block))}</h2>`;
    h += card(d, it);
  }
  h += `<button class="btn wide" data-a="addToday" style="margin:8px 0 20px">${ic('plus')}«Agregar ejercicio solo a esta sesión»</button>
  <label class="f">«Fecha de la sesión»<input type="date" id="s-date" value="${d.date}" max="${today()}"></label>
  <button class="btn pri wide" data-a="finish">${ui.edit ? T('Guardar cambios') : T('Terminar y guardar sesión')}</button>
  ${ui.edit ? '<button class="btn wide" data-a="cancelEdit" style="margin-top:8px">«Cancelar»</button>' : S.drafts[d.rid] ? '<button class="btn wide del" data-a="discard" style="margin-top:8px">«Descartar lo anotado»</button>' : ''}</div>`;
  return h;
}
function card(d, it) {
  const x = exFor(d, it), e = d.e[it.id], open = ui.open === it.id, last = lastOf(x.id, d.logId), done = fullDone(e, x.cat);
  let h = `<article class="ex" id="c-${it.id}"><header><button class="tick ${done ? 'on' : ''}" data-a="tickAll" data-id="${it.id}" aria-pressed="${done}" aria-label="«Marcar» ${esc(x.name)}"><i>${ic('check')}</i></button>
  <button class="tg" data-a="toggle" data-id="${it.id}" aria-expanded="${open}"><b>${esc(x.name)}</b><small>${esc(planText(it)) || esc(T(x.cat))}</small></button>
  <button class="ic" data-a="${x.videos.length ? 'playList' : 'vsearch'}" data-t="ex" data-id="${esc(x.id)}" data-name="${esc(x.name)}" data-cat="${esc(x.cat)}" aria-label="${x.videos.length ? T('Ver video guía') : T('Buscar video guía')}" ${x.videos.length ? '' : 'style="opacity:.5"'}>${ic('play')}</button></header>`;
  if (!open) return h + '</article>';
  h += '<div class="body">';
  if (x.notes) h += `<p>${esc(x.notes)}</p>`;
  if (last) h += `<p class="mut">«Última vez (»${fecha(last.log.date, { day: 'numeric', month: 'short' })}): ${esc(entryText(last))}${last.note ? `. “${esc(last.note)}”` : ''}</p>`;
  const ph = progHint(it, x, last); if (ph) h += `<p class="hint">${ph}</p>`;
  if (x.cat === 'Peso' || x.cat === 'Reps') {
    const p = x.cat === 'Peso', en = entryOf(d, it);
    h += `<div class="set h ${p ? '' : 'one'}"><span></span>${p ? '<span>kg</span>' : ''}<span>reps</span><span></span></div>`;
    en.sets.forEach((s, i) => {
      const g = guess(d, it, i), at = `data-id="${it.id}" data-i="${i}"`;
      const f = k => `<input class="in" inputmode="decimal" autocomplete="off" ${at} data-f="${k}" value="${esc(s[k])}" placeholder="${esc(g[k])}" aria-label="${k === 'w' ? T('Kilos') : T('Repeticiones')} «serie» ${i + 1}">`;
      h += `<div class="set ${p ? '' : 'one'} ${s.ok ? 'ok' : ''}"><span>${i + 1}</span>${p ? f('w') : ''}${f('r')}<button class="tick ${s.ok ? 'on' : ''}" data-a="tickSet" ${at} aria-pressed="${s.ok}" aria-label="«Serie» ${i + 1} «hecha»"><i>${ic('check')}</i></button></div>`;
    });
    h += `<button class="lnk" data-a="addSet" data-id="${it.id}">${ic('plus')}«Serie»</button>${en.sets.length > 1 ? `<button class="lnk" data-a="delSet" data-id="${it.id}">«Quitar serie»</button>` : ''}${p ? `<button class="lnk" data-a="plates" data-id="${it.id}">«Discos»</button>` : ''}`;
  } else if (x.cat !== 'Solo logro') {
    const f = (k, l) => `<label class="f">${l}<input class="in" inputmode="decimal" autocomplete="off" data-id="${it.id}" data-v="${k}" value="${esc(e?.[k] ?? '')}" placeholder="${esc(last?.[k] ?? (k === 'min' && it.mins ? it.mins : ''))}"></label>`;
    h += `<div class="g2">${x.cat === 'Distancia' ? f('km', T('Kilómetros')) : ''}${f('min', T('Minutos'))}</div>`;
  }
  if (it.rest) h += `<button class="lnk" data-a="restNow" data-s="${it.rest}">«Descansar» ${seg(it.rest)}</button>`;
  const alts = E(it.ex).alt.split(',').map(s => s.trim()).filter(Boolean);
  if (alts.length) h += `<div class="chips" style="padding:4px 0 10px"><button class="chip flat ${e?.sub ? '' : 'on'}" style="background:${e?.sub ? 'var(--bg)' : ''}" data-a="sub" data-id="${it.id}" data-n="">${esc(E(it.ex).name)}</button>${alts.map(a => `<button class="chip flat ${e?.sub === a ? 'on' : ''}" style="background:${e?.sub === a ? '' : 'var(--bg)'}" data-a="sub" data-id="${it.id}" data-n="${esc(a)}">${esc(a)}</button>`).join('')}</div>`;
  h += `<input class="in" data-id="${it.id}" data-v="note" value="${esc(e?.note ?? '')}" placeholder="«Nota (opcional)»" aria-label="«Nota»">`;
  h += `<div class="vids">${x.videos.map((v, i) => vthumb(v, 'ex', x.id, i)).join('')}</div>`;
  h += `<button class="lnk" data-a="vsearch" data-t="ex" data-id="${esc(x.id)}" data-name="${esc(x.name)}" data-cat="${esc(x.cat)}">${ic('play')}${x.videos.length ? T('Agregar otro video') : T('Buscar video guía')}</button>${S.ex[x.id] ? `<button class="lnk" data-a="exDetail" data-id="${x.id}">«Ver progreso»</button>` : ''}`;
  return h + '</div></article>';
}
const vthumb = (v, t, id, i) => `<button class="vid" data-a="play" data-t="${t}" data-id="${esc(id)}" data-i="${i}"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg"><span>${esc(v.title)}</span></button>`;
function redraw(id) {
  const d = cur(), it = itemOf(d, id), el = document.getElementById('c-' + id);
  if (el && it) el.outerHTML = card(d, it);
  count();
}
function count() {
  const d = cur(), its = itemsOf(d), n = its.filter(it => fullDone(d.e[it.id], exFor(d, it).cat)).length;
  const c = $('#cnt'); if (!c) return;
  c.firstChild.data = `${n}/${its.length}`; c.parentNode.style.setProperty('--p', its.length ? n / its.length * 100 : 0);
}

// ---------- Vista: Rutinas ----------
const plainTop = (t, sub = '') => `<header class="top plain pad"><div class="row1"><h1>${t}</h1><button class="ic" data-a="settings" aria-label="«Ajustes»">${ic('gear')}</button></div>${sub ? `<p style="margin-top:8px">${sub}</p>` : ''}</header>`;
function viewRutinas() {
  return plainTop(T('Rutinas')) + `<div class="pad"><h2>«Planes de entrenamiento»</h2><p class="mut">«Un plan ordena tus rutinas por días. La pestaña Hoy sigue el plan en uso.»</p>
  <ul class="list">${S.plans.map(p => `<li><button class="go" data-a="editPlan" data-id="${p.id}"><b>${esc(p.name)}</b><small>${plural(p.days.length, T('día'), T('días'))}${p.days.length ? ' · ' + p.days.map(d => esc(dayName(d))).filter(Boolean).join(', ') : ''}</small></button>${p.id === S.plan ? '<span class="hint">«En uso»</span>' : `<button class="btn" data-a="usePlan" data-id="${p.id}">«Usar»</button>`}</li>`).join('')}</ul>
  <div class="btns"><button class="btn" data-a="newPlan">${ic('plus')}«Nuevo plan»</button>${S.plan ? '<button class="btn" data-a="usePlan" data-id="">«Entrenar sin plan»</button>' : ''}</div>
  <h2>«Rutinas»</h2><ul class="list">${S.routines.map(r => {
    const m = r.items.reduce((a, i) => a + i.mins, 0), l = sorted().find(l => l.rid === r.id);
    return `<li><button class="go" data-a="editRoutine" data-id="${r.id}" style="display:flex;align-items:center"><i class="dot" style="--k:${colr(r.color)[0]}"></i><span><b>${wbr(r.name)}</b><small>${plural(r.items.length, T('ejercicio'), T('ejercicios'))}${m ? ` · ${hm(m)}` : ''}${l ? ` «· última:» ${fecha(l.date, { day: 'numeric', month: 'short' })}` : ''}</small></span></button><button class="btn" data-a="start" data-id="${r.id}">«Entrenar»</button></li>`;
  }).join('')}</ul><div class="btns"><button class="btn pri wide" data-a="newRoutine">${ic('plus')}«Nueva rutina»</button><button class="btn wide" data-a="shImport">«Importar con un enlace»</button><button class="btn wide" data-a="coach">«Asesoría con IA»</button>${S.adv.length ? `<button class="btn wide" data-a="advList">${plural(S.adv.length, T('asesoría guardada'), T('asesorías guardadas'))}</button>` : ''}</div></div>`;
}
function sheetPlan(id) {
  const p = S.plans.find(p => p.id === id); p.days = p.days.filter(d => R(d.rid)); // la rutina pudo borrarse en otro equipo
  sheet(p.name, `<label class="f">«Nombre del plan»<input id="pl-name" maxlength="60" data-p="${id}" value="${esc(p.name)}"></label>
  <h2>«Días»</h2>${p.days.length ? '' : '<p class="empty">«Agrega el primer día y elige su rutina.»</p>'}
  <ul class="list">${p.days.map((d, i) => `<li style="flex-wrap:wrap;padding:10px 0;justify-content:flex-end"><div class="g2" style="flex:1 0 100%;gap:8px"><input class="in" data-p="${id}" data-i="${i}" data-pd="label" maxlength="60" value="${esc(d.label)}" placeholder="${esc(R(d.rid)?.name || '')}" aria-label="«Nombre del día» ${i + 1}"><select class="in" data-p="${id}" data-i="${i}" data-pd="rid" aria-label="«Rutina del día» ${i + 1}">${S.routines.map(r => `<option value="${r.id}" ${r.id === d.rid ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
  <button class="ic" data-a="mvDay" data-id="${id}" data-i="${i}" data-d="-1" aria-label="«Subir»" ${i ? '' : 'disabled style="opacity:.25"'}>${ic('up')}</button><button class="ic" data-a="mvDay" data-id="${id}" data-i="${i}" data-d="1" aria-label="«Bajar»" ${i < p.days.length - 1 ? '' : 'disabled style="opacity:.25"'}>${ic('down')}</button><button class="ic" data-a="delDay" data-id="${id}" data-i="${i}" aria-label="«Quitar día»">${ic('x')}</button></li>`).join('')}</ul>
  <p class="mut" style="margin-top:8px">«El nombre del día es opcional, por ejemplo “Lunes, fuerza”. Una rutina puede repetirse en varios días.»</p>
  <div class="btns">${S.routines.length ? `<button class="btn pri wide" data-a="addDay" data-id="${id}">${ic('plus')}«Agregar día»</button>` : '<p class="mut">«Primero crea una rutina.»</p>'}${p.days.length ? `<button class="btn" data-a="coachFor" data-id="p:${id}">«Asesoría con IA para este plan»</button>` : ''}${window.Sync?.planUrl(id) ? `<a class="btn" target="_blank" rel="noopener" href="${Sync.planUrl(id)}">«Abrir en Sheets»</a>` : ''}<button class="btn" data-a="share" data-id="p:${id}">«Compartir»</button><button class="btn" data-a="dupPlan" data-id="${id}">«Duplicar»</button><button class="btn del" data-a="delPlan" data-id="${id}">«Eliminar plan»</button></div>`);
}
function sheetRoutine(id) {
  const r = R(id);
  sheet(r.name, `<label class="f">«Nombre»<input id="r-name" data-r="${id}" value="${esc(r.name)}"></label>
  <div class="chips" role="group" aria-label="«Color»">${COLS.map((c, i) => `<button class="ic" data-a="rColor" data-id="${id}" data-i="${i}" aria-label="«Color» ${i + 1}" aria-pressed="${r.color === i}" style="${r.color === i ? 'box-shadow:inset 0 0 0 3px var(--ink)' : ''}"><i class="dot" style="--k:${c[0]};margin:0"></i></button>`).join('')}</div>
  <ul class="list">${r.items.map((it, i) => `<li><button class="go" data-a="editItem" data-id="${id}" data-i="${i}"><b>${esc(E(it.ex).name)}</b><small>${esc([T(it.block), planText(it)].filter(Boolean).join(' · '))}</small></button>
  <button class="ic" data-a="mv" data-id="${id}" data-i="${i}" data-d="-1" aria-label="«Subir»" ${i ? '' : 'disabled style="opacity:.25"'}>${ic('up')}</button><button class="ic" data-a="mv" data-id="${id}" data-i="${i}" data-d="1" aria-label="«Bajar»" ${i < r.items.length - 1 ? '' : 'disabled style="opacity:.25"'}>${ic('down')}</button></li>`).join('')}</ul>
  ${r.items.length ? '' : '<p class="empty">«Agrega el primer ejercicio.»</p>'}
  <div class="btns"><button class="btn pri wide" data-a="editItem" data-id="${id}" data-i="-1">${ic('plus')}«Agregar ejercicio»</button>${r.items.length ? `<button class="btn" data-a="coachFor" data-id="r:${id}">«Asesoría con IA para esta rutina»</button>` : ''}${r.items.length ? `<button class="btn" data-a="share" data-id="r:${id}">«Compartir»</button>` : ''}<button class="btn" data-a="dupRoutine" data-id="${id}">«Duplicar»</button><button class="btn del" data-a="delRoutine" data-id="${id}">«Eliminar rutina»</button></div>`);
}
const catSel = (id, v) => `<select id="${id}">${Object.entries(CATS).map(([c, u]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${T(c)}${u ? ` (${u})` : ''}</option>`).join('')}</select>`;
function fillLists() {
  $('#dl-ex').innerHTML = Object.values(S.ex).map(e => `<option value="${esc(e.name)}">`).join('');
  $('#dl-bl').innerHTML = [...new Set(['Mañanero', 'Calentamiento', 'Sesión', 'Cardio', 'Noche', ...S.routines.flatMap(r => r.items.map(i => i.block))])].map(b => `<option value="${esc(b)}">`).join('');
}
function sheetItem(rid, i, name) { // rid 'hoy' = solo la sesión actual
  fillLists();
  const list = rid === 'hoy' ? [] : R(rid).items, it = list[i] || { block: list.at(-1)?.block || 'Sesión', series: '3', reps: '10', kg: '', rest: 120, mins: 10 }, x = it.ex ? E(it.ex) : { name: name || '', cat: 'Peso', alt: '', notes: '' };
  sheet(it.ex ? x.name : T('Agregar ejercicio'), `<form data-form="item" data-rid="${rid}" data-i="${it.ex ? i : -1}">
  <label class="f">«Ejercicio»<input id="i-name" required list="dl-ex" autocomplete="off" value="${esc(x.name)}"></label>
  <div class="g2"><label class="f">«Bloque»<input id="i-block" list="dl-bl" value="${esc(it.block)}"></label><label class="f">«Qué se mide»${catSel('i-cat', x.cat)}</label>
  <label class="f">«Series»<input id="i-series" value="${esc(it.series)}"></label><label class="f">«Reps»<input id="i-reps" value="${esc(it.reps)}"></label>
  <label class="f">«Peso (kg)»<input id="i-kg" inputmode="decimal" value="${esc(it.kg)}"></label><label class="f">«Descanso (seg)»<input id="i-rest" inputmode="numeric" value="${it.rest || ''}"></label>
  <label class="f">«Duración (min)»<input id="i-mins" inputmode="numeric" value="${it.mins || ''}"></label><label class="f">«Alternativas»<input id="i-alt" value="${esc(x.alt)}" placeholder="«Separadas por coma»"></label></div>
  <label class="f">«Notas de técnica»<textarea id="i-notes" rows="2">${esc(x.notes)}</textarea></label>
  ${it.ex ? '<p class="mut">«Si cambias el nombre, se conserva el historial del ejercicio.»</p>' : ''}
  <div class="btns"><button class="btn pri" name="ok">«Guardar»</button>${it.ex ? `<button type="button" class="btn del" data-a="delItem" data-id="${rid}" data-i="${i}">«Quitar de la rutina»</button>` : rid === 'hoy' ? '' : '<button class="btn" name="more">«Guardar y agregar otro»</button>'}</div></form>`, rid === 'hoy' ? null : () => sheetRoutine(rid));
}

// ---------- Vista: Ejercicios ----------
function viewEjercicios() {
  return plainTop(T('Ejercicios')) + `<div class="pad" style="padding-top:16px"><div class="srch"><input class="in" id="ex-q" type="search" placeholder="«Buscar ejercicio o técnica»" aria-label="«Buscar ejercicio»" value="${esc(ui.q)}" autocomplete="off"></div><div id="ex-list">${exList()}</div></div>`;
}
function exList() {
  const q = norm(ui.q), l = Object.values(S.ex).filter(e => norm(e.name).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  let h = ui.q.trim() ? `<div class="btns"><button class="btn pri" data-a="vsearch" data-t="any" data-name="${esc(ui.q.trim())}">${ic('play')}«Buscar videos de “»${esc(ui.q.trim())}”</button>${findEx(ui.q) ? '' : `<button class="btn" data-a="newEx" data-name="${esc(ui.q.trim())}">${ic('plus')}«Crear ejercicio»</button>`}</div>` : '';
  return h + `<ul class="list" style="margin-top:8px">${l.map(e => {
    const last = lastOf(e.id), m = last && mark(last);
    return `<li><button class="go" data-a="exDetail" data-id="${e.id}"><b>${esc(e.name)}</b><small>${esc(T(e.cat))}${e.videos.length ? ` · ${plural(e.videos.length, T('video'), T('videos'))}` : ''}</small></button>${m != null ? `<span class="val">${nf(m)} ${CATS[last.cat]}</span>` : ''}</li>`;
  }).join('')}</ul>${l.length ? '' : '<p class="mut" style="margin-top:16px">«No tienes un ejercicio con ese nombre.»</p>'}`;
}
const charts = new Map();
function sheetEx(id) {
  const x = E(id), hs = histOf(id), u = CATS[x.cat], ms = hs.filter(h => mark(h) != null && h.cat === x.cat), best = ms.length ? Math.max(...ms.map(mark)) : null;
  charts.set('ex', { type: 'line', unit: u, pts: ms.slice().reverse().map(h => ({ x: +day(h.log.date), l: fecha(h.log.date, { day: 'numeric', month: 'short' }), y: mark(h) })) });
  const rm = x.cat === 'Peso' ? Math.max(0, ...hs.map(rm1)) : 0;
  sheet(x.name, `${x.notes ? `<p>${esc(x.notes)}</p>` : ''}
  <div class="vids">${x.videos.map((v, i) => vthumb(v, 'ex', id, i)).join('')}</div>
  <button class="btn" data-a="vsearch" data-t="ex" data-id="${id}" data-name="${esc(x.name)}">${ic('play')}«Buscar video guía»</button>
  <h2>«Progreso»</h2>${hs.length ? `${best != null ? `<div class="figs" style="margin:0 0 12px"><div><b>${nf(best)}</b><span>«mejor marca (»${u})</span></div>${rm ? `<div><b>${nf(Math.round(rm))}</b><span>«1RM estimado (kg)»</span></div>` : ''}<div><b>${hs.length}</b><span>«veces hecho»</span></div></div>` : ''}
  ${ms.length > 1 ? '<svg class="chart" data-chart="ex" role="img" aria-label="«Marca por sesión»"></svg>' : ''}
  <ul class="list">${hs.slice(0, 30).map(h => `<li><button class="go" data-a="editLog" data-id="${h.log.id}"><b>${esc(entryText(h))}</b><small>${fecha(h.log.date)} · ${esc(h.log.rname)}${h.note ? ` · ${esc(h.note)}` : ''}</small></button></li>`).join('')}</ul>` : '<p class="mut">«Aparecerá cuando registres la primera sesión con este ejercicio.»</p>'}
  <h2>«Datos»</h2><form data-form="ex" data-id="${id}"><label class="f">«Nombre»<input id="x-name" required value="${esc(x.name)}"></label><div class="g2"><label class="f">«Qué se mide»${catSel('x-cat', x.cat)}</label><label class="f">«Alternativas»<input id="x-alt" value="${esc(x.alt)}"></label></div>
  <label class="f">«Notas de técnica»<textarea id="x-notes" rows="2">${esc(x.notes)}</textarea></label><button class="btn pri">«Guardar datos»</button></form>`);
}

// ---------- Vista: Progreso ----------
function weekStats() {
  const w = {};
  for (const l of S.logs) { const k = weekOf(l.date), o = w[k] ||= { n: 0, d: 0, t: 0 }; o.n++; o.t += l.entries.length; o.d += l.entries.filter(e => e.done).length; }
  return w;
}
function viewProgreso() {
  const w = weekStats(), now = weekOf(today()), c = w[now], from = Math.max(1, now > S.weeks ? now - S.weeks + 1 : 1);
  charts.set('wk', { type: 'bar', unit: '%', now, pts: Array.from({ length: S.weeks }, (_, i) => { const o = w[from + i]; return { l: String(from + i), y: o ? Math.round(o.d / o.t * 100) : 0 }; }) });
  const vol = S.logs.filter(l => weekOf(l.date) === now).reduce((a, l) => a + volume(l), 0);
  const best = Object.values(S.ex).map(x => { const h = histOf(x.id).filter(h => h.cat === x.cat && mark(h) != null); return h.length ? { x, now: mark(h[0]), first: mark(h.at(-1)), best: Math.max(...h.map(mark)), n: h.length } : null; }).filter(Boolean).sort((a, b) => b.n - a.n);
  let h = plainTop(T('Progreso'), now < 1 ? T('El programa aún no empieza') : `«Semana» ${now}${now > S.weeks ? '' : T(' de ') + S.weeks}`) + '<div class="pad">';
  const bw = [...S.body].sort((a, b) => a.date.localeCompare(b.date)), pw = `<h2>«Peso corporal»</h2>${bw.length > 1 ? '<svg class="chart" data-chart="bw" role="img" aria-label="«Peso corporal»"></svg>' : ''}<form class="srch" data-form="weight"><input class="in" id="w-kg" inputmode="decimal" autocomplete="off" placeholder="${bw.length ? T('Último: ') + nf(bw.at(-1).kg) + ' kg' : T('Peso de hoy en kg')}" aria-label="«Peso de hoy en kg»"><button class="btn">«Guardar»</button></form>`;
  charts.set('bw', { type: 'line', unit: 'kg', pts: bw.map(b => ({ x: +day(b.date), l: fecha(b.date, { day: 'numeric', month: 'short' }), y: b.kg })) });
  if (!S.logs.length) return h + `<div class="empty" style="margin-top:16px"><p>«Guarda tu primera sesión y aquí verás el % de logro semanal, tus marcas y el historial.»</p><div class="btns"><button class="btn pri" data-a="tab" data-id="hoy">«Ir a entrenar»</button></div></div>${pw}</div>`;
  h += `<div class="figs"><div><b>${c?.n || 0}</b><span>«sesiones esta semana»</span></div><div><b>${c ? Math.round(c.d / c.t * 100) : 0}%</b><span>«logro esta semana»</span></div><div><b>${nf(Math.round(vol / 100) / 10)} t</b><span>«levantadas esta semana»</span></div></div>
  <h2>«Logro por semana»</h2><svg class="chart" data-chart="wk" role="img" aria-label="«Porcentaje de logro por semana»"></svg>
  <h2>«Marcas»</h2><ul class="list">${best.map(b => { const df = Math.round((b.now - b.first) * 100) / 100; return `<li><button class="go" data-a="exDetail" data-id="${b.x.id}"><b>${esc(b.x.name)}</b><small>«Mejor:» ${nf(b.best)} ${CATS[b.x.cat]}${b.n > 1 ? ` · ${df > 0 ? '+' : ''}${nf(df)} «desde el inicio»` : ''}</small></button><span class="val">${nf(b.now)} ${CATS[b.x.cat]}</span></li>`; }).join('')}</ul>
  ${pw}
  <h2>«Sesiones»</h2><ul class="list">${sorted().map(l => { const t = l.entries.length, d = l.entries.filter(e => e.done).length; return `<li><button class="go" data-a="editLog" data-id="${l.id}"><b>${esc(l.rname)}</b><small>${fecha(l.date)} «· semana» ${weekOf(l.date)}${l.min ? ' · ' + hm(l.min) : ''}</small></button><span class="val">${d}/${t}</span><button class="ic" data-a="delLog" data-id="${l.id}" aria-label="«Eliminar sesión»">${ic('x')}</button></li>`; }).join('')}</ul>`;
  return h + '</div>';
}
const volume = l => l.entries.reduce((a, e) => a + (e.cat === 'Peso' ? e.sets.reduce((b, s) => b + s.w * s.r, 0) : 0), 0);

function drawCharts() {
  document.querySelectorAll('[data-chart]').forEach(svg => {
    const c = charts.get(svg.dataset.chart), W = svg.clientWidth, H = 190; if (!c || !W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const n = c.pts.length, B = H - 24, top0 = 24; let h = `<line x1="0" x2="${W}" y1="${B}" y2="${B}" stroke="var(--line)"/>`;
    if (c.type === 'bar') {
      const mx = Math.max(c.max || 0, ...c.pts.map(p => p.y), c.unit === '%' ? 100 : 1), s = W / n;
      c.pts.forEach((p, i) => {
        const bh = p.y / mx * (B - top0), x = i * s + s * .15;
        if (p.y) h += `<rect x="${x}" y="${B - bh}" width="${s * .7}" height="${bh}" rx="3" fill="${+p.l === c.now ? 'var(--red)' : 'var(--mut)'}"/><text x="${i * s + s / 2}" y="${B - bh - 5}" text-anchor="middle" style="font-stretch:70%">${nf(p.y)}</text>`;
        if (n <= 20 || i % 2 === 0) h += `<text x="${i * s + s / 2}" y="${H - 6}" text-anchor="middle" style="font-stretch:75%;${+p.l === c.now ? 'fill:var(--ink);font-weight:800' : ''}">${esc(p.l)}</text>`;
      });
    } else {
      const ys = c.pts.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys), a = c.pts[0].x, z = c.pts.at(-1).x, X = p => z > a ? 14 + (p.x - a) / (z - a) * (W - 28) : W / 2, Y = p => hi > lo ? B - 14 - (p.y - lo) / (hi - lo) * (B - top0 - 20) : (B + top0) / 2;
      h += `<polyline fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round" points="${c.pts.map(p => X(p) + ',' + Y(p)).join(' ')}"/>`;
      const top = ys.indexOf(hi);
      c.pts.forEach((p, i) => {
        h += `<circle cx="${X(p)}" cy="${Y(p)}" r="4.5" fill="var(--red)"><title>${esc(p.l)}: ${nf(p.y)} ${c.unit}</title></circle>`;
        if (i === 0 && (top !== 0) || i === top || i === n - 1 && X(p) - X(c.pts[top]) > 70) h += `<text x="${X(p)}" y="${Y(p) - 11}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" style="fill:var(--ink);font-weight:700;stroke:var(--bg);stroke-width:4;paint-order:stroke">${nf(p.y)} ${c.unit}</text>`;
      });
      h += `<text x="0" y="${H - 6}">${esc(c.pts[0].l)}</text><text x="${W}" y="${H - 6}" text-anchor="end">${esc(c.pts.at(-1).l)}</text>`;
    }
    svg.innerHTML = h;
  });
}

// ---------- Vista: Deportes ----------
const ST = ['Focus', 'Activo', 'Inactivo'];
function viewHab() {
  const now = weekOf(today()), from = Math.max(1, now > S.weeks ? now - S.weeks + 1 : 1), hrs = {};
  S.sk.forEach(s => { const k = weekOf(s.date); hrs[k] = (hrs[k] || 0) + s.min / 60; });
  charts.set('sk', { type: 'bar', unit: 'h', now, max: 2, pts: Array.from({ length: S.weeks }, (_, i) => ({ l: String(from + i), y: Math.round((hrs[from + i] || 0) * 10) / 10 })) });
  return plainTop(T('Deportes'), `${nf(Math.round((hrs[now] || 0) * 10) / 10)} «horas esta semana»`) + `<div class="pad"><ul class="list">${[...S.skills].sort((a, b) => ST.indexOf(a.state) - ST.indexOf(b.state)).map(k => {
    const l = S.sk.filter(s => s.skill === k.id), t = l.reduce((a, s) => a + s.min, 0);
    return `<li><button class="go" data-a="skill" data-id="${k.id}"><b>${esc(T(k.name))}</b><small>${esc(T(k.state))}${l.length ? ` · ${plural(l.length, T('sesión'), T('sesiones'))} · ${hm(t)}` : ''}</small></button><button class="btn ${k.state === 'Focus' ? 'pri' : ''}" data-a="logSkill" data-id="${k.id}">«Registrar»</button></li>`;
  }).join('')}</ul><div class="btns"><button class="btn wide" data-a="skillForm">${ic('plus')}«Agregar deporte»</button><button class="btn wide" data-a="near" data-id="">«Buscar centros cerca»</button></div>
  ${S.sk.length ? '<h2>«Horas por semana»</h2><svg class="chart" data-chart="sk" role="img" aria-label="«Horas de deporte por semana»"></svg>' : ''}</div>`;
}
const skText = (s, k) => [hm(s.min), s.dist && `${nf(s.dist)} ${k.unit}`, s.dist && k.unit === 'm' && `${ritmo(s.min / s.dist * 100).replace('min/km', 'min/100 m')}`, s.dist && k.unit === 'km' && ritmo(s.min / s.dist)].filter(Boolean).join(' · ');
function sheetSkill(id) {
  const k = S.skills.find(s => s.id === id), l = S.sk.filter(s => s.skill === id).sort((a, b) => b.date.localeCompare(a.date)), t = l.reduce((a, s) => a + s.min, 0) / 60, wk = new Set(l.map(s => weekOf(s.date))).size, ds = l.reduce((a, s) => a + (s.dist || 0), 0);
  const best = l.filter(s => s.dist).slice().reverse();
  charts.set('skd', { type: 'line', unit: k.unit, pts: best.map(s => ({ x: +day(s.date), l: fecha(s.date, { day: 'numeric', month: 'short' }), y: s.dist })) });
  sheet(T(k.name), `${l.length ? `<div class="figs" style="margin-top:0"><div><b>${nf(Math.round(t * 10) / 10)}</b><span>«horas en total»</span></div><div><b>${nf(Math.round(t / wk * 10) / 10)}</b><span>«horas por semana activa»</span></div>${ds ? `<div><b>${nf(k.unit === 'm' && ds >= 1000 ? Math.round(ds / 10) / 100 : ds)}</b><span>${k.unit === 'm' && ds >= 1000 ? 'km' : k.unit} «en total»</span></div>` : `<div><b>${l.length}</b><span>«sesiones»</span></div>`}</div>` : ''}
  <div class="btns"><button class="btn pri" data-a="logSkill" data-id="${id}">«Registrar sesión»</button><button class="btn" data-a="vsearch" data-t="sk" data-id="${id}" data-name="${esc(k.name)}">${ic('play')}«Buscar videos»</button><button class="btn" data-a="near" data-id="${id}">«Dónde practicar»</button><button class="btn" data-a="skillForm" data-id="${id}">«Editar»</button></div>
  <div class="vids" style="margin-top:12px">${k.videos.map((v, i) => vthumb(v, 'sk', id, i)).join('')}</div>
  ${best.length > 1 ? '<h2>«Distancia por sesión»</h2><svg class="chart" data-chart="skd" role="img" aria-label="«Distancia por sesión»"></svg>' : ''}
  <h2>«Sesiones»</h2>${l.length ? `<ul class="list">${l.map(s => `<li><button class="go" data-a="logSkill" data-id="${id}" data-s="${s.id}"><b>${esc(skText(s, k))}</b><small>${fecha(s.date)}${s.rpe ? ` «· esfuerzo» ${s.rpe}/10` : ''}${s.note ? ` · ${esc(s.note)}` : ''}</small></button><button class="ic" data-a="delSk" data-id="${s.id}" aria-label="«Eliminar»">${ic('x')}</button></li>`).join('')}</ul>` : '<p class="mut">«Todavía no hay sesiones.»</p>'}`);
}
function sheetLogSkill(id, sid) {
  const k = S.skills.find(s => s.id === id), s = S.sk.find(x => x.id === sid) || { date: today(), min: '', dist: '', rpe: '', note: '' };
  sheet(`${sid ? T('Editar sesión') : T('Registrar')}: ${T(k.name)}`, `<form data-form="sk" data-id="${id}" data-s="${sid || ''}"><div class="g2">
  <label class="f">«Fecha»<input type="date" id="k-date" required max="${today()}" value="${s.date}"></label><label class="f">«Minutos»<input id="k-min" required inputmode="decimal" value="${esc(s.min)}"></label>
  ${k.unit ? `<label class="f">«Distancia (»${k.unit})<input id="k-dist" inputmode="decimal" value="${esc(s.dist || '')}"></label>` : ''}<label class="f">«Esfuerzo (1 a 10)»<input id="k-rpe" inputmode="numeric" value="${esc(s.rpe || '')}"></label></div>
  <label class="f">«Qué trabajaste»<textarea id="k-note" rows="3">${esc(s.note)}</textarea></label><button class="btn pri wide">«Guardar»</button></form>`, () => sheetSkill(id));
}
function sheetSkillForm(id) {
  const k = S.skills.find(s => s.id === id) || { name: '', state: 'Activo', unit: '' };
  sheet(id ? T('Editar deporte') : T('Nuevo deporte'), `<form data-form="skill" data-id="${id || ''}"><label class="f">«Nombre»<input id="h-name" required value="${esc(k.name)}"></label><div class="g2">
  <label class="f">«Estado»<select id="h-state">${ST.map(s => `<option value="${s}" ${s === k.state ? 'selected' : ''}>${T(s)}</option>`).join('')}</select></label>
  <label class="f">«Qué registrar»<select id="h-unit"><option value="">«Solo tiempo»</option><option value="m" ${k.unit === 'm' ? 'selected' : ''}>«Tiempo y metros»</option><option value="km" ${k.unit === 'km' ? 'selected' : ''}>«Tiempo y km»</option></select></label></div>
  <div class="btns"><button class="btn pri">«Guardar»</button>${id ? `<button type="button" class="btn del" data-a="delSkill" data-id="${id}">«Eliminar con su historial»</button>` : ''}</div></form>`);
}

// ---------- YouTube ----------
let vt = null, vres = [];
const YC = 'nagym.busquedas';
const ytCache = { // las búsquedas repetidas no gastan cupo; se guardan 30 días
  all() { try { return JSON.parse(localStorage.getItem(YC)) || {}; } catch { return {}; } },
  get(q) { const h = this.all()[norm(q)]; return h && Date.now() - h.t < 30 * 864e5 ? h.v : null; },
  set(q, v) { const a = this.all(); a[norm(q)] = { t: Date.now(), v }; const k = Object.entries(a).sort((x, y) => y[1].t - x[1].t).slice(0, 150); try { localStorage.setItem(YC, JSON.stringify(Object.fromEntries(k))); } catch { } },
};
const vids = (t, id) => t === 'sk' ? S.skills.find(s => s.id === id)?.videos : S.ex[id]?.videos;
const ytUrl = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const ytId = s => { const m = String(s).trim().match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})|^([\w-]{11})$/); return m ? m[1] || m[2] : null; };
function sheetSearch(t, id, name, cat) {
  vt = { t, id, name, cat };
  const q = LANG === 'en' ? `${name} ${t === 'sk' ? 'technique' : 'exercise form'}` : t === 'sk' ? `${name} técnica` : `${name} técnica ejercicio`;
  sheet(t === 'any' ? T('Buscar videos') : `«Video para» ${name}`, `<form class="srch" data-form="yt"><input class="in" id="y-q" type="search" value="${esc(q)}" aria-label="«Buscar en YouTube»"><button class="btn pri">«Buscar»</button></form>
  <div id="y-res"></div>
  <h2 style="font-size:18px">«¿Ya tienes un video?»</h2><form class="srch" data-form="link"><input class="in" id="y-link" required placeholder="«Pega el enlace de YouTube»" aria-label="«Enlace de YouTube»" autocomplete="off"><button class="btn">«Guardar»</button></form>
  <a class="lnk" id="y-open" target="_blank" rel="noopener" href="${ytUrl(q)}">«Abrir la búsqueda en YouTube»</a>`);
  doSearch(q);
}
const ytDec = s => new DOMParser().parseFromString(String(s), 'text/html').documentElement.textContent;
// La clave se pide en el buscador la primera vez y se cambia en Ajustes
const ytForm = () => `<form data-form="key" class="srch"><input class="in" id="g-key" type="password" required autocomplete="off" placeholder="${ytKey() ? T('Clave guardada') : T('Pega aquí tu clave')}" aria-label="«Clave de YouTube»"><button class="btn pri">«Guardar»</button></form>
  <details style="margin-top:8px" ${ytKey() ? '' : 'open'}><summary class="lnk" style="cursor:pointer">«Cómo obtener la clave gratis»</summary><ol class="steps"><li>«Entra a» <a target="_blank" rel="noopener" href="https://console.cloud.google.com/apis/library/youtube.googleapis.com">«Google Cloud, YouTube Data API v3»</a>«, crea un proyecto y toca Habilitar.»</li><li>«En Credenciales, elige Crear credenciales y luego Clave de API.»</li><li>«En las restricciones, permite solo YouTube Data API v3 y el sitio» <b>${esc(location.origin === 'null' ? T('donde publiques la app') : location.origin + '/*')}</b>.</li><li>«Copia la clave y pégala arriba.»</li></ol><p class="mut">«Permite 100 búsquedas por día. La clave queda solo en este dispositivo: no va a tu Drive ni a los respaldos.»</p></details>`;
async function doSearch(q) {
  const box = $('#y-res'), key = ytKey(), hit = ytCache.get(q); $('#y-open').href = ytUrl(q);
  if (DEMO) { vres = DEMO.videos(vt.name); return paintRes(); }
  if (!key && !hit) {
    box.innerHTML = `<div class="empty" style="margin-top:14px"><p style="margin-bottom:12px">«Para buscar tutoriales pega tu propia clave de YouTube. Es gratis y se hace una sola vez en cada equipo.»</p>${ytForm()}</div>`; return;
  }
  box.innerHTML = '<p class="mut" style="padding:20px 0">«Buscando…»</p>';
  try {
    let items = hit;
    if (!items) {
      const u = new URL('https://www.googleapis.com/youtube/v3/search');
      u.search = new URLSearchParams({ part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '12', relevanceLanguage: LANG, q, key });
      const r = await fetch(u), j = await r.json();
      if (!r.ok) throw Object.assign(new Error(j.error?.message || r.status), { why: JSON.stringify(j.error || '') });
      items = (j.items || []).filter(i => i.id?.videoId).map(i => ({ id: i.id.videoId, title: ytDec(i.snippet.title), ch: ytDec(i.snippet.channelTitle) }));
      ytCache.set(q, items);
    }
    vres = items;
    if ($('#y-res') === box) paintRes();
  } catch (e) {
    const w = e.why || '', bad = /API key not valid|API_KEY_INVALID/i.test(w);
    const m = /quota|rateLimit/i.test(w) ? T('Se acabaron las búsquedas nuevas de hoy. Las que ya se hicieron siguen funcionando, y puedes pegar enlaces.') : bad ? T('YouTube no reconoce la clave. Cópiala completa y pégala de nuevo.') : /referer|referrer/i.test(w) ? T('La clave no permite esta dirección. Agrégala en las restricciones de la clave en Google Cloud.') : /has not been used|disabled|SERVICE_DISABLED/i.test(w) ? T('Falta habilitar “YouTube Data API v3” en tu proyecto de Google Cloud.') : navigator.onLine === false ? T('Sin conexión. Los videos necesitan internet.') : T('No se pudo buscar en YouTube. Intenta de nuevo.');
    box.innerHTML = `<div class="empty" style="margin-top:14px"><p${bad ? ' style="margin-bottom:12px"' : ''}>${m}</p>${bad ? ytForm() : ''}</div>`;
  }
}
const hasVid = v => !!vids(vt.t, vt.id)?.some(x => x.id === v.id);
function paintRes() {
  $('#y-res').innerHTML = vres.length ? `<p class="mut" style="margin-top:12px">«Resultados de YouTube.» <a target="_blank" rel="noopener" href="https://www.youtube.com/t/terms">«Términos»</a> · <a target="_blank" href="privacidad.html">«Privacidad»</a></p><div class="res">${vres.map((v, i) => `<div><button data-a="play" data-t="res" data-i="${i}"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg"><b>${esc(v.title)}</b><small>${esc(v.ch)}</small></button><button class="btn" data-a="attach" data-i="${i}" ${hasVid(v) ? 'disabled' : ''}>${hasVid(v) ? T('Guardado') : T('Guardar')}</button></div>`).join('')}</div>` : '<p class="mut" style="padding:20px 0">«Sin resultados. Prueba con otras palabras.»</p>';
}
function attach(v, then) {
  if (vt.t === 'any') return sheetAssign(v);
  if (vt.t === 'ex' && !S.ex[vt.id]) vt.id = getEx(vt.name, vt.cat || 'Peso').id; // alternativa que aún no existía
  const l = vids(vt.t, vt.id); if (!l.some(x => x.id === v.id)) l.push({ id: v.id, title: v.title, ch: v.ch || '', at: today() });
  save(); draw(); toast(`«Guardado en» ${vt.name}`); then?.();
}
function sheetAssign(v) {
  fillLists(); ui.assign = v;
  sheet(T('Guardar ejercicio'), `<p>${esc(v.title)}</p><form data-form="assign" style="margin-top:12px"><label class="f">«Ejercicio»<input id="a-name" required list="dl-ex" autocomplete="off" value="${esc(vt.name)}"></label><p class="mut">«Si no existe, se crea.»</p><div class="btns"><button class="btn pri">«Guardar»</button><button type="button" class="btn" data-a="back">«No guardar»</button></div></form>`, () => sheetSearch('any', '', vt.name));
}
function sheetPlay(t, id, i) {
  const v = t === 'res' ? vres[i] : vids(t, id)[i], back = sheetNow.fn;
  const url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id), local = DEMO || location.protocol === 'file:';
  sheet(v.title, `${local ? `<p class="empty">${DEMO ? T('Aquí se reproduce el video. En esta vista de prueba el reproductor de YouTube está bloqueado; en la app instalada funciona.') : T('YouTube no permite reproducir videos cuando la app se abre como archivo suelto. Usa la versión instalada o ábrelo en YouTube.')}</p>` : `<div class="play"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?playsinline=1&rel=0" title="${esc(v.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`}
  <div class="btns">${t !== 'res' ? '' : hasVid(v) ? '<button class="btn" disabled>«Guardado»</button>' : `<button class="btn pri" data-a="attach" data-i="${i}">${vt.t === 'sk' ? T('Guardar') : T('Guardar ejercicio')}</button><button class="btn" data-a="back">«No guardar»</button>`}<a class="btn" target="_blank" rel="noopener" href="${url}">«Abrir en YouTube»</a>${t === 'res' ? '' : `<button class="btn del" data-a="delVid" data-t="${t}" data-id="${esc(id)}" data-i="${i}">«Quitar video»</button>`}</div>`, back);
}

// ---------- Ajustes ----------
function sheetSettings() {
  const c = S.cfg, ck = (k, l) => `<li><label style="flex:1;display:flex;justify-content:space-between;align-items:center;min-height:56px">${l}<input type="checkbox" data-cfg="${k}" ${c[k] ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--ink)"></label></li>`;
  sheet(T('Ajustes'), `<label class="f">Idioma / Language<select id="g-lang"><option value="es">Español</option><option value="en" ${LANG === 'en' ? 'selected' : ''}>English</option></select></label><h2>«Cuenta»</h2><div id="g-acc">${window.Sync?.panel() || ''}</div><div class="btns"><button class="btn wide" data-a="mine">«Tus datos son tuyos: qué se guarda y qué permisos hay»</button></div><h2>«Programa»</h2><div class="g2"><label class="f">«Inicio del programa»<input type="date" id="g-start" value="${S.start}"></label><label class="f">«Semanas»<input id="g-weeks" inputmode="numeric" value="${S.weeks}"></label></div>
  <ul class="list">${ck('auto', T('Iniciar descanso al marcar una serie'))}${ck('sound', T('Sonido y vibración al terminar'))}${ck('awake', T('Mantener la pantalla encendida al entrenar'))}${ACC && !DEMO ? ck('renew', T('Renovar solo el permiso de Google')) : ''}</ul>
  <h2>«Videos de YouTube»</h2><p class="mut" style="margin-bottom:8px">«Tu clave se usa para buscar los tutoriales de tus ejercicios.»</p>${ytForm()}${ytKey() ? '<div class="btns"><button class="btn del" data-a="delKey">«Borrar clave»</button></div>' : ''}
  <h2>«Respaldo en archivo»</h2><p class="mut">«Una copia de todo en un archivo, para guardarla o cargarla en otro equipo.»</p>
  <div class="btns"><button class="btn pri" data-a="backup">«Descargar respaldo»</button><label class="btn">«Cargar respaldo»<input type="file" id="g-file" accept=".json,application/json" hidden></label></div>
  <h2>«Llevar tus sesiones a otra planilla»</h2><p class="mut">«Tus sesiones en el mismo orden de columnas que la hoja REGISTRO.»</p><div class="btns"><button class="btn" data-a="copyReg">«Copiar para pegar»</button><button class="btn" data-a="csv">«Descargar CSV»</button></div>
  <p style="margin-top:28px"><a target="_blank" href="privacidad.html">«Privacidad»</a></p>
  <div class="btns" style="margin-top:12px"><button class="btn del" data-a="reset">«Borrar todo y volver a la rutina original»</button><button class="btn del" data-a="blank">«Partir con rutinas vacías»</button></div>`);
}
function registro(raw) { // raw: números como números, para Google Sheets
  const rows = [[T('Semana'), T('Fecha'), T('Día'), T('Bloque'), T('Ejercicio'), T('Categoría'), T('Series'), 'Reps', T('Marca'), T('Unidad'), T('Logro'), T('Nota')]];
  for (const l of sorted().reverse()) for (const e of l.entries) {
    const m = mark(e), s = e.done && e.sets?.length ? e.sets : [], same = s.every(x => x.r === s[0].r);
    rows.push([weekOf(l.date), l.date.split('-').reverse().join('/'), l.rname, e.block, E(e.ex).name, e.cat, s.length || '', s.length ? same ? s[0].r : s.map(x => x.r).join(', ') : '', m == null ? '' : raw ? Math.round(m * 100) / 100 : String(Math.round(m * 100) / 100).replace('.', ','), m == null ? '' : CATS[e.cat], e.done ? '✓' : '✕', e.note || '']);
  }
  return rows;
}
function download(name, text, type) {
  if (DEMO) return toast(T('Las descargas funcionan en la app instalada'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}
const okBackup = b => b && b.v === 1 && Array.isArray(b.logs) && Array.isArray(b.routines) && Array.isArray(b.skills) && Array.isArray(b.sk) && b.ex && typeof b.ex === 'object' && /^\d{4}-\d\d-\d\d$/.test(b.start);

// ---------- Descanso, sonido y pantalla ----------
let rest = null, ac = null, lock = null;
function startRest(s) {
  if (!s) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { }
  rest = { end: Date.now() + s * 1000, rung: false }; tickRest();
}
function beep() {
  if (!S.cfg.sound) return;
  navigator.vibrate?.([200, 100, 200]);
  if (ac) [0, .25, .5].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .15); });
}
function tickRest() {
  const el = $('#rest'); if (!rest) { el.hidden = true; el.innerHTML = ''; return; }
  const l = Math.ceil((rest.end - Date.now()) / 1000);
  if (l <= 0 && !rest.rung) { rest.rung = true; beep(); }
  if (l < -8) { rest = null; return tickRest(); }
  if (!el.firstChild) el.innerHTML = `<div><b></b><button data-a="restAdd" data-s="-15">−15</button><button data-a="restAdd" data-s="15">+15</button><button data-a="restStop">«Saltar»</button></div>`;
  el.hidden = false; el.querySelector('b').textContent = l > 0 ? `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}` : T('Siguiente serie');
}
setInterval(() => rest && tickRest(), 250);
async function awake() {
  const want = S.cfg.awake && ui.tab === 'hoy' && !!S.drafts[ui.rid] && document.visibilityState === 'visible';
  try { if (want && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } else if (!want && lock) await lock.release(); } catch { }
}
document.addEventListener('visibilitychange', awake);

// ---------- Base: hojas, avisos, dibujo ----------
const sheetNow = { fn: null, back: null };
function sheet(title, html, back) {
  const d = $('#sheet');
  d.innerHTML = `<div class="sh"><header>${back ? `<button class="ic" data-a="back" aria-label="«Volver»" style="transform:rotate(-90deg)">${ic('up')}</button>` : ''}<h2 style="flex:1">${esc(tr(title))}</h2><button class="ic" data-a="close" aria-label="«Cerrar»">${ic('x')}</button></header>${html}</div>`;
  sheetNow.back = back; sheetNow.fn = null;
  if (!d.open) d.showModal();
  d.scrollTop = 0; drawCharts();
}
const remember = fn => { fn(); sheetNow.fn = fn; }; // para poder volver a esta hoja
$('#sheet').addEventListener('close', () => { if (!$('#sheet').open) $('#sheet').innerHTML = ''; draw(); }); // el aviso puede llegar cuando ya se abrió otra hoja
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet')) closeSheet(); });
const closeSheet = () => $('#sheet').open && $('#sheet').close();
let tt, undoSnap = null;
function toast(msg, undo) {
  const t = $('#toast'); clearTimeout(tt); undoSnap = undo || null;
  t.innerHTML = `<div><span>${esc(tr(msg))}</span>${undo ? '<button data-a="undo">«Deshacer»</button>' : ''}</div>`;
  if (t.showPopover) { t.popover = 'manual'; try { t.hidePopover(); } catch { } t.showPopover(); }
  tt = setTimeout(() => { t.innerHTML = ''; try { t.hidePopover?.(); } catch { } }, undo ? 7000 : 3000);
}
function undoable(msg, fn) { const snap = JSON.stringify(S); fn(); save(); draw(); toast(msg, snap); }

const TABS = [['hoy', T('Hoy'), 'bar'], ['rutinas', T('Rutinas'), 'list'], ['ejercicios', T('Ejercicios'), 'book'], ['progreso', T('Progreso'), 'chart'], ['hab', T('Deportes'), 'wave']];
const VIEWS = { hoy: viewHoy, rutinas: viewRutinas, ejercicios: viewEjercicios, progreso: viewProgreso, hab: viewHab };
function draw() {
  const gate = needLogin() ? viewGate : ACC && !S.profile ? (DEMO || Sync.state()?.at ? viewNew : viewWait) : null;
  if (gate) { if (gate === viewNew && $('#view [data-first]')) return; $('#view').innerHTML = gate(); $('#nav').innerHTML = ''; return; }
  $('#view').innerHTML = VIEWS[ui.tab]();
  $('#nav').innerHTML = TABS.map(([id, l, i]) => `<button data-a="tab" data-id="${id}" class="${ui.tab === id ? 'on' : ''}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('');
  const r = R(cur().rid); $('meta[name=theme-color]').content = ui.tab === 'hoy' && r ? colr(r.color)[0] : matchMedia('(prefers-color-scheme:dark)').matches ? '#262626' : '#161616';
  drawCharts(); awake(); window.Sync?.mark();
  const on = $('#view .chip.on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 40;
  if (!DEMO) window.Share?.check();
}
const go = t => { ui.tab = t; draw(); scrollTo(0, 0); };
addEventListener('resize', drawCharts);

// ---------- Acciones ----------
function fillSet(d, it, i) { // completa con lo sugerido; false si falta un dato
  const x = exFor(d, it), s = d.e[it.id].sets[i], g = guess(d, it, i);
  if (x.cat === 'Peso' && isNaN(num(s.w))) s.w = isNaN(num(g.w)) ? '' : String(g.w);
  if (isNaN(num(s.r))) s.r = isNaN(num(g.r)) ? '' : String(g.r);
  return s.ok = !(x.cat === 'Peso' && isNaN(num(s.w))) && num(s.r) > 0;
}
const missing = x => toast(x.cat === 'Peso' ? T('Anota kilos y repeticiones primero') : T('Anota las repeticiones primero'));
function setLang(l) { try { localStorage.setItem('nagym.idioma', l); } catch { } location.reload(); }
const A = {
  lang: (_, d) => setLang(d.id),
  tab: (_, d) => { if (ui.edit) ui.edit = null; go(d.id); },
  pick: (_, d) => { const x = daysNow().find(x => x.id === d.id); ui.rid = x.rid; ui.day = x.id; ui.open = null; draw(); },
  start: (_, d) => { ui.edit = null; ui.rid = d.id; ui.day = daysNow().find(x => x.rid === d.id)?.id || ''; ui.open = null; go('hoy'); },
  toggle: (_, d) => { const o = ui.open; ui.open = o === d.id ? null : d.id; if (o) redraw(o); redraw(d.id); },
  tickSet: (el, d) => {
    const s = touch(), it = itemOf(s, d.id), e = entryOf(s, it), i = +d.i, set = e.sets[i];
    if (set.ok) set.ok = false;
    else if (!fillSet(s, it, i)) missing(exFor(s, it));
    else if (S.cfg.auto && !ui.edit && e.sets.some(x => !x.ok)) startRest(it.rest);
    save(); redraw(it.id); awake();
  },
  tickAll: (el, d) => {
    const s = touch(), it = itemOf(s, d.id), x = exFor(s, it), e = entryOf(s, it);
    if (x.cat === 'Peso' || x.cat === 'Reps') {
      if (e.sets.every(t => t.ok)) e.sets.forEach(t => t.ok = false);
      else if (!e.sets.map((t, i) => t.ok || fillSet(s, it, i)).every(Boolean)) { const o = ui.open; ui.open = it.id; if (o && o !== it.id) redraw(o); missing(x); }
    } else e.done = !e.done;
    save(); redraw(it.id); awake();
  },
  addSet: (_, d) => { const s = touch(), it = itemOf(s, d.id); entryOf(s, it).sets.push({ w: '', r: '', ok: false }); save(); redraw(it.id); },
  delSet: (_, d) => { const s = touch(), it = itemOf(s, d.id); entryOf(s, it).sets.pop(); save(); redraw(it.id); },
  sub: (_, d) => { const s = touch(), it = itemOf(s, d.id), n = s.e[it.id]?.note; s.e[it.id] = { sub: d.n || undefined, note: n }; save(); redraw(it.id); },
  restNow: (_, d) => startRest(+d.s), restAdd: (_, d) => { if (rest) { rest.end += d.s * 1000; if (rest.end > Date.now()) rest.rung = false; tickRest(); } }, restStop: () => { rest = null; tickRest(); },
  plates: (_, d) => { const s = cur(), it = itemOf(s, d.id), e = s.e[it.id], w = e?.sets?.slice().reverse().find(x => x.w !== '')?.w || guess(s, it, 0).w || 60; sheetPlates(w); },
  addToday: () => sheetItem('hoy', -1),
  discard: () => { undoable(T('Sesión descartada'), () => delete S.drafts[ui.rid]); },
  cancelEdit: () => { ui.edit = null; go('progreso'); },
  finish,
  editLog: (_, d) => {
    const l = S.logs.find(l => l.id === d.id); if (!l) return;
    const e = {}, items = l.entries.map((en, i) => {
      const id = 'L' + i, r = R(l.rid)?.items.find(x => x.id === en.item);
      e[id] = { sets: en.cat === 'Peso' || en.cat === 'Reps' ? (en.sets?.length ? en.sets.map(s => ({ w: s.w == null ? '' : String(s.w), r: String(s.r), ok: true })) : undefined) : undefined, min: en.min ?? '', km: en.km ?? '', done: en.done, note: en.note };
      return { id, item: en.item, ex: en.ex, block: en.block, series: r?.series || '', reps: r?.reps || '', kg: r?.kg || '', rest: 0, mins: r?.mins || 0 };
    });
    ui.edit = { logId: l.id, rid: l.rid, rname: l.rname, date: l.date, e, items, extra: [] }; ui.open = null; closeSheet(); go('hoy');
  },
  delLog: (_, d) => undoable(T('Sesión eliminada'), () => S.logs = S.logs.filter(l => l.id !== d.id)),
  newRoutine: () => { const r = { id: 'r' + uid(), name: T('Nueva rutina'), color: S.routines.length % COLS.length, items: [] }; S.routines.push(r); save(); sheetRoutine(r.id); $('#r-name').select(); },
  editPlan: (_, d) => sheetPlan(d.id),
  newPlan: () => { const p = { id: 'p' + uid(), name: T('Nuevo plan'), days: [] }; S.plans.push(p); S.plan ||= p.id; save(); sheetPlan(p.id); $('#pl-name').select(); },
  usePlan: (_, d) => { S.plan = d.id; ui.rid = null; save(); draw(); toast(d.id ? T('Plan en uso') : T('Ahora Hoy muestra todas tus rutinas')); },
  addDay: (_, d) => { const p = S.plans.find(p => p.id === d.id), n = S.routines[(S.routines.findIndex(r => r.id === p.days.at(-1)?.rid) + 1) % S.routines.length]; p.days.push({ id: 'd' + uid(), rid: n.id, label: '' }); save(); keepY(() => sheetPlan(d.id)); },
  delDay: (_, d) => { S.plans.find(p => p.id === d.id).days.splice(+d.i, 1); ui.rid = null; save(); keepY(() => sheetPlan(d.id)); },
  mvDay: (_, d) => { const l = S.plans.find(p => p.id === d.id).days, i = +d.i, j = i + +d.d;[l[i], l[j]] = [l[j], l[i]]; save(); keepY(() => sheetPlan(d.id)); },
  dupPlan: (_, d) => { const p = JSON.parse(JSON.stringify(S.plans.find(p => p.id === d.id))); p.id = 'p' + uid(); p.name += T(' (copia)'); p.days.forEach(x => x.id = 'd' + uid()); S.plans.push(p); save(); sheetPlan(p.id); toast(T('Plan duplicado')); },
  delPlan: (_, d) => { closeSheet(); undoable(window.Sync?.planUrl(d.id) ? T('Plan eliminado. Tus rutinas se conservan y su planilla va a la papelera de tu Drive.') : T('Plan eliminado. Tus rutinas se conservan.'), () => { S.plans = S.plans.filter(p => p.id !== d.id); if (S.plan === d.id) S.plan = S.plans[0]?.id || ''; ui.rid = null; }); },
  editRoutine: (_, d) => sheetRoutine(d.id),
  rColor: (_, d) => { R(d.id).color = +d.i; save(); sheetRoutine(d.id); },
  mv: (_, d) => { const l = R(d.id).items, i = +d.i, j = i + +d.d, y = $('#sheet').scrollTop;[l[i], l[j]] = [l[j], l[i]]; save(); sheetRoutine(d.id); $('#sheet').scrollTop = y; },
  dupRoutine: (_, d) => { const r = JSON.parse(JSON.stringify(R(d.id))); r.id = 'r' + uid(); r.name += T(' (copia)'); r.color = S.routines.length % COLS.length; r.items.forEach(i => i.id = 'i' + uid()); S.routines.push(r); save(); sheetRoutine(r.id); toast(T('Rutina duplicada')); },
  delRoutine: (_, d) => { closeSheet(); undoable(T('Rutina eliminada. Tu historial se conserva.'), () => { S.routines = S.routines.filter(r => r.id !== d.id); S.plans = S.plans.map(p => ({ ...p, days: p.days.filter(x => x.rid !== d.id) })); delete S.drafts[d.id]; if (ui.rid === d.id) ui.rid = null; }); },
  editItem: (_, d) => sheetItem(d.id, +d.i),
  delItem: (_, d) => { closeSheet(); undoable(T('Ejercicio quitado de la rutina'), () => R(d.id).items.splice(+d.i, 1)); },
  newEx: (_, d) => { const x = getEx(d.name, 'Peso'); save(); ui.q = ''; draw(); remember(() => sheetEx(x.id)); },
  exDetail: (_, d) => remember(() => sheetEx(d.id)),
  skill: (_, d) => remember(() => sheetSkill(d.id)), logSkill: (_, d) => sheetLogSkill(d.id, d.s), skillForm: (_, d) => sheetSkillForm(d.id),
  delSk: (_, d) => { closeSheet(); undoable(T('Sesión eliminada'), () => S.sk = S.sk.filter(s => s.id !== d.id)); },
  delSkill: (_, d) => { closeSheet(); undoable(T('Deporte eliminado'), () => { S.skills = S.skills.filter(s => s.id !== d.id); S.sk = S.sk.filter(s => s.skill !== d.id); }); },
  vsearch: (_, d) => sheetSearch(d.t, d.id, d.name, d.cat),
  playList: (_, d) => sheetPlay(d.t, d.id, 0),
  play: (_, d) => {
    if (d.t !== 'res') return sheetPlay(d.t, d.id, +d.i);
    const q = $('#y-q').value, v = { ...vt }, r = vres;
    sheetPlay('res', '', +d.i);
    setBack(() => { sheetSearch(v.t, v.id, v.name, v.cat); $('#y-q').value = q; vres = r; doSearch(q); });
  },
  attach: (_, d) => attach(vres[+d.i], () => $('#y-res') ? paintRes() : closeSheet()),
  delVid: (_, d) => { closeSheet(); undoable(T('Video quitado'), () => vids(d.t, d.id).splice(+d.i, 1)); },
  settings: () => sheetSettings(),
  delKey: () => { try { localStorage.removeItem(ytSlot()); } catch { } keepY(sheetSettings); toast(T('Clave borrada')); },
  backup: () => { download(`tolift-respaldo-${today()}.json`, JSON.stringify(S), 'application/json'); },
  csv: () => download(`tolift-registro-${today()}.csv`, '\ufeff' + registro().map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv'),
  copyReg: async () => { const r = registro().slice(1); if (!r.length) return toast(T('Todavía no hay sesiones')); try { await navigator.clipboard.writeText(r.map(x => x.map(c => String(c).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n')); toast(`${plural(r.length, T('fila copiada'), T('filas copiadas'))}«. Pégalas en REGISTRO.»`); } catch { toast(T('No se pudo copiar. Usa Descargar CSV.')); } },
  reset: () => { closeSheet(); undoable(T('Todo borrado'), () => { { const p = S.profile; S = seed(); S.profile = p; } ui.rid = ui.edit = ui.open = null; }); },
  blank: () => { closeSheet(); undoable(T('Rutinas vacías. Tu historial se conserva.'), () => { S.routines = []; S.plans = []; S.plan = ''; S.drafts = {}; ui.rid = ui.edit = null; }); },
  close: closeSheet, back: () => sheetNow.back ? sheetNow.back() : closeSheet(),
  undo: () => { if (undoSnap) { S = JSON.parse(undoSnap); save(); draw(); toast(T('Listo, recuperado')); } },
};
const keepY = fn => { const y = $('#sheet').scrollTop; fn(); $('#sheet').scrollTop = y; };
function setBack(fn) {
  sheetNow.back = fn;
  const h = $('#sheet .sh>header'); if (!h.querySelector('[data-a=back]')) h.insertAdjacentHTML('afterbegin', `<button class="ic" data-a="back" aria-label="«Volver»" style="transform:rotate(-90deg)">${ic('up')}</button>`);
}
function finish() {
  const d = cur(), its = itemsOf(d); let miss = 0;
  const has = its.some(it => isDone(d.e[it.id], exFor(d, it).cat));
  if (!has) return toast(T('Marca al menos un ejercicio'));
  const sync = () => window.Sync?.tap(); // aprovecha este toque para renovar el permiso de Google si venció
  const id = d.logId || 'l' + uid(), prs = [];
  const entries = its.map(it => {
    const e = d.e[it.id] || {}, base = E(it.ex), done = isDone(e, exFor(d, it).cat), x = e.sub && done ? getEx(e.sub, base.cat) : base, cat = x.cat, o = { item: it.item || it.id, ex: x.id, block: it.block, cat, done };
    if (e.note) o.note = e.note;
    if (cat === 'Peso' || cat === 'Reps') o.sets = (e.sets || []).filter(s => s.ok && num(s.r) > 0 && (cat === 'Reps' || !isNaN(num(s.w)))).map(s => cat === 'Peso' ? { w: num(s.w), r: num(s.r) } : { r: num(s.r) });
    if (o.sets && !o.sets.length) o.done = false;
    if (cat === 'Tiempo' || cat === 'Distancia') { if (num(e.min) > 0) o.min = num(e.min); if (num(e.km) > 0) o.km = num(e.km); }
    if (!o.done) miss++;
    const m = o.done ? mark(o) : null, prev = histOf(x.id).filter(h => h.log.id !== id && h.cat === cat).map(mark).filter(v => v != null);
    if (m != null && prev.length && m > Math.max(...prev)) prs.push(`${x.name}: ${nf(m)} ${CATS[cat]} «(antes» ${nf(Math.max(...prev))})`);
    return o;
  });
  const old = S.logs.find(l => l.id === d.logId), mins = old ? old.min : Math.round((Date.now() - (d.start || Date.now())) / 6e4);
  const log = { id, rid: d.rid, rname: d.rname || daysNow().find(x => x.id === ui.day && x.rid === d.rid)?.label || R(d.rid).name, day: old ? old.day || '' : ui.day || '', date: d.date, end: old?.end || Date.now(), min: mins > 0 && mins < 300 ? mins : 0, entries };
  S.logs = S.logs.filter(l => l.id !== id); S.logs.push(log);
  if (ui.edit) { ui.edit = null; save(); go('progreso'); sync(); return toast(T('Sesión actualizada')); }
  delete S.drafts[d.rid]; ui.rid = null; ui.open = null; rest = null; tickRest(); save(); go('hoy'); sync();
  navigator.storage?.persist?.();
  const v = volume(log);
  sheet(T('Sesión guardada'), `<div class="figs" style="margin-top:0"><div><b>${entries.length - miss}/${entries.length}</b><span>«ejercicios hechos»</span></div>${log.min ? `<div><b>${log.min}</b><span>«minutos»</span></div>` : ''}${v ? `<div><b>${nf(Math.round(v))}</b><span>«kg movidos»</span></div>` : ''}</div>
  ${prs.length ? `<h2>«Nuevas marcas»</h2><ul class="list">${prs.map(p => `<li><b class="hint">${esc(p)}</b></li>`).join('')}</ul>` : ''}<div class="btns"><button class="btn pri wide" data-a="tab" data-id="progreso">«Ver progreso»</button></div>`);
}
function sheetPlates(w) {
  sheet(T('Discos por lado'), `<div class="g2"><label class="f">«Peso total (kg)»<input id="p-w" inputmode="decimal" value="${esc(w)}"></label><label class="f">«Barra (kg)»<input id="p-b" inputmode="decimal" value="${S.cfg.bar}"></label></div><div id="p-out"></div>`);
  paintPlates();
}
function paintPlates() {
  const w = num($('#p-w').value), b = num($('#p-b').value), PL = [[25, '#c4161c', 118], [20, '#1552b5', 118], [15, '#f4c20d', 104], [10, '#0b7a43', 90], [5, '#e9e9e6', 66], [2.5, '#c4161c', 52], [1.25, '#9a9a96', 42]];
  let l = Math.round((w - b) / 2 * 1000) / 1000, out = [];
  if (!(l >= 0)) return $('#p-out').innerHTML = '<p class="mut">«El total es menor que la barra.»</p>';
  for (const p of PL) while (l >= p[0]) { out.push(p); l = Math.round((l - p[0]) * 1000) / 1000; }
  $('#p-out').innerHTML = `<div class="plates" aria-hidden="true">${out.slice(0, 12).map(p => `<i style="--k:${p[1]};height:${p[2]}px"></i>`).join('')}</div><p><b>${out.length ? out.map(p => nf(p[0])).join(' + ') + T(' kg en cada lado') : T('Solo la barra')}</b></p>${l ? `<p class="mut">«Faltan» ${nf(l * 2)} «kg para llegar justo al total.»</p>` : ''}`;
}

const FORMS = {
  item: (f, btn) => {
    const v = id => $('#' + id).value.trim(), rid = f.dataset.rid, i = +f.dataset.i, name = v('i-name'); if (!name) return;
    const list = rid === 'hoy' ? null : R(rid).items, it = i >= 0 ? list[i] : { id: 'i' + uid() };
    let x = i >= 0 ? S.ex[it.ex] : null;
    if (x && norm(x.name) !== norm(name) && findEx(name)) x = findEx(name); // apunta a otro ejercicio que ya existe
    x ||= getEx(name, v('i-cat'));
    x.name = name; x.cat = $('#i-cat').value; x.alt = v('i-alt'); x.notes = v('i-notes');
    Object.assign(it, { ex: x.id, block: v('i-block') || 'Sesión', series: v('i-series'), reps: v('i-reps'), kg: v('i-kg').replace(',', '.'), rest: Math.round(num(v('i-rest'))) || 0, mins: Math.round(num(v('i-mins'))) || 0 });
    if (rid === 'hoy') { const d = touch(); if (d.logId) d.items.push(it); else d.extra.push(it); ui.open = it.id; save(); return closeSheet(); }
    if (i < 0) list.push(it);
    save();
    if (btn?.name === 'more') { sheetItem(rid, -1); toast(`${name} «agregado»`); $('#i-name').focus(); } else sheetRoutine(rid);
  },
  ex: f => {
    const x = S.ex[f.dataset.id], n = $('#x-name').value.trim(), o = findEx(n); if (!n) return;
    if (o && o !== x) return toast(T('Ya tienes otro ejercicio con ese nombre'));
    Object.assign(x, { name: n, cat: $('#x-cat').value, alt: $('#x-alt').value.trim(), notes: $('#x-notes').value.trim() }); save(); sheetEx(x.id); toast(T('Guardado'));
  },
  sk: f => {
    const min = num($('#k-min').value), rpe = Math.round(num($('#k-rpe').value)); if (!(min > 0)) return toast(T('Anota los minutos'));
    if (rpe > 10) return toast(T('El esfuerzo va de 1 a 10'));
    const o = { id: f.dataset.s || 'k' + uid(), skill: f.dataset.id, date: $('#k-date').value || today(), min, dist: num($('#k-dist')?.value) || 0, rpe: rpe || 0, note: $('#k-note').value.trim() };
    S.sk = S.sk.filter(s => s.id !== o.id); S.sk.push(o); save(); draw(); remember(() => sheetSkill(o.skill)); toast(T('Sesión guardada'));
  },
  skill: f => {
    const n = $('#h-name').value.trim(); if (!n) return; let k = S.skills.find(s => s.id === f.dataset.id);
    if (!k) S.skills.push(k = { id: 's' + uid(), videos: [] });
    Object.assign(k, { name: n, state: $('#h-state').value, unit: $('#h-unit').value }); save(); closeSheet();
  },
  yt: () => { const q = $('#y-q').value.trim(); if (q) doSearch(q); },
  link: async () => {
    const id = ytId($('#y-link').value); if (!id) return toast(T('Ese enlace no parece de YouTube'));
    let title = T('Video de YouTube'), ch = ''; const t = { ...vt };
    try { const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { signal: AbortSignal.timeout?.(4000) }); if (r.ok) { const j = await r.json(); title = j.title || title; ch = j.author_name || ''; } } catch { }
    vt = t; attach({ id, title, ch }, closeSheet);
  },
  assign: () => { const n = $('#a-name').value.trim(); if (!n) return; const x = getEx(n, 'Peso'); vt = { t: 'ex', id: x.id, name: x.name }; ui.q = ''; attach(ui.assign, () => remember(() => sheetEx(x.id))); },
  key: f => { const k = $('#g-key').value.trim(); if (!k) return; try { localStorage.setItem(ytSlot(), k); } catch { } f.closest('#y-res') ? doSearch($('#y-q').value.trim() || vt.name) : keepY(sheetSettings); toast(T('Clave guardada')); },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.dataset.a === 'tab') closeSheet();
  A[el.dataset.a]?.(el, el.dataset);
});
document.addEventListener('submit', e => { e.preventDefault(); FORMS[e.target.dataset.form]?.(e.target, e.submitter); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.f) { const s = touch(); entryOf(s, itemOf(s, d.id)).sets[+d.i][d.f] = t.value; save(); }
  else if (d.v) {
    const s = touch(), en = entryOf(s, itemOf(s, d.id)); en[d.v] = t.value;
    if (d.v !== 'note' && num(t.value) > 0) { en.done = true; const b = $(`#c-${d.id} .tick`); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); count(); }
    save();
  }
  else if (t.id === 'i-name') { const x = findEx(t.value); if (x) { $('#i-cat').value = x.cat; $('#i-alt').value = x.alt; $('#i-notes').value = x.notes; } } // ya existe: trae sus datos
  else if (t.id === 'ex-q') { ui.q = t.value; $('#ex-list').innerHTML = exList(); }
  else if (t.id === 'pl-name') { const p = S.plans.find(p => p.id === d.p); p.name = t.value.trim() || T('Sin nombre'); save(); $('#sheet h2').textContent = p.name; }
  else if (d.pd === 'label') { S.plans.find(p => p.id === d.p).days[+d.i].label = t.value.trim(); save(); }
  else if (t.id === 'r-name') { R(d.r).name = t.value.trim() || T('Sin nombre'); save(); $('#sheet h2').textContent = R(d.r).name; }
  else if (t.id === 'p-w' || t.id === 'p-b') { if (t.id === 'p-b' && num(t.value) >= 0) { S.cfg.bar = num(t.value); save(); } paintPlates(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'g-lang') setLang(t.value);
  else if (t.dataset.pd === 'rid') { S.plans.find(p => p.id === t.dataset.p).days[+t.dataset.i].rid = t.value; ui.rid = null; save(); keepY(() => sheetPlan(t.dataset.p)); }
  else if (t.dataset.cfg) { S.cfg[t.dataset.cfg] = t.checked; save(); awake(); }
  else if (t.id === 's-date' && t.value) { touch().date = t.value; save(); draw(); }
  else if (t.id === 'g-start' && t.value) { S.start = t.value; save(); draw(); }
  else if (t.id === 'g-weeks') { const n = Math.round(num(t.value)); if (n >= 1 && n <= 52) { S.weeks = n; save(); draw(); } else t.value = S.weeks; }
  else if (t.id === 'g-file' && t.files[0]) {
    try { const b = JSON.parse(await t.files[0].text()); if (!okBackup(b)) throw 0; closeSheet(); undoable(`«Respaldo cargado:» ${plural(b.logs.length, T('sesión'), T('sesiones'))}`, () => { S = { ...seed(), ...clean(b), drafts: {}, profile: clean(b).profile || S.profile }; ui.rid = ui.edit = ui.open = null; }); }
    catch { toast(T('Ese archivo no es un respaldo de tolift')); t.value = ''; }
  }
});

document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.removeAttribute('src'); }, true); // miniaturas sin conexión
if (!DEMO && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
