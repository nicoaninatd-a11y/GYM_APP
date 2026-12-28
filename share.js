'use strict';
/* Compartir rutinas y planes. El contenido viaja dentro del enlace, después del #:
   no pasa por ningún servidor, tampoco por el de la página. Quien lo recibe ve una vista previa antes de agregarlo. */
const Share = window.Share = (() => {
  const MAX = 400000, PEND = 'nagym.recibido', opt = { kg: false, extra: true };
  let cur = null, link = '', got = null, last = '';
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function pipe(u, s) { // con tope de tamaño: un enlace malicioso no puede inflarse sin límite
    const r = new Blob([u]).stream().pipeThrough(s).getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > MAX) { r.cancel(); throw Error('grande'); } out.push(value); }
    return new Uint8Array(await new Blob(out).arrayBuffer());
  }
  async function pack(o) { const u = new TextEncoder().encode(JSON.stringify(o)); return window.CompressionStream ? 'z' + b64(await pipe(u, new CompressionStream('deflate-raw'))) : 'j' + b64(u); }
  async function unpack(t) { const u = un64(t.slice(1)); if (u.length > MAX) throw Error('grande'); return JSON.parse(new TextDecoder().decode(t[0] === 'z' ? await pipe(u, new DecompressionStream('deflate-raw')) : u)); }
  const find = s => String(s).match(/#c=([zj][\w-]+)/)?.[1];

  function content(v) { // v: r:id o p:id. Nunca incluye sesiones, marcas, peso corporal ni datos de la cuenta
    const [k, id] = v.split(':'), p = k === 'p' && S.plans.find(p => p.id === id), rs = p ? [...new Set(p.days.map(d => d.rid))].map(R).filter(Boolean) : [R(id)];
    return {
      v: 1, t: k, n: p ? p.name : rs[0].name, d: p ? p.days.filter(d => R(d.rid)).map(d => [rs.findIndex(r => r.id === d.rid), d.label]) : [],
      r: rs.map(r => ({ n: r.name, c: r.color, i: r.items.map(i => { const x = E(i.ex); return [x.name, x.cat, i.block, i.series, i.reps, opt.kg ? i.kg : '', i.rest, i.mins, ...(opt.extra ? [x.notes, x.alt, x.videos.map(y => [y.id, y.title])] : [])]; }) })),
    };
  }
  function clean2(o) { // lo recibido viene de otra persona: solo pasa la forma esperada
    const t = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : '', ar = v => Array.isArray(v) ? v : [], nn = (v, m) => Math.min(m, Math.max(0, Math.round(Number(v)) || 0));
    if (o?.v !== 1) throw Error('forma');
    const r = ar(o.r).slice(0, 14).map(q => ({ name: t(q?.n, 60).trim() || T('Rutina'), color: nn(q?.c, 99), items: ar(q?.i).slice(0, 40).filter(Array.isArray).map(i => ({ name: t(i[0], 100).trim(), cat: Object.hasOwn(CATS, i[1]) ? i[1] : 'Peso', block: t(i[2], 40) || 'Sesión', series: t(i[3], 20), reps: t(i[4], 20), kg: num(i[5]) > 0 && num(i[5]) < 1000 ? String(num(i[5])) : '', rest: nn(i[6], 3600), mins: nn(i[7], 600), notes: t(i[8], 500), alt: t(i[9], 200), videos: ar(i[10]).filter(v => /^[\w-]{11}$/.test(v?.[0])).slice(0, 5).map(v => ({ id: v[0], title: t(v[1], 200), ch: '' })) })).filter(i => i.name) }));
    if (!r.some(q => q.items.length)) throw Error('forma');
    return { plan: o.t === 'p', name: t(o.n, 60).trim() || T('Nuevo plan'), rs: r, days: ar(o.d).slice(0, 31).filter(d => Number.isInteger(d?.[0]) && r[d[0]]).map(d => ({ i: d[0], label: t(d[1], 60) })) };
  }

  // ---- Enviar ----
  async function open(v) {
    cur = v; const o = content(v), base = DEMO || location.protocol === 'file:' ? 'https://TU-USUARIO.github.io/na-gym/' : location.origin + location.pathname.replace(/index\.html$/, '');
    link = `${base}#c=${await pack(o)}`;
    const text = `${o.t === 'p' ? T('Te comparto mi plan de entrenamiento:') : T('Te comparto mi rutina:')} ${o.n}`, ck = (k, l) => `<label class="ck"><input type="checkbox" data-sopt="${k}" ${opt[k] ? 'checked' : ''}>${l}</label>`;
    sheet(T('Compartir') + ' ' + o.n, `<p>«Quien abra el enlace ve una vista previa y puede agregarlo a su app. Tu versión no cambia si la otra persona la edita.»</p>
    ${ck('extra', T('Incluir videos, notas y alternativas'))}${ck('kg', T('Incluir los kilos de mi plan'))}
    <p class="mut">«Nunca se incluyen tus sesiones, tus marcas, tu perfil ni tu cuenta. Revisa que las notas no tengan algo personal: quien tenga el enlace puede verlo, y no se puede anular.»</p>
    <div class="btns">${navigator.share && !DEMO ? '<button class="btn pri wide" data-a="shNative">«Compartir por WhatsApp u otra app»</button>' : ''}<a class="btn" id="sh-mail" href="mailto:?subject=${encodeURIComponent(o.n + ' - tolift')}&body=${encodeURIComponent(text + '\n\n' + link)}">«Enviar por correo»</a><button class="btn" data-a="shCopy">«Copiar enlace»</button></div>
    ${link.length > 1900 ? '<p class="mut" style="margin-top:10px">«El enlace es largo porque lleva todo el contenido. Si tu correo lo corta, usa Copiar enlace y pégalo.»</p>' : ''}
    <textarea class="in" id="sh-link" readonly rows="3" aria-label="«Enlace»" style="margin-top:12px;font-size:13px">${esc(link)}</textarea>`, () => v[0] === 'p' ? sheetPlan(v.slice(2)) : sheetRoutine(v.slice(2)));
    open.text = text;
  }
  // ---- Recibir ----
  async function receive(t) {
    try { got = clean2(await unpack(t)); last = t; } catch { got = null; return toast(T('Ese enlace no trae una rutina válida o está incompleto')); }
    preview();
  }
  const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
  function preview() {
    const g = got;
    sheet(g.name, `<p class="mut">${g.plan ? '«Plan de entrenamiento compartido contigo.»' : '«Rutina compartida contigo.»'} «Revísalo antes de agregarlo: lo creó otra persona y puede no ser adecuado para ti.»</p>
    ${ios() ? '<div class="empty" style="margin-top:12px"><p>«¿Usas tolift desde el ícono de tu iPhone? Ahí los datos van aparte. Copia el enlace, abre la app y toca Rutinas, Más opciones, Importar.»</p><div class="btns"><button class="btn" data-a="shCopyGot">«Copiar enlace»</button></div></div>' : ''}
    ${g.plan && g.days.length ? `<h2>«Días»</h2><p>${g.days.map(d => esc(d.label || g.rs[d.i].name)).join(' · ')}</p>` : ''}
    ${g.rs.map(q => `<h2>${esc(q.name)}</h2><ul class="list">${q.items.map(i => `<li><div class="go"><b>${esc(i.name)}</b><small>${esc([T(i.block), planText(i), i.videos.length && plural(i.videos.length, T('video'), T('videos'))].filter(Boolean).join(' · '))}</small>${i.notes ? `<small style="display:block">${esc(i.notes)}</small>` : ''}</div></li>`).join('')}</ul>`).join('')}
    <div class="decide">${g.plan ? '<label class="ck"><input type="checkbox" id="sh-use">«Usar este plan desde ahora»</label>' : ''}<button class="btn pri wide" data-a="shAdd">«Agregar a mi app»</button><div style="grid-template-columns:1fr"><button class="btn" data-a="close">«No agregar»</button></div></div>`);
  }
  const uniq = (n, l) => { let s = n, i = 2; while (l.some(x => norm(x.name) === norm(s))) s = `${n} (${i++})`; return s; };
  function add(use) {
    const g = got, ids = g.rs.map(q => {
      const r = { id: 'r' + uid(), name: uniq(q.name, S.routines), color: q.color % COLS.length, items: q.items.map(i => { const had = findEx(i.name), x = getEx(i.name, i.cat); if (!had) Object.assign(x, { notes: i.notes, alt: i.alt, videos: i.videos }); return { id: 'i' + uid(), ex: x.id, block: i.block, series: i.series, reps: i.reps, kg: i.kg, rest: i.rest, mins: i.mins }; }) };
      S.routines.push(r); return r.id;
    });
    if (g.plan) { const p = { id: 'p' + uid(), name: uniq(g.name, S.plans), days: g.days.map(d => ({ id: 'd' + uid(), rid: ids[d.i], label: d.label })) }; S.plans.push(p); if (use) S.plan = p.id; }
    ui.rid = null;
  }
  // El enlace se guarda hasta que la persona haya entrado y se borra de la barra de direcciones
  function catchLink() { const t = find(location.hash); if (!t) return; try { sessionStorage.setItem(PEND, t); } catch { } history.replaceState(null, '', location.pathname + location.search); }
  function check() { let t; try { t = sessionStorage.getItem(PEND); if (t) sessionStorage.removeItem(PEND); } catch { } if (t) receive(t); }
  if (!DEMO) { catchLink(); addEventListener('hashchange', () => { catchLink(); if (!needLogin() && (!ACC || S.profile)) check(); }); }

  const copy = async t => { try { await navigator.clipboard.writeText(t); toast(T('Enlace copiado')); } catch { const e = $('#sh-link'); if (e) { e.focus(); e.select(); } toast(T('No se pudo copiar. Selecciona el texto y cópialo.')); } };
  Object.assign(A, {
    share: (_, d) => open(d.id),
    shNative: () => navigator.share({ title: 'tolift', text: open.text, url: link }).catch(() => { }),
    shCopy: () => copy(link), shCopyGot: () => copy(location.origin + location.pathname + '#c=' + last),
    shAdd: () => { const use = $('#sh-use')?.checked; closeSheet(); undoable(got.plan ? T('Plan agregado') : T('Rutina agregada'), () => add(use)); go('rutinas'); },
    shImport: () => sheet(T('Importar'), `<form data-form="shin"><label class="f">«Enlace que te enviaron»<textarea id="sh-in" rows="4" required placeholder="https://…#c=…"></textarea></label><p class="mut">«Primero verás una vista previa.»</p><div class="btns"><button class="btn pri">«Ver»</button></div></form>`),
  });
  FORMS.shin = () => { const t = find($('#sh-in').value); t ? receive(t) : toast(T('Ese texto no trae un enlace de tolift')); };
  document.addEventListener('change', e => { const k = e.target.dataset.sopt; if (k) { opt[k] = e.target.checked; keepY(() => open(cur)); } });
  return { check };
})();
