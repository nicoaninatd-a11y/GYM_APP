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
  vid: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>', vadd: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M12 9v6M9 12h6"/>',
  look: '<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1.1 1.6-2.2-.5-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><path d="M7.5 11.5h.01M10.5 7.5h.01M15.5 8h.01"/>', chart: '<path d="M4 20V11M10 20V4M16 20v-6M21 20H3"/>', wave: '<circle cx="17" cy="7" r="2.5"/><path d="M2 12l6-5 6 6M2 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

const CATS = { Peso: 'kg', Reps: 'reps', Tiempo: 'min', Distancia: 'km', 'Solo logro': '' };
const COLS = [['#c4161c', '#fff'], ['#1552b5', '#fff'], ['#f4c20d', '#161616'], ['#0b7a43', '#fff'], ['#4a4d52', '#fff'], ['#d9560b', '#fff'], ['#7d2e8d', '#fff'], ['#0a7f8c', '#fff']];

// ---------- Datos ----------
const DEMO = window.NADEMO; // solo existe en la vista de prueba
const ACK = DEMO ? 'nagym.demo.cuenta' : 'nagym.cuenta';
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
try { Object.keys(localStorage).filter(k => /^nagym\.(youtube|busquedas)/.test(k)).forEach(k => localStorage.removeItem(k)); } catch { } // claves y búsquedas de YouTube de versiones anteriores: ya no se usan

const ui = { tab: 'hoy', rid: null, open: null, edit: null, q: '', more: {} };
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

// ---------- Orden de las pantallas: lo principal a la vista, lo demás en "Más opciones" ----------
const more = (k, t, html, sub = '') => `<details class="more" ${k ? `data-more="${k}"` : 'open'} ${ui.more[k] ? 'open' : ''}><summary><span>${t}${sub ? ` <small>${sub}</small>` : ''}</span></summary><div>${html}</div></details>`;
const tools = () => `<span class="tools"><button class="ic" data-a="look" aria-label="«Apariencia»">${ic('look')}</button><button class="ic" data-a="settings" aria-label="«Ajustes»">${ic('gear')}</button></span>`;
const topBar = (left = '<b class="wm">tolift</b>') => `<div class="bar pad">${left}${tools()}</div>`;
document.addEventListener('toggle', e => { const k = e.target.dataset?.more; if (k) ui.more[k] = e.target.open; }, true);

// ---------- Vista: Hoy ----------
const planBar = () => topBar(`<label class="planb"><span>«Plan en uso»</span><select id="h-plan-now">${S.plans.map(p => `<option value="${p.id}" ${p.id === S.plan ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}<option value="" ${planOf() ? '' : 'selected'}>«Sin plan: todas mis rutinas»</option><option value="+">«Crear otro plan…»</option></select></label>`);
const wbr = s => esc(s).replace(/\//g, '/<wbr>');
function viewHoy() {
  if (!S.routines.length) return `${plainTop(T('Hoy'))}<div class="pad"><div class="empty" style="margin-top:16px"><p>«No tienes rutinas todavía.»</p><div class="btns"><button class="btn pri" data-a="newRoutine">«Crear rutina»</button></div></div>${hoySkills()}</div>`;
  if (!ui.edit && !R(ui.rid)) { const n = nextDay(); ui.rid = n.rid; ui.day = n.id; }
  const dn = !ui.edit && daysNow().find(x => x.id === ui.day && x.rid === ui.rid);
  const d = cur(), r = R(d.rid), its = itemsOf(d), [c, cf] = colr(r?.color ?? 4);
  const n = its.filter(it => fullDone(d.e[it.id], exFor(d, it).cat)).length;
  const w = weekOf(d.date);
  let blk = null, h = (ui.edit ? topBar() : planBar()) + `<header class="top pad" style="--c:${c};--cf:${cf}"><div class="disc" style="--p:${its.length ? n / its.length * 100 : 0}">${Look.scene()}${Look.mover()}<b id="cnt">${n}/${its.length}<span>«hechos»</span></b></div>
  <div class="row1"><small>${w < 1 ? T('Antes del programa') : w > S.weeks ? `«Semana» ${w} «(programa de» ${S.weeks})` : `«Semana» ${w} «de» ${S.weeks}`}</small></div>
  <h1 class="${Math.max(...(d.rname || dn?.label || r?.name || '').split(/[\s/]/).map(t => t.length)) > 8 ? 'long' : ''}">${wbr(d.rname || dn?.label || r?.name || 'Sesión')}</h1><p class="sub">${ui.edit ? T('Editando la sesión del ') : ''}${fecha(d.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p></header><div class="pad"><button id="sync-bar" class="btn wide" data-a="syncNow" hidden style="margin-top:14px">«Sincronizar con Google»</button>${DEMO ? '<p class="mut" style="padding-top:12px">«Vista de prueba: las sesiones anteriores son inventadas.»</p>' : ''}`;
  if (!ui.edit) h += `<div class="chips" role="group" aria-label="«Rutina»">${daysNow().map(x => `<button class="chip ${x === dn || x.id === dn?.id ? 'on' : ''}" aria-pressed="${x.id === dn?.id}" style="--k:${colr(R(x.rid).color)[0]}" data-a="pick" data-id="${x.id}">${esc(dayName(x))}</button>`).join('')}</div>${hoySkills()}`;
  for (const it of its) {
    if (it.block !== blk) h += `<h2 class="blk">${esc(T(blk = it.block))}</h2>`;
    h += card(d, it);
  }
  const fe = `<label class="f">«Fecha de la sesión»<input type="date" id="s-date" value="${d.date}" max="${today()}"></label>`;
  h += `<div class="btns" style="margin-top:16px"><button class="btn pri wide" data-a="finish">${ic('check')}${ui.edit ? T('Guardar cambios') : T('Terminar y guardar sesión')}</button>${ui.edit ? '<button class="btn wide" data-a="cancelEdit">«Cancelar»</button>' : ''}</div>
  ${more('hoy', '«Más opciones»', `${fe}<button class="btn wide" data-a="addToday">${ic('plus')}«Agregar ejercicio solo a esta sesión»</button>${!ui.edit && S.drafts[d.rid] ? '<button class="btn wide del" data-a="discard" style="margin-top:8px">«Descartar lo anotado»</button>' : ''}`)}</div>`;
  return h;
}
function card(d, it) {
  const x = exFor(d, it), e = d.e[it.id], open = ui.open === it.id, last = lastOf(x.id, d.logId), done = fullDone(e, x.cat);
  let h = `<article class="ex" id="c-${it.id}"><header><button class="tick ${done ? 'on' : ''}" data-a="tickAll" data-id="${it.id}" aria-pressed="${done}" aria-label="«Marcar» ${esc(x.name)}"><i>${ic('check')}</i></button>
  <button class="tg" data-a="toggle" data-id="${it.id}" aria-expanded="${open}"><b>${esc(x.name)}</b><small>${esc(planText(it)) || esc(T(x.cat))}</small></button>
  <button class="ic" data-a="${x.videos.length ? 'playList' : 'addLink'}" data-t="ex" data-id="${esc(x.id)}" data-name="${esc(x.name)}" data-cat="${esc(x.cat)}" aria-label="${x.videos.length ? T('Ver video guía') : T('Agregar enlace de video')}" ${x.videos.length ? '' : 'style="opacity:.55"'}>${ic(x.videos.length ? 'vid' : 'vadd')}</button></header>`;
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
    h += `<button class="lnk" data-a="addSet" data-id="${it.id}">${ic('plus')}«Serie»</button>${en.sets.length > 1 ? `<button class="lnk" data-a="delSet" data-id="${it.id}">«Quitar serie»</button>` : ''}`;
  } else if (x.cat !== 'Solo logro') {
    const f = (k, l) => `<label class="f">${l}<input class="in" inputmode="decimal" autocomplete="off" data-id="${it.id}" data-v="${k}" value="${esc(e?.[k] ?? '')}" placeholder="${esc(last?.[k] ?? (k === 'min' && it.mins ? it.mins : ''))}"></label>`;
    h += `<div class="g2">${x.cat === 'Distancia' ? f('km', T('Kilómetros')) : ''}${f('min', T('Minutos'))}</div>`;
  }
  const alts = E(it.ex).alt.split(',').map(s => s.trim()).filter(Boolean); let m = '';
  if (alts.length) m += `<p class="lbl">«Cambiar por»</p><div class="chips" style="padding:0 0 4px"><button class="chip flat ${e?.sub ? '' : 'on'}" data-a="sub" data-id="${it.id}" data-n="" style="${e?.sub ? 'background:var(--bg)' : ''}">${esc(E(it.ex).name)}</button>${alts.map(a => `<button class="chip flat ${e?.sub === a ? 'on' : ''}" style="${e?.sub === a ? '' : 'background:var(--bg)'}" data-a="sub" data-id="${it.id}" data-n="${esc(a)}">${esc(a)}</button>`).join('')}</div>`;
  m += `<p class="lbl">«Nota»</p><input class="in" data-id="${it.id}" data-v="note" value="${esc(e?.note ?? '')}" placeholder="«Nota (opcional)»" aria-label="«Nota»">`;
  const b2 = (a, t) => `<button class="btn" style="background:var(--bg)" ${a}>${t}</button>`;
  m += `<div class="duo">${it.rest ? b2(`data-a="restNow" data-s="${it.rest}"`, `«Descansar» ${seg(it.rest)}`) : ''}${x.cat === 'Peso' ? b2(`data-a="plates" data-id="${it.id}"`, '«Discos»') : ''}${S.ex[x.id] ? b2(`data-a="exDetail" data-id="${x.id}"`, '«Ver progreso»') : ''}${b2(`data-a="addLink" data-t="ex" data-id="${esc(x.id)}" data-name="${esc(x.name)}" data-cat="${esc(x.cat)}"`, x.videos.length ? T('Agregar otro video') : T('Agregar enlace de video'))}</div>`;
  if (x.videos.length) m += `<div class="vids" style="margin-top:12px">${x.videos.map((v, i) => vthumb(v, 'ex', x.id, i)).join('')}</div>`;
  h += more('c' + it.id, '«Más opciones»', m, e?.note ? `· ${esc(e.note)}` : '');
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
const plainTop = (t, sub = '') => `${topBar()}<header class="top plain pad"><div class="stage">${Look.scene()}</div><h1>${t}</h1>${sub ? `<p class="sub" style="margin-top:8px">${sub}</p>` : ''}</header>`;
function viewRutinas() {
  return plainTop(T('Rutinas'), T('Elige una y empieza.')) + `<div class="pad start"><ul class="list tl">${S.routines.map(r => {
    const m = r.items.reduce((a, i) => a + i.mins, 0), l = sorted().find(l => l.rid === r.id);
    return `<li><button class="go rt" data-a="editRoutine" data-id="${r.id}"><i class="dot" style="--k:${colr(r.color)[0]}"></i><span><b>${wbr(r.name)}</b><small>${plural(r.items.length, T('ejercicio'), T('ejercicios'))}${m ? ` · ${hm(m)}` : ''}${l ? ` «· última:» ${fecha(l.date, { day: 'numeric', month: 'short' })}` : ''}</small></span></button><button class="btn" data-a="start" data-id="${r.id}">«Entrenar»</button></li>`;
  }).join('')}</ul><div class="duo"><button class="btn pri" data-a="newRoutine">${ic('plus')}«Nueva rutina»</button><button class="btn" data-a="coach">«Asesoría con IA»</button></div>
  <h2>«Planes de entrenamiento»</h2><p class="mut">«Un plan ordena tus rutinas por días. La pestaña Hoy sigue el plan en uso.»</p>
  <ul class="list">${S.plans.map(p => `<li><button class="go" data-a="editPlan" data-id="${p.id}"><b>${esc(p.name)}</b><small class="cut">${plural(p.days.length, T('día'), T('días'))}${p.days.length ? ' · ' + p.days.map(d => esc(dayName(d))).filter(Boolean).join(', ') : ''}</small></button>${p.id === S.plan ? '<span class="hint">«En uso»</span>' : `<button class="btn" data-a="usePlan" data-id="${p.id}">«Usar»</button>`}</li>`).join('')}</ul>
  <div class="btns"><button class="btn wide" data-a="newPlan">${ic('plus')}«Nuevo plan»</button></div>
  ${more('rut', '«Más opciones»', `<div class="btns"><button class="btn wide" data-a="shImport">«Importar con un enlace»</button>${S.plan ? '<button class="btn wide" data-a="usePlan" data-id="">«Entrenar sin plan»</button>' : ''}${S.adv.length ? `<button class="btn wide" data-a="advList">${plural(S.adv.length, T('asesoría guardada'), T('asesorías guardadas'))}</button>` : ''}</div>`)}</div>`;
}
function sheetPlan(id) {
  const p = S.plans.find(p => p.id === id); p.days = p.days.filter(d => R(d.rid)); // la rutina pudo borrarse en otro equipo
  sheet(p.name, `<label class="f">«Nombre del plan»<input id="pl-name" maxlength="60" data-p="${id}" value="${esc(p.name)}"></label>
  <h2>«Días»</h2>${p.days.length ? '' : '<p class="empty">«Agrega el primer día y elige su rutina.»</p>'}
  <div>${p.days.map((d, i) => `<div class="day"><header><b>«Día» ${i + 1}</b><button class="ic" data-a="mvDay" data-id="${id}" data-i="${i}" data-d="-1" aria-label="«Subir»" ${i ? '' : 'disabled style="opacity:.25"'}>${ic('up')}</button><button class="ic" data-a="mvDay" data-id="${id}" data-i="${i}" data-d="1" aria-label="«Bajar»" ${i < p.days.length - 1 ? '' : 'disabled style="opacity:.25"'}>${ic('down')}</button><button class="ic" data-a="delDay" data-id="${id}" data-i="${i}" aria-label="«Quitar día»">${ic('x')}</button></header><div class="g2" style="gap:8px"><input class="in" data-p="${id}" data-i="${i}" data-pd="label" maxlength="60" value="${esc(d.label)}" placeholder="${esc(R(d.rid)?.name || '')}" aria-label="«Nombre del día» ${i + 1}"><select class="in" data-p="${id}" data-i="${i}" data-pd="rid" aria-label="«Rutina del día» ${i + 1}">${S.routines.map(r => `<option value="${r.id}" ${r.id === d.rid ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div></div>`).join('')}</div>
  <p class="mut" style="margin-top:8px">«El nombre del día es opcional, por ejemplo “Lunes, fuerza”. Una rutina puede repetirse en varios días.»</p>
  <div class="btns">${S.routines.length ? `<button class="btn pri wide" data-a="addDay" data-id="${id}">${ic('plus')}«Agregar día»</button>` : '<p class="mut">«Primero crea una rutina.»</p>'}</div>${planSkills(id)}<div style="margin-top:24px"></div>${more('plan', '«Más opciones»', `<div class="duo">${p.days.length ? `<button class="btn w2" data-a="coachFor" data-id="p:${id}">«Asesoría con IA para este plan»</button>` : ''}${window.Sync?.planUrl(id) ? `<a class="btn" target="_blank" rel="noopener" href="${Sync.planUrl(id)}">«Abrir en Sheets»</a>` : ''}<button class="btn" data-a="share" data-id="p:${id}">«Compartir»</button><button class="btn" data-a="dupPlan" data-id="${id}">«Duplicar»</button><button class="btn del" data-a="delPlan" data-id="${id}">«Eliminar plan»</button></div>`)}`);
}
function sheetRoutine(id) {
  const r = R(id);
  sheet(r.name, `<label class="f">«Nombre»<input id="r-name" data-r="${id}" value="${esc(r.name)}"></label>
  <ul class="list">${r.items.map((it, i) => `<li><button class="go rt ${ui.order ? '' : 'nx'}" data-a="editItem" data-id="${id}" data-i="${i}"><span><b>${esc(E(it.ex).name)}</b><small>${esc([T(it.block), planText(it)].filter(Boolean).join(' · '))}</small></span></button>
  ${ui.order ? `<button class="ic" data-a="mv" data-id="${id}" data-i="${i}" data-d="-1" aria-label="«Subir»" ${i ? '' : 'disabled style="opacity:.25"'}>${ic('up')}</button><button class="ic" data-a="mv" data-id="${id}" data-i="${i}" data-d="1" aria-label="«Bajar»" ${i < r.items.length - 1 ? '' : 'disabled style="opacity:.25"'}>${ic('down')}</button>` : ''}</li>`).join('')}</ul>
  ${r.items.length ? '' : '<p class="empty">«Agrega el primer ejercicio.»</p>'}
  <div class="btns"><button class="btn pri wide" data-a="editItem" data-id="${id}" data-i="-1">${ic('plus')}«Agregar ejercicio»</button>${r.items.length > 1 ? `<button class="btn wide" data-a="order" data-id="${id}" aria-pressed="${!!ui.order}">${ui.order ? T('Listo, ya está en orden') : T('Cambiar el orden')}</button>` : ''}</div>
  ${more('rutina', '«Más opciones»', `<p class="lbl">«Color»</p><div class="chips" style="padding:0;flex-wrap:wrap" role="group" aria-label="«Color»">${COLS.map((c, i) => `<button class="ic" data-a="rColor" data-id="${id}" data-i="${i}" aria-label="«Color» ${i + 1}" aria-pressed="${r.color === i}" style="${r.color === i ? 'box-shadow:inset 0 0 0 3px var(--ink)' : ''}"><i class="dot" style="--k:${c[0]};margin:0"></i></button>`).join('')}</div>
  <div class="duo">${r.items.length ? `<button class="btn w2" data-a="coachFor" data-id="r:${id}">«Asesoría con IA para esta rutina»</button><button class="btn" data-a="share" data-id="r:${id}">«Compartir»</button>` : ''}<button class="btn" data-a="dupRoutine" data-id="${id}">«Duplicar»</button><button class="btn del w2" data-a="delRoutine" data-id="${id}">«Eliminar rutina»</button></div>`)}`);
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
  <div class="g2"><label class="f">«Series»<input id="i-series" value="${esc(it.series)}"></label><label class="f">«Reps»<input id="i-reps" value="${esc(it.reps)}"></label>
  <label class="f">«Peso (kg)»<input id="i-kg" inputmode="decimal" value="${esc(it.kg)}"></label><label class="f">«Descanso (seg)»<input id="i-rest" inputmode="numeric" value="${it.rest || ''}"></label></div>
  <label class="f">«Qué se mide»${catSel('i-cat', x.cat)}</label>
  ${more('item', '«Más opciones»', `<div class="g2"><label class="f">«Bloque»<input id="i-block" list="dl-bl" value="${esc(it.block)}"></label><label class="f">«Duración (min)»<input id="i-mins" inputmode="numeric" value="${it.mins || ''}"></label></div>
  <label class="f">«Alternativas»<input id="i-alt" value="${esc(x.alt)}" placeholder="«Separadas por coma»"></label>
  <label class="f" style="margin:0">«Descripción (opcional)»<textarea id="i-notes" rows="2">${esc(x.notes)}</textarea></label>`)}
  ${it.ex ? '<p class="mut" style="margin-top:12px">«Si cambias el nombre, se conserva el historial del ejercicio.»</p>' : ''}
  <div class="btns"><button class="btn pri wide" name="ok">«Guardar»</button>${it.ex ? `<button type="button" class="btn del wide" data-a="delItem" data-id="${rid}" data-i="${i}">«Quitar de la rutina»</button>` : rid === 'hoy' ? '' : '<button class="btn wide" name="more">«Guardar y agregar otro»</button>'}</div></form>`, rid === 'hoy' ? null : () => sheetRoutine(rid));
}

// ---------- Vista: Ejercicios ----------
function viewEjercicios() {
  return plainTop(T('Ejercicios'), T('Tu lista de ejercicios con sus videos de YouTube.')) + `<div class="pad" style="padding-top:16px"><button class="btn pri wide" data-a="newEx">${ic('plus')}«Agregar ejercicio»</button><div class="srch" style="margin-top:12px"><input class="in" id="ex-q" type="search" placeholder="«Buscar en mi lista»" aria-label="«Buscar en mi lista»" value="${esc(ui.q)}" autocomplete="off"></div><div id="ex-list">${exList()}</div></div>`;
}
function exList() { // primero la lista de la persona (con enlace); después los ejercicios de sus rutinas que aún no tienen
  const q = norm(ui.q), l = Object.values(S.ex).filter(e => norm(e.name + ' ' + e.notes).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const mine = l.filter(e => e.videos.length), rest = l.filter(e => !e.videos.length);
  const row = e => {
    const last = lastOf(e.id), m = last && mark(last), v = e.videos.length, d = `data-t="ex" data-id="${e.id}" data-name="${esc(e.name)}" data-cat="${esc(e.cat)}"`;
    return `<li><button class="go" data-a="exDetail" data-id="${e.id}"><b>${esc(e.name)}</b><small class="cut">${esc(e.notes || T(e.cat))}</small></button>${m != null ? `<span class="val">${nf(m)} ${CATS[last.cat]}</span>` : ''}<button class="ic" data-a="${v ? 'playList' : 'addLink'}" ${d} aria-label="${v ? T('Ver video de') : T('Agregar enlace a')} ${esc(e.name)}">${ic(v ? 'vid' : 'vadd')}</button></li>`;
  };
  if (q && !l.length) return `<p class="mut" style="margin-top:16px">«No tienes un ejercicio con ese nombre.»</p><div class="btns"><button class="btn" data-a="newEx" data-name="${esc(ui.q.trim())}">${ic('plus')}«Agregar “»${esc(ui.q.trim())}”</button></div>`;
  return (mine.length ? `<h2>«Mis ejercicios»</h2><ul class="list">${mine.map(row).join('')}</ul>` : q ? '' : '<div class="empty" style="margin-top:16px"><p>«Tu lista está vacía. Agrega un ejercicio con su nombre y pega el enlace de YouTube que quieras guardar.»</p></div>')
    + (rest.length ? `<div style="margin-top:24px">${more(q ? '' : 'exr', '«Sin enlace todavía»', `<ul class="list">${rest.map(row).join('')}</ul>`, `(${rest.length})`)}</div>` : '');
}
const charts = new Map();
const short = (k, rows, n = 5) => `<ul class="list">${rows.slice(0, n).join('')}</ul>${rows.length > n ? more(k, T('Ver todo'), `<ul class="list">${rows.slice(n).join('')}</ul>`, `(${rows.length})`) : ''}`; // listas largas: primero lo más reciente
function sheetEx(id) {
  const x = E(id), hs = histOf(id), u = CATS[x.cat], ms = hs.filter(h => mark(h) != null && h.cat === x.cat), best = ms.length ? Math.max(...ms.map(mark)) : null;
  charts.set('ex', { type: 'line', unit: u, pts: ms.slice().reverse().map(h => ({ x: +day(h.log.date), l: fecha(h.log.date, { day: 'numeric', month: 'short' }), y: mark(h) })) });
  const rm = x.cat === 'Peso' ? Math.max(0, ...hs.map(rm1)) : 0;
  sheet(x.name, `${x.notes ? `<p>${esc(x.notes)}</p>` : ''}
  <div class="vids">${x.videos.map((v, i) => vthumb(v, 'ex', id, i)).join('')}</div>
  <button class="btn wide" data-a="addLink" data-t="ex" data-id="${id}" data-name="${esc(x.name)}">${ic('plus')}${x.videos.length ? T('Agregar otro video') : T('Agregar enlace de video')}</button>
  <h2>«Progreso»</h2>${hs.length ? `${best != null ? `<div class="figs" style="margin:0 0 12px"><div><b>${nf(best)}</b><span>«mejor marca (»${u})</span></div>${rm ? `<div><b>${nf(Math.round(rm))}</b><span>«1RM estimado (kg)»</span></div>` : ''}<div><b>${hs.length}</b><span>«veces hecho»</span></div></div>` : ''}
  ${ms.length > 1 ? '<svg class="chart" data-chart="ex" role="img" aria-label="«Marca por sesión»"></svg>' : ''}
  ${short('exh', hs.slice(0, 30).map(h => `<li><button class="go" data-a="editLog" data-id="${h.log.id}"><b>${esc(entryText(h))}</b><small>${fecha(h.log.date)} · ${esc(h.log.rname)}${h.note ? ` · ${esc(h.note)}` : ''}</small></button></li>`), 3)}` : '<p class="mut">«Aparecerá cuando registres la primera sesión con este ejercicio.»</p>'}
  <div style="margin-top:24px">${more('exd', '«Editar ejercicio»', `<form data-form="ex" data-id="${id}"><label class="f">«Nombre»<input id="x-name" required value="${esc(x.name)}"></label><div class="g2"><label class="f">«Qué se mide»${catSel('x-cat', x.cat)}</label><label class="f">«Alternativas»<input id="x-alt" value="${esc(x.alt)}"></label></div>
  <label class="f">«Descripción (opcional)»<textarea id="x-notes" rows="2">${esc(x.notes)}</textarea></label><div class="btns"><button class="btn pri wide">«Guardar datos»</button>${exUsed(id) ? '' : `<button type="button" class="btn del wide" data-a="delEx" data-id="${id}">«Eliminar ejercicio»</button>`}</div></form>`)}</div>`);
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
  <h2>«Marcas»</h2>${short('mar', best.map(b => { const df = Math.round((b.now - b.first) * 100) / 100; return `<li><button class="go" data-a="exDetail" data-id="${b.x.id}"><b>${esc(b.x.name)}</b><small>«Mejor:» ${nf(b.best)} ${CATS[b.x.cat]}${b.n > 1 ? ` · ${df > 0 ? '+' : ''}${nf(df)} «desde el inicio»` : ''}</small></button><span class="val">${nf(b.now)} ${CATS[b.x.cat]}</span></li>`; }))}
  <h2>«Sesiones»</h2>${short('ses', sorted().map(l => { const t = l.entries.length, d = l.entries.filter(e => e.done).length; return `<li><button class="go" data-a="editLog" data-id="${l.id}"><b>${esc(l.rname)}</b><small>${fecha(l.date)} «· semana» ${weekOf(l.date)}${l.min ? ' · ' + hm(l.min) : ''}</small></button><span class="val">${d}/${t}</span><button class="ic" data-a="delLog" data-id="${l.id}" aria-label="«Eliminar sesión»">${ic('x')}</button></li>`; }))}
  ${pw}`;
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
        if (p.y) h += `<rect x="${x}" y="${B - bh}" width="${s * .7}" height="${bh}" rx="3" fill="${+p.l === c.now ? 'var(--ch)' : 'var(--mut)'}"/><text x="${i * s + s / 2}" y="${B - bh - 5}" text-anchor="middle" style="font-stretch:70%">${nf(p.y)}</text>`;
        if (n <= 20 || i % 2 === 0) h += `<text x="${i * s + s / 2}" y="${H - 6}" text-anchor="middle" style="font-stretch:75%;${+p.l === c.now ? 'fill:var(--ink);font-weight:800' : ''}">${esc(p.l)}</text>`;
      });
    } else {
      const ys = c.pts.map(p => p.y), lo = Math.min(...ys), hi = Math.max(...ys), a = c.pts[0].x, z = c.pts.at(-1).x, X = p => z > a ? 14 + (p.x - a) / (z - a) * (W - 28) : W / 2, Y = p => hi > lo ? B - 14 - (p.y - lo) / (hi - lo) * (B - top0 - 20) : (B + top0) / 2;
      h += `<polyline fill="none" stroke="var(--ch)" stroke-width="3" stroke-linejoin="round" points="${c.pts.map(p => X(p) + ',' + Y(p)).join(' ')}"/>`;
      const top = ys.indexOf(hi);
      c.pts.forEach((p, i) => {
        h += `<circle cx="${X(p)}" cy="${Y(p)}" r="4.5" fill="var(--ch)"><title>${esc(p.l)}: ${nf(p.y)} ${c.unit}</title></circle>`;
        if (i === 0 && (top !== 0) || i === top || i === n - 1 && X(p) - X(c.pts[top]) > 70) h += `<text x="${X(p)}" y="${Y(p) - 11}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" style="fill:var(--ink);font-weight:700;stroke:var(--bg);stroke-width:4;paint-order:stroke">${nf(p.y)} ${c.unit}</text>`;
      });
      h += `<text x="0" y="${H - 6}">${esc(c.pts[0].l)}</text><text x="${W}" y="${H - 6}" text-anchor="end">${esc(c.pts.at(-1).l)}</text>`;
    }
    svg.innerHTML = h;
  });
}

// ---------- Vista: Habilidades ----------
/* Una habilidad se registra por separado o junto a un plan. Puede tener entrenamientos (por ejemplo "HIIT sesión 1") con sus enlaces y ejercicios.
   Campos opcionales, para no tocar lo ya guardado: reps (cuenta repeticiones), opts (entrenamientos), plan ('*' = el que esté en uso) y wd (días: d 0 = lunes, o = entrenamiento). */
const ST = ['Focus', 'Activo', 'Inactivo'];
const SK = id => S.skills.find(k => k.id === id), optOf = (k, id) => k.opts?.find(o => o.id === id);
const counts = k => k.reps ?? /box|hiit|cross|calis|funcional/.test(norm(k.name));
const wdName = (i, w = 'long') => new Date(2024, 0, 1 + i).toLocaleDateString(LOC, { weekday: w }), wdOf = s => (day(s).getDay() + 6) % 7;
const planFor = k => k.plan === '*' || S.plans.some(p => p.id === k.plan) ? k.plan : '';
const linked = (k, pid) => !!planFor(k) && (k.plan === '*' || k.plan === pid);
const planText2 = k => planFor(k) ? `${k.plan === '*' ? T('Junto al plan en uso') : T('Junto a ') + S.plans.find(p => p.id === k.plan).name} · ${k.wd?.length ? k.wd.map(w => wdName(w.d, 'short')).join(', ') : T('elige los días')}` : T('Por separado');
const sksOf = id => S.sk.filter(s => s.skill === id).sort((a, b) => b.date.localeCompare(a.date));
function hoySkills() { // habilidades que tocan hoy junto al plan en uso
  const t = today(), l = S.skills.filter(k => linked(k, S.plan)).flatMap(k => (k.wd || []).filter(w => w.d === wdOf(t)).map(w => [k, optOf(k, w.o)]));
  return l.length ? `<h2 class="blk">«Habilidades de hoy»</h2><ul class="list hs">${l.map(([k, o]) => {
    const s = S.sk.find(s => s.skill === k.id && s.date === t && (!o || s.opt === o.id));
    return `<li><button class="go rt" data-a="${o ? 'opt' : 'skill'}" data-id="${k.id}" data-o="${o?.id || ''}">${Look.badge(k.name)}<span><b>${esc(o?.name || T(k.name))}</b><small>${esc(s ? skText(s, k) : o ? T(k.name) : T('Sesión libre'))}</small></span></button><button class="btn" data-a="logSkill" data-id="${k.id}" data-o="${o?.id || ''}" data-s="${s?.id || ''}">${s ? ic('check') + T('Hecha') : T('Registrar')}</button></li>`;
  }).join('')}</ul>` : '';
}
function viewHab() {
  const now = weekOf(today()), from = Math.max(1, now > S.weeks ? now - S.weeks + 1 : 1), hrs = {};
  S.sk.forEach(s => { const k = weekOf(s.date); hrs[k] = (hrs[k] || 0) + s.min / 60; });
  charts.set('sk', { type: 'bar', unit: 'h', now, max: 2, pts: Array.from({ length: S.weeks }, (_, i) => ({ l: String(from + i), y: Math.round((hrs[from + i] || 0) * 10) / 10 })) });
  return plainTop(T('Habilidades'), `${nf(Math.round((hrs[now] || 0) * 10) / 10)} ${Math.round((hrs[now] || 0) * 10) === 10 ? '«hora esta semana»' : '«horas esta semana»'}`) + `<div class="pad start"><button class="btn pri wide" data-a="skillForm">${ic('plus')}«Agregar habilidad»</button><ul class="list tl" style="margin-top:12px">${[...S.skills].sort((a, b) => ST.indexOf(a.state) - ST.indexOf(b.state)).map(k => {
    const l = S.sk.filter(s => s.skill === k.id), n = k.opts?.length;
    return `<li><button class="go rt" data-a="skill" data-id="${k.id}">${Look.badge(k.name)}<span><b>${esc(T(k.name))}</b><small>${[esc(T(k.state)), n && plural(n, T('entrenamiento'), T('entrenamientos')), l.length && plural(l.length, T('sesión'), T('sesiones'))].filter(Boolean).join(' · ')}</small></span></button><button class="btn" data-a="logSkill" data-id="${k.id}">«Registrar»</button></li>`;
  }).join('')}</ul>
  ${S.sk.length ? '<h2>«Horas por semana»</h2><svg class="chart" data-chart="sk" role="img" aria-label="«Horas de habilidades por semana»"></svg>' : ''}<div class="btns"><button class="btn wide" data-a="near" data-id="">«Buscar centros cerca»</button></div></div>`;
}
const skText = (s, k) => [s.min && hm(s.min), s.dist && `${nf(s.dist)} ${k.unit}`, s.min && s.dist && k.unit === 'm' && `${ritmo(s.min / s.dist * 100).replace('min/km', 'min/100 m')}`, s.min && s.dist && k.unit === 'km' && ritmo(s.min / s.dist), s.reps?.length && !s.min && !s.dist && `${nf(s.reps.reduce((a, x) => a + x.r, 0))} reps`].filter(Boolean).join(' · ');
const skRow = (s, k, solo) => { // solo: dentro de la ficha de un entrenamiento, no hace falta repetir su nombre
  const n = !solo && s.opt && (optOf(k, s.opt)?.name || s.on);
  return `<li><button class="go" data-a="logSkill" data-id="${k.id}" data-s="${s.id}"><b>${esc([n, skText(s, k)].filter(Boolean).join(' · '))}</b><small>${fecha(s.date)}${s.rpe ? ` «· esfuerzo» ${s.rpe}/10` : ''}${s.reps?.length ? ` · ${esc(s.reps.map(x => `${x.n} ${nf(x.r)}`).join(', '))}` : ''}${s.note ? ` · ${esc(s.note)}` : ''}</small></button><button class="ic" data-a="delSk" data-id="${s.id}" aria-label="«Eliminar»">${ic('x')}</button></li>`;
};
function repStats(l) { // repeticiones por ejercicio, sumadas por sesión; l viene de la más nueva a la más antigua
  const m = new Map();
  for (const s of l) { const t = new Map(); for (const x of s.reps || []) { const k = norm(x.n); t.set(k, { n: x.n, r: (t.get(k)?.r || 0) + x.r }); } for (const [k, x] of t) { if (!m.has(k)) m.set(k, { n: x.n, l: [] }); m.get(k).l.push({ r: x.r, s }); } }
  return [...m.values()];
}
function sheetSkill(id) {
  const k = SK(id), l = sksOf(id), t = l.reduce((a, s) => a + s.min, 0) / 60, wk = new Set(l.map(s => weekOf(s.date))).size, ds = l.reduce((a, s) => a + (s.dist || 0), 0);
  const best = l.filter(s => s.dist).reverse(), rs = repStats(l);
  charts.set('skd', { type: 'line', unit: k.unit, pts: best.map(s => ({ x: +day(s.date), l: fecha(s.date, { day: 'numeric', month: 'short' }), y: s.dist })) });
  sheet(T(k.name), `${l.length ? `<div class="figs" style="margin-top:0"><div><b>${nf(Math.round(t * 10) / 10)}</b><span>«horas en total»</span></div><div><b>${nf(Math.round(t / wk * 10) / 10)}</b><span>«horas por semana activa»</span></div>${ds ? `<div><b>${nf(k.unit === 'm' && ds >= 1000 ? Math.round(ds / 10) / 100 : ds)}</b><span>${k.unit === 'm' && ds >= 1000 ? 'km' : k.unit} «en total»</span></div>` : `<div><b>${l.length}</b><span>«sesiones»</span></div>`}</div>` : ''}
  <div class="btns"><button class="btn pri wide" data-a="logSkill" data-id="${id}">${ic('plus')}«Registrar sesión»</button></div>
  <ul class="list" style="margin-top:8px"><li><button class="go rt nx" data-a="skPlan" data-id="${id}"><span><b>«Cómo la registras»</b><small>${esc(planText2(k))}</small></span></button></li></ul>
  <h2>«Entrenamientos»</h2>${k.opts?.length ? `<ul class="list">${k.opts.map(o => { const n = o.videos.length + o.links.length, u = l.find(s => s.opt === o.id); return `<li><button class="go" data-a="opt" data-id="${id}" data-o="${o.id}"><b>${esc(o.name)}</b><small>${[n && plural(n, T('enlace'), T('enlaces')), o.moves.length && plural(o.moves.length, T('ejercicio'), T('ejercicios')), u && T('última: ') + fecha(u.date, { day: 'numeric', month: 'short' })].filter(Boolean).join(' · ') || T('Sin enlaces todavía')}</small></button><button class="btn" data-a="logSkill" data-id="${id}" data-o="${o.id}">«Registrar»</button></li>`; }).join('')}</ul>` : '<p class="mut">«Opcional: sesiones que repites, con sus enlaces. Por ejemplo, “HIIT sesión 1” y “HIIT sesión 2”.»</p>'}
  <div class="btns"><button class="btn wide" data-a="optForm" data-id="${id}">${ic('plus')}«Agregar entrenamiento»</button></div>
  ${k.videos.length ? `<h2>«Videos»</h2><div class="vids">${k.videos.map((v, i) => vthumb(v, 'sk', id, i)).join('')}</div>` : ''}
  ${rs.length ? `<h2>«Repeticiones»</h2>${short('skr', rs.map(x => `<li><button class="go" data-a="repStat" data-id="${id}" data-n="${esc(x.n)}"><b>${esc(x.n)}</b><small>«Mejor:» ${nf(Math.max(...x.l.map(y => y.r)))} «· en total» ${nf(x.l.reduce((a, y) => a + y.r, 0))}</small></button><span class="val">${nf(x.l[0].r)}</span></li>`))}` : ''}
  ${best.length > 1 ? '<h2>«Distancia por sesión»</h2><svg class="chart" data-chart="skd" role="img" aria-label="«Distancia por sesión»"></svg>' : ''}
  <h2>«Sesiones»</h2>${l.length ? short('sks', l.map(s => skRow(s, k))) : '<p class="mut">«Todavía no hay sesiones.»</p>'}
  <div style="margin-top:24px">${more('skm', '«Más opciones»', `<div class="duo"><button class="btn" data-a="skillForm" data-id="${id}">«Editar»</button><button class="btn" data-a="near" data-id="${id}">«Dónde practicar»</button><button class="btn w2" data-a="addLink" data-t="sk" data-id="${id}" data-name="${esc(k.name)}">«Agregar enlace de video»</button></div>`)}</div>`);
}
function sheetRep(id, n) {
  const x = repStats(sksOf(id)).find(x => norm(x.n) === norm(n)); if (!x) return sheetSkill(id);
  charts.set('rep', { type: 'line', unit: 'reps', pts: x.l.slice().reverse().map(y => ({ x: +day(y.s.date), l: fecha(y.s.date, { day: 'numeric', month: 'short' }), y: y.r })) });
  sheet(x.n, `<div class="figs" style="margin-top:0"><div><b>${nf(Math.max(...x.l.map(y => y.r)))}</b><span>«mejor sesión»</span></div><div><b>${nf(x.l.reduce((a, y) => a + y.r, 0))}</b><span>«reps en total»</span></div><div><b>${x.l.length}</b><span>«veces hecho»</span></div></div>
  ${x.l.length > 1 ? '<svg class="chart" data-chart="rep" role="img" aria-label="«Repeticiones por sesión»" style="margin-top:12px"></svg>' : ''}<h2>«Sesiones»</h2>${short('rps', x.l.map(y => `<li><div class="go"><b>${nf(y.r)} reps</b><small>${fecha(y.s.date)}</small></div></li>`))}`, () => remember(() => sheetSkill(id)));
}

// Entrenamientos de una habilidad: nombre, enlaces y ejercicios que se cuentan
function sheetOpt(id, oid) {
  const k = SK(id), o = k && optOf(k, oid); if (!o) return k ? sheetSkill(id) : closeSheet();
  const l = sksOf(id).filter(s => s.opt === oid);
  sheet(o.name, `<div class="btns" style="margin-top:0"><button class="btn pri wide" data-a="logSkill" data-id="${id}" data-o="${oid}">${ic('plus')}«Registrar esta sesión»</button></div>${o.note ? `<p style="margin-top:12px">${esc(o.note)}</p>` : ''}
  <h2>«Enlaces»</h2>${o.videos.length ? `<div class="vids">${o.videos.map((v, i) => vthumb(v, 'op', oid, i)).join('')}</div>` : ''}${o.links.length ? `<ul class="list">${o.links.map(u => `<li><a class="go lk" target="_blank" rel="noopener noreferrer" href="${esc(u)}"><b>${esc(u.replace(/^https:\/\/(www\.)?/, '').split('/')[0])}</b><small class="cut">${esc(u)}</small></a></li>`).join('')}</ul>` : ''}${o.videos.length || o.links.length ? '' : '<p class="mut">«Sin enlaces todavía»</p>'}
  ${o.moves.length ? `<h2>«Ejercicios»</h2><p>${o.moves.map(esc).join(' · ')}</p>` : ''}
  <div class="btns"><button class="btn wide" data-a="optForm" data-id="${id}" data-o="${oid}">«Editar enlaces y ejercicios»</button></div>
  <h2>«Sesiones»</h2>${l.length ? short('ops', l.map(s => skRow(s, k, 1))) : '<p class="mut">«Todavía no hay sesiones.»</p>'}`, () => remember(() => sheetSkill(id)));
}
function sheetOptForm(id, oid) {
  const k = SK(id), o = optOf(k, oid) || { name: '', videos: [], links: [], moves: [], note: '' };
  sheet(oid ? T('Editar entrenamiento') : T('Nuevo entrenamiento'), `<form data-form="opt" data-id="${id}" data-o="${oid || ''}"><label class="f">«Nombre»<input id="o-name" required maxlength="100" autocomplete="off" value="${esc(o.name)}" placeholder="${esc(T(k.name))} «sesión» ${(k.opts?.length || 0) + 1}"></label>
  <label class="f">«Enlaces, uno por línea (opcional)»<textarea id="o-links" rows="3" inputmode="url" autocapitalize="off" placeholder="https://youtu.be/…">${esc([...o.videos.map(v => 'https://youtu.be/' + v.id), ...o.links].join('\n'))}</textarea></label>
  <label class="f">«Ejercicios que vas a contar, uno por línea (opcional)»<textarea id="o-moves" rows="3" placeholder="«Golpes al saco»">${esc(o.moves.join('\n'))}</textarea></label>
  <label class="f">«Descripción (opcional)»<textarea id="o-note" rows="2" maxlength="2000">${esc(o.note)}</textarea></label>
  <div class="btns"><button class="btn pri wide">«Guardar»</button>${oid ? `<button type="button" class="btn del wide" data-a="delOpt" data-id="${id}" data-o="${oid}">«Eliminar entrenamiento»</button>` : ''}</div></form>`, () => remember(() => oid ? sheetOpt(id, oid) : sheetSkill(id)));
}

// Registrar una sesión
const repRow = (n = '', r = '', hint = '') => `<div class="rep"><input class="in" data-rn list="dl-mv" maxlength="80" autocomplete="off" value="${esc(n)}" placeholder="«Ejercicio»" aria-label="«Ejercicio»"><input class="in" data-rr inputmode="numeric" autocomplete="off" value="${esc(r)}" placeholder="${esc(hint || 'reps')}" aria-label="«Repeticiones»"><button type="button" class="ic" data-a="repDel" aria-label="«Quitar»">${ic('x')}</button></div>`;
function repRows(k, oid) { // qué ejercicios proponer: los del entrenamiento o los de la última vez
  const l = sksOf(k.id), st = repStats(l), o = optOf(k, oid), last = l.find(s => s.reps?.length && (s.opt || '') === (oid || '')), ns = o?.moves.length ? o.moves : last ? last.reps.map(x => x.n) : counts(k) ? [''] : [];
  return ns.map(n => repRow(n, '', n && st.find(x => norm(x.n) === norm(n))?.l[0].r)).join('');
}
function sheetLogSkill(id, sid, oid) {
  const k = SK(id), s = S.sk.find(x => x.id === sid) || { date: today(), min: '', dist: '', rpe: '', note: '', opt: oid }, gone = s.opt && !optOf(k, s.opt), opt = s.opt || '';
  const rows = s.reps?.length ? s.reps.map(x => repRow(x.n, x.r)).join('') : sid ? '' : repRows(k, opt), reps = `<div id="k-reps">${rows}</div><button type="button" class="lnk" data-a="repAdd">${ic('plus')}«Ejercicio»</button>`, show = !!rows || counts(k);
  sheet(`${sid ? T('Editar sesión') : T('Registrar')}: ${T(k.name)}`, `<form data-form="sk" data-id="${id}" data-s="${sid || ''}">
  ${k.opts?.length || gone ? `<p class="lbl" style="margin-top:0">«Entrenamiento»</p><div class="chips" style="padding:0 0 14px">${[{ id: '', name: T('Sesión libre') }, ...k.opts || [], ...gone ? [{ id: s.opt, name: s.on || T('Entrenamiento eliminado') }] : []].map(o => `<button type="button" class="chip flat ${o.id === opt ? 'on' : ''}" aria-pressed="${o.id === opt}" data-a="logOpt" data-id="${id}" data-o="${o.id}">${esc(o.name)}</button>`).join('')}</div>` : ''}<input type="hidden" id="k-opt" value="${esc(opt)}">
  <div class="g2"><label class="f">«Fecha»<input type="date" id="k-date" required max="${today()}" value="${s.date}"></label><label class="f">«Minutos»<input id="k-min" inputmode="decimal" autocomplete="off" value="${esc(s.min || '')}"></label>
  ${k.unit ? `<label class="f">«Distancia (»${k.unit})<input id="k-dist" inputmode="decimal" autocomplete="off" value="${esc(s.dist || '')}"></label>` : ''}</div>
  ${show ? `<p class="lbl" style="margin-top:0">«Repeticiones por ejercicio»</p>${reps}` : ''}
  ${more('skl', '«Más opciones»', `${show ? '' : `<p class="lbl">«Repeticiones por ejercicio»</p>${reps}`}<label class="f">«Esfuerzo (1 a 10)»<input id="k-rpe" inputmode="numeric" value="${esc(s.rpe || '')}"></label><label class="f" style="margin:0">«Qué trabajaste»<textarea id="k-note" rows="3">${esc(s.note)}</textarea></label>`, esc([s.rpe && `${s.rpe}/10`, s.note].filter(Boolean).join(' · ')))}
  <datalist id="dl-mv">${[...new Set([...repStats(sksOf(id)).map(x => x.n), ...(k.opts || []).flatMap(o => o.moves)])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <div class="btns"><button class="btn pri wide">«Guardar»</button></div></form>`, () => remember(() => sheetSkill(id)));
}
function sheetSkillForm(id) {
  const k = SK(id) || { name: '', state: 'Activo', unit: '' }, st = `<label class="f">«Estado»<select id="h-state">${ST.map(s => `<option value="${s}" ${s === k.state ? 'selected' : ''}>${T(s)}</option>`).join('')}</select></label>`;
  sheet(id ? T('Editar habilidad') : T('Nueva habilidad'), `<form data-form="skill" data-id="${id || ''}"><label class="f">«Nombre»<input id="h-name" required maxlength="100" autocomplete="off" value="${esc(k.name)}" placeholder="«Por ejemplo: HIIT»"></label>
  <label class="f">«Qué registrar»<select id="h-unit"><option value="">«Solo tiempo»</option><option value="m" ${k.unit === 'm' ? 'selected' : ''}>«Tiempo y metros»</option><option value="km" ${k.unit === 'km' ? 'selected' : ''}>«Tiempo y km»</option></select></label>
  <label class="ck row">«Contar repeticiones por ejercicio»<input type="checkbox" id="h-reps" ${id && counts(k) ? 'checked' : ''}></label>
  ${id ? st : `<label class="f">«Cómo la registras»<select id="h-plan">${planOpts('')}</select></label>${more('skf', '«Más opciones»', st)}`}
  <div class="btns"><button class="btn pri wide">«Guardar»</button>${id ? `<button type="button" class="btn del wide" data-a="delSkill" data-id="${id}">«Eliminar con su historial»</button>` : ''}</div></form>`, id ? () => remember(() => sheetSkill(id)) : null);
  if (!id) $('#h-name').focus();
}

// Junto a un plan: qué días aparece en Hoy
const planOpts = v => `<option value="">«Por separado, en su propia lista»</option><option value="*" ${v === '*' ? 'selected' : ''}>«Junto al plan que esté en uso»</option>${S.plans.map(p => `<option value="${p.id}" ${v === p.id ? 'selected' : ''}>«Junto a» ${esc(p.name)}</option>`).join('')}`;
function sheetSkPlan(id, pid) { // pid: se llegó desde ese plan
  const k = SK(id), v = planFor(k), wd = k.wd || [];
  sheet(T(k.name), `<label class="f">«Cómo la registras»<select id="sp-plan" data-k="${id}" data-p="${pid || ''}">${planOpts(v)}</select></label>
  ${v ? `<p class="lbl">«¿Qué días toca?»</p><div class="wds">${rep7(i => { const on = wd.some(w => w.d === i); return `<button class="wd" data-a="wday" data-id="${id}" data-p="${pid || ''}" data-i="${i}" aria-pressed="${on}" aria-label="${wdName(i)}">${wdName(i, 'short').slice(0, 2)}</button>`; })}</div>
  ${k.opts?.length ? wd.map(w => `<label class="f wo"><span>${wdName(w.d)}</span><select data-wo="${w.d}" data-k="${id}"><option value="">«Sesión libre»</option>${k.opts.map(o => `<option value="${o.id}" ${o.id === w.o ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>`).join('') : ''}
  <p class="mut" style="margin-top:12px">«Esos días aparece en Hoy junto a tu rutina. Sus sesiones también quedan en su propia lista.»</p>` : '<p class="mut">«Sus sesiones quedan en su propia lista, aparte del gimnasio.»</p>'}
  <div class="btns"><button class="btn pri wide" data-a="back">«Listo»</button></div>`, () => pid ? sheetPlan(pid) : remember(() => sheetSkill(id)));
}
const rep7 = f => Array.from({ length: 7 }, (_, i) => f(i)).join('');
const planSkills = id => { const l = S.skills.filter(k => linked(k, id)); return `<h2>«Habilidades junto a este plan»</h2>${l.length ? `<ul class="list">${l.map(k => `<li><button class="go rt nx" data-a="skPlan" data-id="${k.id}" data-p="${id}">${Look.badge(k.name)}<span><b>${esc(T(k.name))}</b><small>${esc(k.wd?.length ? k.wd.map(w => wdName(w.d, 'short') + (optOf(k, w.o) ? ` (${optOf(k, w.o).name})` : '')).join(', ') : T('elige los días'))}</small></span></button></li>`).join('')}</ul>` : '<p class="mut">«Boxeo, HIIT o lo que practiques en paralelo al gimnasio.»</p>'}<div class="btns"><button class="btn wide" data-a="planSk" data-id="${id}">${ic('plus')}«Agregar habilidad al plan»</button></div>`; };
function sheetPlanSk(id) {
  const l = S.skills.filter(k => !linked(k, id));
  sheet(T('Agregar habilidad al plan'), `${l.length ? `<ul class="list">${l.map(k => `<li><button class="go rt nx" data-a="planSkSet" data-id="${k.id}" data-p="${id}">${Look.badge(k.name)}<span><b>${esc(T(k.name))}</b><small>${esc(planText2(k))}</small></span></button></li>`).join('')}</ul>` : ''}<div class="btns"><button class="btn wide" data-a="skillForm">${ic('plus')}«Nueva habilidad»</button></div>`, () => sheetPlan(id));
}

// ---------- Enlaces de YouTube ----------
// La persona pega sus propios enlaces: la app no busca en YouTube ni necesita una clave
let vt = null;
const vids = (t, id) => t === 'sk' ? SK(id)?.videos : t === 'op' ? S.skills.flatMap(k => k.opts || []).find(o => o.id === id)?.videos : S.ex[id]?.videos;
const ytId = s => { const m = String(s).trim().match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})|^([\w-]{11})$/); return m ? m[1] || m[2] : null; };
const linkField = () => `<label class="f">«Enlace de YouTube»<input id="y-link" required inputmode="url" autocomplete="off" placeholder="https://youtu.be/…"></label><p class="mut" style="margin-bottom:12px">«En YouTube, toca Compartir y luego Copiar enlace.» <a target="_blank" rel="noopener" href="https://www.youtube.com">«Abrir YouTube»</a></p>`;
function sheetNewEx(name = '') {
  sheet(T('Agregar ejercicio'), `<form data-form="newEx"><label class="f">«Nombre»<input id="n-name" required maxlength="100" autocomplete="off" value="${esc(name)}"></label><label class="f">«Descripción (opcional)»<textarea id="n-notes" rows="3" maxlength="2000"></textarea></label>${linkField()}<div class="btns"><button class="btn pri wide">«Guardar»</button></div></form>`);
  $(name ? '#n-notes' : '#n-name').focus();
}
function sheetLink(t, id, name, cat) {
  vt = { t, id, name, cat, back: $('#sheet').open ? sheetNow.fn : null };
  sheet(`«Video para» ${name}`, `<form data-form="link">${linkField()}<div class="btns"><button class="btn pri wide">«Guardar»</button></div></form>`, vt.back && (() => remember(vt.back)));
}
function addVid(t, id, v) { // guarda al tiro; el título llega después, si YouTube responde
  const l = vids(t, id); if (l.some(x => x.id === v)) return;
  l.push({ id: v, title: T('Video de YouTube'), ch: '', at: today() });
  if (!DEMO) fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + v), { signal: AbortSignal.timeout?.(8000) }).then(r => r.ok ? r.json() : null).then(j => {
    const x = j?.title && vids(t, id)?.find(x => x.id === v); if (!x) return;
    x.title = String(j.title).slice(0, 300); x.ch = String(j.author_name || '').slice(0, 300); save(); if (!$('#sheet').open && !document.activeElement?.matches('input,textarea')) draw();
  }).catch(() => { });
}
const exUsed = id => S.routines.some(r => r.items.some(i => i.ex === id)) || S.logs.some(l => l.entries.some(e => e.ex === id)) || Object.values(S.drafts).some(d => d.extra?.some(i => i.ex === id));
function sheetPlay(t, id, i) {
  const v = vids(t, id)[i], back = $('#sheet').open ? sheetNow.fn : null;
  const url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id), local = DEMO || location.protocol === 'file:';
  sheet(v.title, `${local ? `<p class="empty">${DEMO ? T('Aquí se reproduce el video. En esta vista de prueba el reproductor de YouTube está bloqueado; en la app instalada funciona.') : T('YouTube no permite reproducir videos cuando la app se abre como archivo suelto. Usa la versión instalada o ábrelo en YouTube.')}</p>` : `<div class="play"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?playsinline=1&rel=0" title="${esc(v.title)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`}
  <div class="btns"><a class="btn" target="_blank" rel="noopener" href="${url}">«Abrir en YouTube»</a><button class="btn del" data-a="delVid" data-t="${t}" data-id="${esc(id)}" data-i="${i}">«Quitar video»</button></div>`, back && (() => remember(back)));
}

// ---------- Ajustes ----------
function sheetSettings() {
  const c = S.cfg, ck = (k, l) => `<li><label style="flex:1;display:flex;justify-content:space-between;align-items:center;min-height:56px">${l}<input type="checkbox" data-cfg="${k}" ${c[k] ? 'checked' : ''} style="width:24px;height:24px;accent-color:var(--pri)"></label></li>`;
  sheet(T('Ajustes'), `<button class="look" data-a="look">${ic('look')}<span><b>«Apariencia»</b><small>«Diseños, colores y letra»</small></span></button>
  <h2>«Cuenta»</h2><div id="g-acc">${window.Sync?.panel() || ''}</div>
  <div style="margin-top:24px"></div>
  ${more('gEn', '«Entrenamiento»', `<div class="g2"><label class="f">«Inicio del programa»<input type="date" id="g-start" value="${S.start}"></label><label class="f">«Semanas»<input id="g-weeks" inputmode="numeric" value="${S.weeks}"></label></div>
  <ul class="list">${ck('auto', T('Iniciar descanso al marcar una serie'))}${ck('sound', T('Sonido y vibración al terminar'))}${ck('awake', T('Mantener la pantalla encendida al entrenar'))}${ACC && !DEMO ? ck('renew', T('Renovar solo el permiso de Google')) : ''}</ul>`)}
  ${more('gId', 'Idioma / Language', `<select class="in" id="g-lang" aria-label="Idioma / Language"><option value="es">Español</option><option value="en" ${LANG === 'en' ? 'selected' : ''}>English</option></select>`)}
  ${more('gRe', '«Respaldo y copias»', `<p class="mut">«Una copia de todo en un archivo, para guardarla o cargarla en otro equipo.»</p>
  <div class="btns"><button class="btn wide" data-a="backup">«Descargar respaldo»</button><label class="btn wide">«Cargar respaldo»<input type="file" id="g-file" accept=".json,application/json" hidden></label></div>
  <p class="lbl" style="margin-top:20px">«Llevar tus sesiones a otra planilla»</p><p class="mut">«Tus sesiones en el mismo orden de columnas que la hoja REGISTRO.»</p><div class="duo"><button class="btn" data-a="copyReg">«Copiar para pegar»</button><button class="btn" data-a="csv">«Descargar CSV»</button></div>`)}
  ${more('gPr', '«Privacidad y datos»', `<button class="btn wide" data-a="mine">«Qué se guarda y qué permisos hay»</button><p style="margin-top:12px"><a target="_blank" href="privacidad.html">«Privacidad»</a></p>`)}
  ${more('gCe', '«Empezar de nuevo»', `<div class="btns"><button class="btn del wide" data-a="blank">«Partir con rutinas vacías»</button><button class="btn del wide" data-a="reset">«Borrar todo y volver a la rutina original»</button></div>`)}`);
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

const TABS = [['hoy', T('Hoy'), 'bar'], ['rutinas', T('Rutinas'), 'list'], ['ejercicios', T('Ejercicios'), 'vid'], ['progreso', T('Progreso'), 'chart'], ['hab', T('Habilidades'), 'wave']];
const VIEWS = { hoy: viewHoy, rutinas: viewRutinas, ejercicios: viewEjercicios, progreso: viewProgreso, hab: viewHab };
function draw() {
  const gate = needLogin() ? viewGate : ACC && !S.profile ? (DEMO || Sync.state()?.at ? viewNew : viewWait) : null;
  if (gate) { if (gate === viewNew && $('#view [data-first]')) return; $('#view').innerHTML = gate(); $('#nav').innerHTML = ''; return; }
  $('#view').innerHTML = VIEWS[ui.tab]();
  $('#nav').innerHTML = TABS.map(([id, l, i]) => `<button data-a="tab" data-id="${id}" class="${ui.tab === id ? 'on' : ''}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('');
  $('meta[name=theme-color]').content = getComputedStyle($('#view .bar') || $('#view .top')).backgroundColor; // la barra del celular sigue al encabezado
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
  usePlan: (_, d) => { S.plan = d.id; ui.rid = ui.open = null; save(); draw(); toast(d.id ? T('Plan en uso') : T('Ahora Hoy muestra todas tus rutinas')); },
  addDay: (_, d) => { const p = S.plans.find(p => p.id === d.id), n = S.routines[(S.routines.findIndex(r => r.id === p.days.at(-1)?.rid) + 1) % S.routines.length]; p.days.push({ id: 'd' + uid(), rid: n.id, label: '' }); save(); keepY(() => sheetPlan(d.id)); },
  delDay: (_, d) => { S.plans.find(p => p.id === d.id).days.splice(+d.i, 1); ui.rid = null; save(); keepY(() => sheetPlan(d.id)); },
  mvDay: (_, d) => { const l = S.plans.find(p => p.id === d.id).days, i = +d.i, j = i + +d.d;[l[i], l[j]] = [l[j], l[i]]; save(); keepY(() => sheetPlan(d.id)); },
  dupPlan: (_, d) => { const p = JSON.parse(JSON.stringify(S.plans.find(p => p.id === d.id))); p.id = 'p' + uid(); p.name += T(' (copia)'); p.days.forEach(x => x.id = 'd' + uid()); S.plans.push(p); save(); sheetPlan(p.id); toast(T('Plan duplicado')); },
  delPlan: (_, d) => { closeSheet(); undoable(window.Sync?.planUrl(d.id) ? T('Plan eliminado. Tus rutinas se conservan y su planilla va a la papelera de tu Drive.') : T('Plan eliminado. Tus rutinas se conservan.'), () => { S.plans = S.plans.filter(p => p.id !== d.id); S.skills.forEach(k => { if (k.plan === d.id) delete k.plan; }); if (S.plan === d.id) S.plan = S.plans[0]?.id || ''; ui.rid = null; }); },
  editRoutine: (_, d) => { ui.order = false; sheetRoutine(d.id); },
  rColor: (_, d) => { R(d.id).color = +d.i; save(); keepY(() => sheetRoutine(d.id)); },
  mv: (_, d) => { const l = R(d.id).items, i = +d.i, j = i + +d.d, y = $('#sheet').scrollTop;[l[i], l[j]] = [l[j], l[i]]; save(); sheetRoutine(d.id); $('#sheet').scrollTop = y; },
  dupRoutine: (_, d) => { const r = JSON.parse(JSON.stringify(R(d.id))); r.id = 'r' + uid(); r.name += T(' (copia)'); r.color = S.routines.length % COLS.length; r.items.forEach(i => i.id = 'i' + uid()); S.routines.push(r); save(); sheetRoutine(r.id); toast(T('Rutina duplicada')); },
  delRoutine: (_, d) => { closeSheet(); undoable(T('Rutina eliminada. Tu historial se conserva.'), () => { S.routines = S.routines.filter(r => r.id !== d.id); S.plans = S.plans.map(p => ({ ...p, days: p.days.filter(x => x.rid !== d.id) })); delete S.drafts[d.id]; if (ui.rid === d.id) ui.rid = null; }); },
  editItem: (_, d) => sheetItem(d.id, +d.i),
  delItem: (_, d) => { closeSheet(); undoable(T('Ejercicio quitado de la rutina'), () => R(d.id).items.splice(+d.i, 1)); },
  newEx: (_, d) => sheetNewEx(d.name),
  delEx: (_, d) => { closeSheet(); undoable(T('Ejercicio eliminado de tu lista'), () => delete S.ex[d.id]); },
  exDetail: (_, d) => remember(() => sheetEx(d.id)),
  skill: (_, d) => remember(() => sheetSkill(d.id)), logSkill: (_, d) => sheetLogSkill(d.id, d.s, d.o), skillForm: (_, d) => sheetSkillForm(d.id),
  opt: (_, d) => remember(() => sheetOpt(d.id, d.o)), optForm: (_, d) => sheetOptForm(d.id, d.o), repStat: (_, d) => sheetRep(d.id, d.n),
  delOpt: (_, d) => { closeSheet(); undoable(T('Entrenamiento eliminado. Sus sesiones se conservan.'), () => { const k = SK(d.id); k.opts = k.opts.filter(o => o.id !== d.o); k.wd?.forEach(w => { if (w.o === d.o) w.o = ''; }); }); },
  logOpt: (el, d) => { // cambia de entrenamiento sin perder lo ya escrito
    $('#k-opt').value = d.o; el.parentNode.querySelectorAll('.chip').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); });
    if (![...document.querySelectorAll('#k-reps [data-rr]')].some(i => i.value.trim())) { const h = repRows(SK(d.id), d.o); $('#k-reps').innerHTML = tr(h); if (h) { const m = $('#k-reps').closest('details'); if (m) m.open = true; } }
  },
  repAdd: () => { $('#k-reps').insertAdjacentHTML('beforeend', tr(repRow())); $('#k-reps').lastElementChild.querySelector('input').focus(); }, repDel: el => el.parentNode.remove(),
  skPlan: (_, d) => sheetSkPlan(d.id, d.p), planSk: (_, d) => sheetPlanSk(d.id), planSkSet: (_, d) => { SK(d.id).plan = d.p; save(); sheetSkPlan(d.id, d.p); },
  wday: (_, d) => { const k = SK(d.id), i = +d.i, had = k.wd?.some(w => w.d === i); k.wd = had ? k.wd.filter(w => w.d !== i) : [...k.wd || [], { d: i, o: '' }].sort((a, b) => a.d - b.d); save(); keepY(() => sheetSkPlan(d.id, d.p)); },
  delSk: (_, d) => { closeSheet(); undoable(T('Sesión eliminada'), () => S.sk = S.sk.filter(s => s.id !== d.id)); },
  delSkill: (_, d) => { closeSheet(); undoable(T('Habilidad eliminada'), () => { S.skills = S.skills.filter(s => s.id !== d.id); S.sk = S.sk.filter(s => s.skill !== d.id); }); },
  addLink: (_, d) => sheetLink(d.t, d.id, d.name, d.cat),
  playList: (_, d) => sheetPlay(d.t, d.id, 0),
  play: (_, d) => sheetPlay(d.t, d.id, +d.i),
  delVid: (_, d) => { closeSheet(); undoable(T('Video quitado'), () => vids(d.t, d.id).splice(+d.i, 1)); },
  settings: () => sheetSettings(),
  look: () => Look.open(), lookPane: (_, d) => Look.pane(d.id), lookSet: (_, d) => Look.set(d.k, d.v), lookGrp: (_, d) => Look.pick(d.id),
  order: (_, d) => { ui.order = !ui.order; keepY(() => sheetRoutine(d.id)); },
  backup: () => { download(`tolift-respaldo-${today()}.json`, JSON.stringify(S), 'application/json'); },
  csv: () => download(`tolift-registro-${today()}.csv`, '\ufeff' + registro().map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv'),
  copyReg: async () => { const r = registro().slice(1); if (!r.length) return toast(T('Todavía no hay sesiones')); try { await navigator.clipboard.writeText(r.map(x => x.map(c => String(c).replace(/[\t\n\r]+/g, ' ')).join('\t')).join('\n')); toast(`${plural(r.length, T('fila copiada'), T('filas copiadas'))}«. Pégalas en REGISTRO.»`); } catch { toast(T('No se pudo copiar. Usa Descargar CSV.')); } },
  reset: () => { closeSheet(); undoable(T('Todo borrado'), () => { { const p = S.profile; S = seed(); S.profile = p; } ui.rid = ui.edit = ui.open = null; }); },
  blank: () => { closeSheet(); undoable(T('Rutinas vacías. Tu historial se conserva.'), () => { S.routines = []; S.plans = []; S.plan = ''; S.drafts = {}; ui.rid = ui.edit = null; }); },
  close: closeSheet, back: () => sheetNow.back ? sheetNow.back() : closeSheet(),
  undo: () => { if (undoSnap) { S = JSON.parse(undoSnap); save(); draw(); toast(T('Listo, recuperado')); } },
};
const keepY = fn => { const y = $('#sheet').scrollTop; fn(); $('#sheet').scrollTop = y; };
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
    const min = num($('#k-min').value) || 0, dist = num($('#k-dist')?.value) || 0, rpe = Math.round(num($('#k-rpe').value)), k = SK(f.dataset.id), old = S.sk.find(s => s.id === f.dataset.s), opt = $('#k-opt').value;
    const reps = [...document.querySelectorAll('#k-reps .rep')].map(r => ({ n: r.querySelector('[data-rn]').value.trim(), r: Math.round(num(r.querySelector('[data-rr]').value)) || 0 }));
    if (reps.some(x => x.r && !x.n)) return toast(T('Ponle nombre al ejercicio'));
    const done = reps.filter(x => x.r > 0); if (!min && !dist && !done.length) return toast(k.unit ? T('Anota los minutos o la distancia') : T('Anota los minutos o las repeticiones'));
    if (rpe > 10) return toast(T('El esfuerzo va de 1 a 10'));
    const o = { id: f.dataset.s || 'k' + uid(), skill: k.id, date: $('#k-date').value || today(), min, dist, rpe: rpe || 0, note: $('#k-note').value.trim() }, plan = old ? old.plan : k.plan === '*' ? S.plan : planFor(k);
    if (opt) { o.opt = opt; o.on = optOf(k, opt)?.name || old?.on || ''; } if (done.length) o.reps = done; if (plan) o.plan = plan;
    S.sk = S.sk.filter(s => s.id !== o.id); S.sk.push(o); save(); draw(); ui.tab === 'hoy' ? closeSheet() : remember(() => opt && optOf(k, opt) && !old ? sheetOpt(k.id, opt) : sheetSkill(k.id)); toast(T('Sesión guardada'));
  },
  skill: f => {
    const n = $('#h-name').value.trim(); if (!n) return; let k = SK(f.dataset.id); const nueva = !k;
    if (nueva) S.skills.push(k = { id: 's' + uid(), videos: [] });
    Object.assign(k, { name: n, state: $('#h-state').value, unit: $('#h-unit').value, reps: $('#h-reps').checked });
    if (nueva && $('#h-plan').value) k.plan = $('#h-plan').value;
    save(); draw(); nueva && k.plan ? sheetSkPlan(k.id) : remember(() => sheetSkill(k.id)); toast(nueva ? T('Habilidad agregada') : T('Guardado'));
  },
  opt: f => {
    const n = $('#o-name').value.trim(), k = SK(f.dataset.id), vs = [], links = []; if (!n) return;
    for (const x of $('#o-links').value.split(/\s+/).filter(Boolean)) {
      const v = (/youtu/i.test(x) || !x.includes('/')) && ytId(x); let u = ''; try { u = new URL(/^https?:/i.test(x) ? x : 'https://' + x); u = u.hostname.includes('.') ? u.href.replace(/^http:/, 'https:') : ''; } catch { }
      if (v) vs.includes(v) || vs.push(v); else if (/^https:/.test(u)) links.includes(u) || links.push(u); else return toast(`«Revisa este enlace:» ${x.slice(0, 60)}`);
    }
    let o = optOf(k, f.dataset.o); if (!o) (k.opts ||= []).push(o = { id: 'o' + uid(), videos: [] });
    Object.assign(o, { name: n, links, moves: [...new Set($('#o-moves').value.split('\n').map(s => s.trim().slice(0, 80)).filter(Boolean))], note: $('#o-note').value.trim(), videos: o.videos.filter(v => vs.includes(v.id)) });
    vs.forEach(v => addVid('op', o.id, v)); save(); draw(); remember(() => sheetOpt(k.id, o.id)); toast(T('Entrenamiento guardado'));
  },
  newEx: () => {
    const n = $('#n-name').value.trim(), v = ytId($('#y-link').value), d = $('#n-notes').value.trim(); if (!n) return; if (!v) return toast(T('Ese enlace no parece de YouTube'));
    const had = findEx(n), x = getEx(n, 'Peso'); if (d) x.notes = d; addVid('ex', x.id, v);
    ui.q = ''; save(); closeSheet(); draw(); toast(had ? `«Enlace guardado en» ${x.name}` : T('Ejercicio guardado'));
  },
  link: () => {
    const v = ytId($('#y-link').value); if (!v) return toast(T('Ese enlace no parece de YouTube'));
    if (vt.t === 'ex' && !S.ex[vt.id]) vt.id = getEx(vt.name, vt.cat || 'Peso').id; // alternativa que aún no existía
    const { t, id, name, back } = vt; addVid(t, id, v); save(); draw(); back ? remember(back) : closeSheet(); toast(`«Enlace guardado en» ${name}`);
  },
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.dataset.a === 'tab') closeSheet();
  A[el.dataset.a]?.(el, el.dataset);
});
document.addEventListener('submit', e => { e.preventDefault(); FORMS[e.target.dataset.form]?.(e.target, e.submitter); });
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'h-name' && !t.form.dataset.id && !t.form.dataset.tk) $('#h-reps').checked = counts({ name: t.value }); // boxeo, HIIT y parecidos: se marca solo, hasta que lo toquen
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
  else if (t.id === 'h-reps') t.form.dataset.tk = 1;
  else if (t.id === 'h-plan-now') { if (t.value === '+') { t.value = S.plan; A.newPlan(); } else A.usePlan(t, { id: t.value }); }
  else if (t.id === 'sp-plan') { const k = SK(t.dataset.k); if (t.value) k.plan = t.value; else delete k.plan; save(); sheetSkPlan(k.id, t.dataset.p); }
  else if (t.dataset.wo) { SK(t.dataset.k).wd.find(w => w.d === +t.dataset.wo).o = t.value; save(); }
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
