'use strict';
/* PDF de texto, sin librerías. Usa Helvetica, que todo lector de PDF trae, con acentos y ñ. */
const PDF = (() => {
  // Ancho de cada letra de Helvetica normal, del espacio (32) a ~ (126), en milésimas
  const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const CP = { '€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151 };
  const code = c => { const n = c.codePointAt(0); return n < 256 && (n < 128 || n > 159) ? n : CP[c] ?? 0; };
  const clean = t => [...String(t).replace(/→/g, '>').replace(/\s+/g, ' ')].filter(code).join('');
  const width = (t, s, b) => [...t].reduce((a, c) => { const k = c.normalize('NFD').charCodeAt(0); return a + (W[k - 32] ?? 600); }, 0) * s / 1000 * (b ? 1.07 : 1);
  function wrap(t, s, b, max) {
    const out = []; let l = '';
    for (let w of clean(t).split(' ')) {
      while (width(w, s, b) > max) { let i = w.length; while (width(w.slice(0, i), s, b) > max) i--; if (l) out.push(l); l = ''; out.push(w.slice(0, i)); w = w.slice(i); }
      if (l && width(l + ' ' + w, s, b) > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w;
    }
    if (l) out.push(l); return out;
  }
  const lit = t => '(' + [...t].map(c => { const n = code(c), s = String.fromCharCode(n); return /[()\\]/.test(s) ? '\\' + s : n > 126 ? '\\' + n.toString(8) : s; }).join('') + ')';
  // blocks: { t: texto, s: tamaño, b: negrita, up: espacio antes, x: sangría }
  function make(title, blocks) {
    const PW = 595, PH = 842, M = 56, pages = [[]]; let y = PH - M;
    for (const { t, s = 11, b = false, up = 4, x = 0 } of blocks) {
      const ls = wrap(t, s, b, PW - 2 * M - x), h = s * 1.4; y -= up;
      if (b && y - h * (ls.length + 2) < M) { pages.push([]); y = PH - M; } // un título no queda solo al pie
      for (const l of ls) { if (y - h < M) { pages.push([]); y = PH - M; } y -= h; pages.at(-1).push(`BT /${b ? 'B' : 'R'} ${s} Tf ${M + x} ${y.toFixed(1)} Td ${lit(l)} Tj ET`); }
    }
    const o = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}]>>`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>', `<</Title${lit(clean(title))}/Producer(tolift)>>`];
    pages.forEach((p, i) => { const c = [...p, `BT /R 9 Tf ${PW - M - 40} 30 Td (${i + 1} / ${pages.length}) Tj ET`].join('\n'); o.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<</Font<</R 3 0 R/B 4 0 R>>>>/Contents ${7 + i * 2} 0 R>>`, `<</Length ${c.length}>>stream\n${c}\nendstream`); });
    let s = '%PDF-1.4\n'; const at = o.map((x, i) => { const n = s.length; s += `${i + 1} 0 obj\n${x}\nendobj\n`; return n; }), xr = s.length;
    s += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${o.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${xr}\n%%EOF`;
    return s; // solo ASCII
  }
  return { make };
})();
