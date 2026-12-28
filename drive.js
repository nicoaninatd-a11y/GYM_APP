'use strict';
// Selector oficial de Google Drive. La app le pasa el permiso y recibe solo los archivos elegidos.
(() => {
  const say = o => parent.postMessage({ nagym: 'drive', ...o }, location.origin);
  if (parent === window) return;
  const fail = t => { document.getElementById('m').textContent = t; };
  let used = false;
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== parent || e.data?.nagym !== 'abrir' || used) return; used = true;
    const s = document.createElement('script'); s.src = 'https://apis.google.com/js/api.js';
    s.onerror = () => fail('No se pudo cargar el selector de Google. Revisa tu conexión.');
    s.onload = () => gapi.load('picker', { callback: () => open(e.data), onerror: () => fail('No se pudo cargar el selector de Google.') });
    document.head.append(s);
  });
  function open({ token, key, app, mimes }) {
    const g = google.picker, view = () => new g.DocsView(g.ViewId.DOCS).setMimeTypes(mimes).setMode(g.DocsViewMode.LIST).setIncludeFolders(true).setSelectFolderEnabled(false);
    new g.PickerBuilder().addView(view().setParent('root')).addView(view()).enableFeature(g.Feature.MULTISELECT_ENABLED)
      .setOAuthToken(token).setDeveloperKey(key).setAppId(app).setOrigin(location.origin).setLocale('es').setSize(innerWidth, innerHeight)
      .setCallback(d => {
        const a = d[g.Response.ACTION];
        if (a === g.Action.PICKED) say({ files: d[g.Response.DOCUMENTS].map(f => ({ id: f[g.Document.ID], name: f[g.Document.NAME] })) });
        else if (a === g.Action.CANCEL) say({ cancel: true });
      }).build().setVisible(true);
    fail('');
  }
  say({ ready: true });
})();
