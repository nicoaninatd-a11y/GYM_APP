/** Búsquedas compartidas de NA Gym. Va en una planilla TUYA, no en la app.
 *  1) ¿Alguien ya buscó esto en los últimos 30 días? Responde desde la planilla, sin gastar cupo.
 *  2) ¿Es nueva? Le pregunta a YouTube, gasta 1 de las 100 del día y la guarda para todos.
 *  No recibe ni guarda quién buscó. Pega tu clave SOLO aquí: nunca en GitHub.
 */
const CLAVE_YOUTUBE = 'PEGA_AQUI_TU_CLAVE';
const DIAS = 30;           // máximo que permite YouTube
const NUEVAS_POR_MINUTO = 15; // freno por si alguien intenta gastar tu cupo

// Ejecuta esta función una vez: crea la hoja, pide los permisos y programa la limpieza diaria
function instalar() {
  hoja_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('limpiar').timeBased().everyDays(1).atHour(4).create();
  UrlFetchApp.fetch('https://www.googleapis.com/youtube/v3/i18nLanguages?part=snippet&key=' + CLAVE_YOUTUBE); // falla si la clave está mal
}

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let h = ss.getSheetByName('Búsquedas');
  if (!h) { h = ss.insertSheet('Búsquedas'); h.appendRow(['Clave', 'Búsqueda', 'Guardada (ms)', 'Veces usada', 'Resultados']); h.setFrozenRows(1); }
  return h;
}

// "Técnica REMO" y "remo técnica" cuentan como la misma búsqueda
function clave_(q) {
  const p = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(String);
  return 'q:' + p.filter((x, i) => p.indexOf(x) === i).sort().join(' ');
}

function limpiar() { // borra lo que cumplió 30 días
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const h = hoja_(), v = h.getDataRange().getValues(), min = Date.now() - DIAS * 864e5;
    for (let i = v.length - 1; i > 0; i--) if (Number(v[i][2]) < min) h.deleteRow(i + 1);
  } finally { lock.releaseLock(); }
}

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let q; try { q = String(JSON.parse(e.postData.contents).q || '').trim(); } catch (err) { return out({ error: 'formato' }); }
  const k = clave_(q);
  if (q.length > 100 || k.length < 5) return out({ error: 'formato' });
  const lock = LockService.getScriptLock(); // si dos personas buscan lo mismo a la vez, gasta una sola
  if (!lock.tryLock(20000)) return out({ error: 'ocupado' });
  try {
    const h = hoja_(), v = h.getDataRange().getValues(), i = v.findIndex((f, n) => n > 0 && f[0] === k);
    if (i > 0 && Date.now() - Number(v[i][2]) < DIAS * 864e5) {
      h.getRange(i + 1, 4).setValue(Number(v[i][3]) + 1);
      return out({ items: JSON.parse(v[i][4]), guardada: true });
    }
    const c = CacheService.getScriptCache(), m = 'm' + Math.floor(Date.now() / 60000), n = Number(c.get(m)) || 0;
    if (n >= NUEVAS_POR_MINUTO) return out({ error: 'ocupado' });
    c.put(m, String(n + 1), 120);
    const r = UrlFetchApp.fetch('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=12&relevanceLanguage=es&q=' + encodeURIComponent(q) + '&key=' + CLAVE_YOUTUBE, { muteHttpExceptions: true });
    const t = r.getContentText();
    if (r.getResponseCode() !== 200) return out({ error: /quota|rateLimit/i.test(t) ? 'cupo' : 'youtube' });
    const items = (JSON.parse(t).items || []).filter(x => x.id && x.id.videoId).map(x => ({ id: x.id.videoId, title: x.snippet.title, ch: x.snippet.channelTitle }));
    if (i > 0) h.deleteRow(i + 1);
    const fila = h.getLastRow() + 1, rg = h.getRange(fila, 1, 1, 5);
    rg.setNumberFormats([['@', '@', '0', '0', '@']]); // texto como texto: nada se ejecuta como fórmula
    rg.setValues([[k, q.replace(/^[=+@-]+/, ''), Date.now(), 1, JSON.stringify(items)]]);
    return out({ items: items, guardada: false });
  } catch (err) { return out({ error: 'planilla' }); } finally { lock.releaseLock(); }
}
