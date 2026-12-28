'use strict';
/* Apariencia: diseños, colores, letra y distribución. Solo cambia cómo se ve la app, nunca los datos.
   La elección queda en este equipo. Se carga antes que la página para que no parpadee al abrir.
   Cada disciplina tiene una imagen quieta en img/ y un ícono en iconos.js. Nada se mueve solo: no gasta batería. */
const Look = (() => {
  const KEY = 'nagym.estilo', HEX = /^#[0-9a-f]{6}$/i;

  // ---------- Color ----------
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const over = c => con('#ffffff', c) >= 4.5 || con('#ffffff', c) >= con('#161616', c) ? '#ffffff' : '#161616'; // letra que se lee sobre ese color
  const legible = (c, bg, min, ink = over(bg)) => { for (let t = 0; t <= 1; t += .1) { const m = mix(c, ink, t); if (con(m, bg) >= min) return m; } return ink; };

  // ---------- Diseños ----------
  // id: [español, inglés, color de los botones, fondo de la app, fondo del encabezado, detalle, letra, distribución, tarjetas, menú, forma del encabezado]
  // La imagen es img/id.webp y su miniatura img/m/id.webp. El fondo del encabezado es el color del lado izquierdo de la imagen, para que se fundan.
  // Formas: full (de lado a lado), card (tarjeta), tall (afiche), slash (corte diagonal), circle (círculo), arch (arco)
  const GR = [
    ['ele', 'Elegantes', 'Elegant', {
      sobrio: ['Sobrio', 'Understated', '', '', '', '#8b8f98', 'archivo', 'list', 'fine', 'bar'],
      clasico: ['Clásico', 'Classic', '', '', '', '#c4161c', 'archivo', 'list', 'soft', 'bar'],
    }],
    ['com', 'Combate', 'Combat', {
      ring: ['Ring de boxeo', 'Boxing ring', '#a3151c', '#fbf7f2', '#0c0304', '#2f6fe0', 'anton', 'cards', 'slab', 'block', 'full'],
      saco: ['Saco de boxeo', 'Punching bag', '#e0a12b', '#1b1815', '#0d0904', '#8f2a1a', 'archivo', 'cards', 'line', 'bar', 'card'],
      noche: ['Noche de pelea', 'Fight night', '#4a1fb8', '#120c22', '#140a2e', '#ff2e63', 'bangers', 'tiles', 'glow', 'pill', 'tall'],
      judo: ['Judo', 'Judo', '#1d3f6e', '#f6f4ee', '#2b4060', '#e0b03a', 'archivo', 'list', 'line', 'bar', 'arch'],
      taekwondo: ['Taekwondo', 'Taekwondo', '#0f6e6a', '#f3faf8', '#204447', '#e5383b', 'archivo', 'cards', 'slab', 'block', 'full'],
      lucha: ['Lucha libre', 'Freestyle wrestling', '#c8472b', '#fdf6f0', '#76210f', '#f2a93b', 'anton', 'cards', 'slab', 'block', 'slash'],
      greco: ['Lucha grecorromana', 'Greco-Roman wrestling', '#2f5d8a', '#f7f4ec', '#122c42', '#e2c58a', 'playfair', 'list', 'line', 'bar', 'tall'],
      esgrima: ['Esgrima', 'Fencing', '#23262e', '#f5f5f3', '#2b2d36', '#d9b44a', 'playfair', 'list', 'line', 'bar', 'full'],
      kick: ['Kickboxing', 'Kickboxing', '#b83a0c', '#1a1310', '#1a0f0a', '#ffd23f', 'anton', 'cards', 'slab', 'block', 'full'],
      marcial: ['Artes marciales', 'Martial arts', '#1f1c1b', '#f8f3e8', '#1f1c1b', '#d7263d', 'anton', 'list', 'slab', 'block', 'circle'],
    }],
    ['pel', 'Pelota y raqueta', 'Ball and racket', {
      futbol: ['Fútbol', 'Football', '#17743a', '#f3faf1', '#17743b', '#ffffff', 'archivo', 'cards', 'line', 'block', 'card'],
      basquet: ['Básquetbol', 'Basketball', '#2a3f73', '#fff7ec', '#2d4275', '#e2351d', 'anton', 'tiles', 'line', 'pill', 'arch'],
      tres: ['Básquetbol 3x3', '3x3 basketball', '#3a2e8c', '#14122b', '#413590', '#ffcf33', 'bangers', 'tiles', 'pop', 'pill', 'slash'],
      voley: ['Vóleibol', 'Volleyball', '#1f5fbf', '#f3f7ff', '#2362c0', '#ffd23f', 'fredoka', 'cards', 'soft', 'pill', 'circle'],
      voleyplaya: ['Vóleibol playa', 'Beach volleyball', '#f6c667', '#fffaf0', '#f1c46e', '#e8603c', 'fredoka', 'cards', 'soft', 'pill', 'card'],
      balonmano: ['Balonmano', 'Handball', '#0e6b8f', '#f0f9fc', '#0f6b8f', '#f25c3b', 'archivo', 'cards', 'slab', 'block', 'full'],
      rugby: ['Rugby 7', 'Rugby sevens', '#2c5a3a', '#f5f8f1', '#2d5a3b', '#e9b949', 'anton', 'cards', 'slab', 'block', 'tall'],
      hockeyc: ['Hockey césped', 'Field hockey', '#1467b3', '#f0f7ff', '#1567b3', '#ffe14d', 'archivo', 'cards', 'line', 'block', 'slash'],
      tenis: ['Tenis', 'Tennis', '#a9482a', '#fdf5ec', '#a7482a', '#e7f04a', 'playfair', 'list', 'line', 'bar', 'arch'],
      mesa: ['Tenis de mesa', 'Table tennis', '#12633f', '#f2faf5', '#12623f', '#e23b34', 'nunito', 'tiles', 'soft', 'pill', 'card'],
      badminton: ['Bádminton', 'Badminton', '#20756b', '#f1faf8', '#24786e', '#ffd166', 'nunito', 'cards', 'soft', 'pill', 'circle'],
      padel: ['Pádel', 'Padel', '#1848a8', '#eff4ff', '#2955ad', '#ff6b3d', 'nunito', 'tiles', 'soft', 'pill', 'card'],
      golf: ['Golf', 'Golf', '#bfe0ef', '#fbfaf1', '#a9d0cd', '#e4572e', 'playfair', 'list', 'line', 'bar', 'tall'],
    }],
    ['agu', 'Agua', 'Water', {
      natacion: ['Natación', 'Swimming', '#0874b0', '#eef8fe', '#0976b1', '#ffce3a', 'nunito', 'cards', 'soft', 'pill', 'tall'],
      abiertas: ['Aguas abiertas', 'Open water swimming', '#1a5f86', '#f1f8fb', '#19597d', '#ff7a2f', 'nunito', 'list', 'line', 'bar', 'card'],
      natart: ['Natación artística', 'Artistic swimming', '#0a7c8c', '#f0fbfb', '#0b7c8c', '#ff9ec2', 'fredoka', 'tiles', 'soft', 'pill', 'circle'],
      clavados: ['Saltos ornamentales', 'Diving', '#2f6cc0', '#f2f7ff', '#326fc1', '#ffd86b', 'archivo', 'cards', 'line', 'bar', 'full'],
      waterpolo: ['Waterpolo', 'Water polo', '#00747f', '#effafa', '#047b85', '#ffd21f', 'archivo', 'cards', 'slab', 'block', 'full'],
      remo: ['Remo', 'Rowing', '#27548a', '#f4f7fb', '#2c5a90', '#f2b134', 'archivo', 'list', 'line', 'bar', 'tall'],
      canoas: ['Canotaje slalom', 'Canoe slalom', '#1f776e', '#f1faf7', '#257e74', '#e63946', 'nunito', 'cards', 'soft', 'pill', 'full'],
      canoav: ['Canotaje velocidad', 'Canoe sprint', '#345c7c', '#f4f8fa', '#375e7e', '#f4a259', 'archivo', 'cards', 'slab', 'bar', 'slash'],
      vela: ['Vela', 'Sailing', '#2b6cb0', '#f3f8fd', '#2a67a7', '#ff5a4e', 'playfair', 'list', 'line', 'bar', 'arch'],
      surf: ['Surf', 'Surfing', '#f2a07b', '#fff8f3', '#f1a07b', '#ffe08a', 'fredoka', 'tiles', 'soft', 'pill', 'tall'],
    }],
    ['rue', 'Bicicleta, tabla y caballo', 'Bike, board and horse', {
      ruta: ['Ciclismo de ruta', 'Road cycling', '#e9b824', '#fffbea', '#e6b529', '#1f4fa3', 'archivo', 'cards', 'slab', 'bar', 'slash'],
      pista: ['Ciclismo de pista', 'Track cycling', '#c98f4e', '#fdf7ee', '#c98f4f', '#1b3a6b', 'archivo', 'cards', 'line', 'block', 'arch'],
      mtb: ['Mountain bike', 'Mountain biking', '#5b7042', '#f8f7ef', '#5a6f41', '#ffb03b', 'anton', 'cards', 'slab', 'block', 'card'],
      bmxr: ['BMX carrera', 'BMX racing', '#a8481f', '#fcf5ef', '#a84920', '#ffd23f', 'anton', 'cards', 'slab', 'block', 'slash'],
      bmxf: ['BMX estilo libre', 'BMX freestyle', '#6b3fa0', '#17112a', '#6b40a0', '#4fe0c0', 'bangers', 'tiles', 'pop', 'pill', 'full'],
      skate: ['Skate', 'Skateboarding', '#ff5fa8', '#1b1134', '#fd64aa', '#ffe14d', 'bangers', 'tiles', 'pop', 'pill', 'full'],
      doma: ['Doma clásica', 'Dressage', '#3b3a52', '#f7f5f1', '#3c3b52', '#c9a45c', 'playfair', 'list', 'line', 'bar', 'arch'],
      salto: ['Salto ecuestre', 'Show jumping', '#35704d', '#f6f9f3', '#3a7452', '#e4483b', 'playfair', 'cards', 'line', 'bar', 'card'],
      completo: ['Concurso completo', 'Eventing', '#5f7034', '#f8f8ef', '#64753a', '#e8b23a', 'archivo', 'cards', 'slab', 'bar', 'full'],
    }],
    ['esc', 'Escalada y montaña', 'Climbing and mountain', {
      escalada: ['Escalada', 'Sport climbing', '#2d6a70', '#f8f3e9', '#2d6a70', '#ff8a3d', 'fredoka', 'cards', 'line', 'pill', 'slash'],
      boulder: ['Boulder', 'Bouldering', '#5b3a9e', '#faf6ff', '#5b3a9e', '#ffb627', 'bangers', 'tiles', 'soft', 'pill', 'circle'],
      roca: ['Escalada en roca', 'Rock climbing', '#9c4a1f', '#fff7ec', '#f3b56b', '#b4401f', 'archivo', 'cards', 'slab', 'bar', 'full'],
      velocidad: ['Escalada de velocidad', 'Speed climbing', '#b3202c', '#fff5f3', '#b3202c', '#ffd23f', 'anton', 'cards', 'slab', 'block', 'full'],
      montana: ['Montañismo', 'Mountaineering', '#2b4c7e', '#f3f7fb', '#2c4e80', '#f2603c', 'playfair', 'list', 'line', 'bar', 'card'],
    }],
    ['cue', 'Fuerza, cuerpo y ritmo', 'Strength, body and rhythm', {
      gimnasio: ['Gimnasio', 'Gym', '#343c48', '#f3f5f8', '#202d37', '#ffb627', 'archivo', 'cards', 'soft', 'block', 'card'],
      halterofilia: ['Halterofilia', 'Weightlifting', '#2b2f38', '#f5f6f8', '#55534e', '#e0383e', 'anton', 'list', 'slab', 'block', 'slash'],
      crossfit: ['CrossFit', 'CrossFit', '#c6f135', '#15181a', '#272e2e', '#ff5a36', 'archivo', 'tiles', 'slab', 'bar', 'slash'],
      hiit: ['HIIT', 'HIIT', '#cf2b20', '#151212', '#d03324', '#ffd23f', 'anton', 'cards', 'slab', 'block', 'slash'],
      gimart: ['Gimnasia artística', 'Artistic gymnastics', '#8a1f4b', '#fdf4f7', '#8a204b', '#f0c36b', 'playfair', 'list', 'line', 'bar', 'arch'],
      ritmica: ['Gimnasia rítmica', 'Rhythmic gymnastics', '#c43a6d', '#fff5f9', '#c33b6d', '#ffd86b', 'fredoka', 'tiles', 'soft', 'pill', 'circle'],
      trampolin: ['Trampolín', 'Trampoline', '#4056c7', '#f4f5ff', '#4156c6', '#ff9f43', 'fredoka', 'tiles', 'soft', 'pill', 'tall'],
      breaking: ['Breaking', 'Breaking', '#ff7a1a', '#17130f', '#fd7a1b', '#20c5b5', 'bangers', 'tiles', 'pop', 'block', 'slash'],
      yoga: ['Yoga', 'Yoga', '#6f5aa3', '#faf6ff', '#705ca4', '#ffb18a', 'nunito', 'list', 'soft', 'pill', 'arch'],
      pilates: ['Pilates', 'Pilates', '#eeb0c0', '#fff7f9', '#edafbf', '#a03e60', 'nunito', 'list', 'line', 'pill', 'circle'],
    }],
    ['pis', 'Pista y precisión', 'Track and precision', {
      atletismo: ['Atletismo', 'Athletics', '#143a78', '#f3f7ff', '#072a3d', '#ffb703', 'archivo', 'cards', 'slab', 'bar', 'slash'],
      triatlon: ['Triatlón', 'Triathlon', '#0b6d7c', '#f1fafb', '#10a1a7', '#ffb703', 'archivo', 'cards', 'line', 'pill', 'full'],
      pentatlon: ['Pentatlón moderno', 'Modern pentathlon', '#5b2a6e', '#faf5fc', '#5b2b6e', '#e0a020', 'playfair', 'list', 'line', 'bar', 'card'],
      arco: ['Tiro con arco', 'Archery', '#e8dcc0', '#fffdf6', '#dfd7b9', '#d62f2f', 'archivo', 'cards', 'line', 'bar', 'circle'],
      tiro: ['Tiro deportivo', 'Shooting', '#4b5a3a', '#f7f8f2', '#4f5e3f', '#ff7a2f', 'archivo', 'list', 'line', 'bar', 'arch'],
    }],
    ['nie', 'Nieve y hielo', 'Snow and ice', {
      alpino: ['Esquí alpino', 'Alpine skiing', '#2f6fb5', '#f2f8ff', '#3d72ac', '#e63946', 'archivo', 'cards', 'line', 'bar', 'slash'],
      fondo: ['Esquí de fondo', 'Cross-country skiing', '#35719a', '#f4f9fc', '#3f769b', '#e0572f', 'nunito', 'list', 'line', 'bar', 'full'],
      saltoesqui: ['Salto de esquí', 'Ski jumping', '#1f3b63', '#f3f7fc', '#223f66', '#ffb627', 'archivo', 'cards', 'line', 'bar', 'full'],
      combinada: ['Combinada nórdica', 'Nordic combined', '#2c6e63', '#f2f9f7', '#38786d', '#f2a33a', 'nunito', 'list', 'line', 'bar', 'card'],
      freeski: ['Esquí acrobático', 'Freestyle skiing', '#7a4cc2', '#f8f4ff', '#855bc7', '#ffd23f', 'fredoka', 'tiles', 'soft', 'pill', 'slash'],
      snowboard: ['Snowboard', 'Snowboard', '#14264a', '#101a2c', '#16294d', '#ff5d8f', 'bangers', 'tiles', 'pop', 'pill', 'full'],
      skimo: ['Esquí de montaña', 'Ski mountaineering', '#4a5f73', '#f5f8fa', '#566a7c', '#f25f3a', 'archivo', 'list', 'line', 'bar', 'tall'],
      biatlon: ['Biatlón', 'Biathlon', '#244a3a', '#f4f9f6', '#3b5e51', '#f2c230', 'archivo', 'cards', 'slab', 'bar', 'card'],
      patart: ['Patinaje artístico', 'Figure skating', '#9fc6e0', '#f7fbfe', '#a0c7e0', '#b23a6f', 'playfair', 'list', 'line', 'pill', 'arch'],
      velhielo: ['Patinaje de velocidad', 'Speed skating', '#0e5e9c', '#f0f7fd', '#10629e', '#ff8a1f', 'archivo', 'cards', 'slab', 'bar', 'full'],
      corta: ['Pista corta', 'Short track', '#b32836', '#fdf4f5', '#b42b39', '#1b2a4a', 'archivo', 'cards', 'slab', 'block', 'full'],
      hockeyh: ['Hockey hielo', 'Ice hockey', '#12314f', '#f2f6fa', '#143452', '#e23b3b', 'anton', 'cards', 'slab', 'block', 'slash'],
      curling: ['Curling', 'Curling', '#4d6d87', '#f5f8fb', '#506f89', '#d63a3a', 'nunito', 'cards', 'soft', 'pill', 'circle'],
      bobsleigh: ['Bobsleigh', 'Bobsleigh', '#0a6484', '#f0f8fb', '#136c8b', '#f4b41a', 'archivo', 'cards', 'line', 'bar', 'full'],
      luge: ['Luge', 'Luge', '#6a3b8f', '#f9f5fd', '#7e549f', '#ff7b54', 'archivo', 'cards', 'line', 'pill', 'card'],
      skeleton: ['Skeleton', 'Skeleton', '#1c2030', '#f4f5f8', '#2a2f3f', '#e94f37', 'archivo', 'list', 'slab', 'block', 'slash'],
    }],
    ['div', 'Divertidos', 'Playful', {
      comic: ['Cómic', 'Comic', '#ffd60a', '#fffdf2', '#ffd933', '#e5243b', 'bangers', 'tiles', 'pop', 'block', 'full'],
      arcade: ['Arcade', 'Arcade', '#2f5d34', '#dbe8b4', '#1a4f37', '#b7d95b', 'pixel', 'tiles', 'pop', 'block', 'tall'],
      cuaderno: ['Cuaderno', 'Notebook', '#2a55b8', '#fffdf4', '#faf8ea', '#ffd84d', 'mano', 'list', 'paper', 'bar', 'card'],
    }],
  ];
  const BASE = 'sobrio', D = {}; // BASE: el que ve quien no ha elegido nada
  GR.forEach(([grp, , , l]) => Object.entries(l).forEach(([id, [es, en, c, b, i, k, f, ly, card, nav, h]]) => { D[id] = { grp, es, en, c, b, i, k, f, l: ly, card, nav, h }; }));
  const nameOf = id => LANG === 'en' ? D[id].en : D[id].es;
  // A qué diseño se parece una habilidad, según su nombre. Lo más específico va primero
  const LIKE = [[/kick|muay|mma/, 'kick'], [/hiit|interval|tabata|funcional/, 'hiit'], [/cross ?fit/, 'crossfit'], [/(nata|swim).*(artis|sincr)|(artis|sync).*swim/, 'natart'], [/clavad|ornament|diving/, 'clavados'], [/aguas? abiert|open water/, 'abiertas'], [/water ?polo/, 'waterpolo'], [/nata|swim|pisci|acua/, 'natacion'],
    [/box/, 'ring'], [/taek/, 'taekwondo'], [/judo/, 'judo'], [/grecor|greco/, 'greco'], [/lucha|wrestl/, 'lucha'], [/esgrim|fencing/, 'esgrima'], [/karate|jiu|marcial|martial|aikido|kung/, 'marcial'],
    [/tenis de mesa|ping|table tennis/, 'mesa'], [/badm/, 'badminton'], [/padel/, 'padel'], [/tenis|tennis/, 'tenis'], [/(vole|voll).*(playa|arena)|beach/, 'voleyplaya'], [/vole|volley/, 'voley'], [/3 ?x ?3/, 'tres'], [/basq|bask|balonc/, 'basquet'], [/balonm|handb/, 'balonmano'], [/rugby/, 'rugby'], [/hockey.*(hielo|ice)|ice hockey/, 'hockeyh'], [/hockey/, 'hockeyc'], [/futbol|soccer|futsal|football/, 'futbol'], [/golf/, 'golf'],
    [/triat/, 'triatlon'], [/pentat/, 'pentatlon'], [/biat/, 'biatlon'], [/\barco\b|archery/, 'arco'], [/\btiro|shoot/, 'tiro'], [/(kayak|cano).*slal|slal.*cano/, 'canoas'], [/kayak|canoa|canot|canoe/, 'canoav'], [/\bremo\b|rowing/, 'remo'], [/surf/, 'surf'], [/\bvela\b|sailing/, 'vela'],
    [/bmx.*(free|libre)/, 'bmxf'], [/bmx/, 'bmxr'], [/mtb|mountain ?bike/, 'mtb'], [/cicl.*pista|track cycl/, 'pista'], [/cicl|bici|bike|spinning|cycl/, 'ruta'], [/skate/, 'skate'], [/\bdoma\b|dressage/, 'doma'], [/eventing|concurso completo/, 'completo'], [/ecuest|equit|caball|hipic|horse|equest/, 'salto'],
    [/snow/, 'snowboard'], [/(ski|esqui).*(monta|mount)|skimo/, 'skimo'], [/(ski|esqui).*fondo|cross.?country/, 'fondo'], [/(ski|esqui).*(acro|free)|free.*ski/, 'freeski'], [/salto.*esqui|ski jump/, 'saltoesqui'], [/nordic/, 'combinada'], [/esqui\b|\bski/, 'alpino'], [/pista corta|short track/, 'corta'], [/(patin|skat).*(veloc|speed)|speed skat/, 'velhielo'], [/patin|skating/, 'patart'], [/curling/, 'curling'], [/bobs/, 'bobsleigh'], [/\bluge\b/, 'luge'], [/skeleton/, 'skeleton'],
    [/ritmic|rhythmic/, 'ritmica'], [/trampol/, 'trampolin'], [/gimnasia|gymnast|calisten|anillas/, 'gimart'], [/halter|weightlift|powerlift/, 'halterofilia'], [/boulder|bulder/, 'boulder'], [/(escal|climb).*(veloc|speed)|speed climb/, 'velocidad'], [/(escal|climb).*(roca|rock|cuerda|rope|lead)|rock climb|rap+el/, 'roca'], [/escal|climb/, 'escalada'], [/montanis|alpinis|mountaineer|trek|sender/, 'montana'], [/yoga/, 'yoga'], [/pilates/, 'pilates'], [/break/, 'breaking'], [/atlet|correr|running|trote|marat|athlet/, 'atletismo'], [/gimnasio|\bgym|pesas|fitness|muscul/, 'gimnasio']];

  // Letra: [títulos, texto]. Las muy llamativas van solo en los títulos, para que lo demás se lea bien
  const F = { archivo: ['', ''], nunito: ['Nunito', 'Nunito'], fredoka: ['Fredoka', 'Fredoka'], anton: ['Anton', ''], bangers: ['Bangers', 'Nunito'], mano: ['Patrick Hand', 'Patrick Hand'], pixel: ['Jersey 10', ''], playfair: ['Playfair Display', ''], facil: ['Atkinson Hyperlegible', 'Atkinson Hyperlegible'] };
  const FN = () => ({ archivo: T('Deportiva'), nunito: T('Redonda'), fredoka: T('Divertida'), anton: T('Cartel'), bangers: T('Cómic'), mano: T('A mano'), pixel: T('Videojuego'), playfair: T('Elegante'), facil: T('Fácil de leer') });
  const COLORS = ['#c4161c', '#e8590c', '#f4c20d', '#2f9e44', '#0a7f8c', '#1552b5', '#5a22d4', '#a61e78', '#ff5fa8', '#c6f135', '#6b4f3a', '#161616'];
  const BACKS = ['#ffffff', '#fff6e5', '#eef8fe', '#effaf0', '#fff0f5', '#f5efff', '#e6e6e2', '#141414', '#101c33', '#1d1230', '#10261c', '#2a1512'];

  // ---------- Elección ----------
  const clean = l => { const o = {}; if (D[l?.d] && l.d !== BASE) o.d = l.d; if (HEX.test(l?.c)) o.c = l.c.toLowerCase(); if (HEX.test(l?.b)) o.b = l.b.toLowerCase(); if (F[l?.f]) o.f = l.f; if (/^(list|cards|tiles)$/.test(l?.l)) o.l = l.l; return o; };
  let L = {}; try { L = clean(JSON.parse(localStorage.getItem(KEY))); } catch { }
  const now = () => { const d = D[L.d || BASE]; return { id: L.d || BASE, d, c: L.c || d.c, b: L.b || d.b, f: L.f || d.f, l: L.l || d.l }; };
  const fam = n => n ? `"${n}",Archivo,system-ui,sans-serif` : '';
  function apply() {
    const e = document.documentElement, n = now(), v = {}, { c, b, d } = n;
    const own = L.c && d.i && L.c !== d.c, hc = !d.i ? c : own ? (lum(L.c) > .5 ? L.c : legible(L.c, '#ffffff', 4.5, '#000000')) : d.i; // con color propio, la imagen se tiñe
    if (c) { v['--hc'] = hc; v['--hf'] = over(hc); v['--pri'] = c; v['--prif'] = over(c); if (!b) { v['--acct'] = `light-dark(${legible(c, '#ffffff', 4.5)},${legible(c, '#141414', 4.5)})`; v['--ch'] = v['--acct']; v['--prib'] = `light-dark(${con(c, '#ffffff') < 1.6 ? '#161616' : '#0000'},${con(c, '#141414') < 1.6 ? '#f3f3f1' : '#0000'})`; } }
    if (b) {
      const ink = over(b) === '#ffffff' ? '#f7f6f3' : '#161616', dark = ink !== '#161616', mid = con(ink, b) < 9, card = mid ? mix(b, dark ? '#000000' : '#ffffff', .22) : mix(b, ink, dark ? .08 : .055), acc = c || ink; // en un fondo de tono medio la tarjeta se aleja de la letra
      Object.assign(v, { '--bg': b, '--ink': ink, '--card': card, '--line': mix(b, ink, .2), '--mut': legible(mix(b, ink, .62), mid ? b : card, 4.5, ink), '--ok': legible(dark ? '#4fc888' : '#0b7a43', mid ? b : card, 4.5, ink), '--red': legible(dark ? '#ff6a62' : '#c4161c', mid ? b : card, 4.5, ink), '--acct': legible(acc, b, 4.5, ink), '--ch': legible(acc, b, 3, ink), '--prib': con(acc, b) < 1.6 ? ink : '#0000' });
      if (!c) { v['--pri'] = ink; v['--prif'] = b; }
    }
    if (F[n.f][0]) v['--ft'] = fam(F[n.f][0]); if (F[n.f][1]) v['--fb'] = fam(F[n.f][1]);
    v['--k'] = d.k; if (hc) { v['--g'] = mix(hc, over(hc) === '#ffffff' ? '#000000' : '#ffffff', over(hc) === '#ffffff' ? .34 : .4); v['--gf'] = over(v['--g']); } // la franja del avance
    for (const k of ['--hc', '--hf', '--pri', '--prif', '--prib', '--acct', '--ch', '--bg', '--ink', '--card', '--line', '--mut', '--ok', '--red', '--ft', '--fb', '--k', '--g', '--gf']) v[k] ? e.style.setProperty(k, v[k]) : e.style.removeProperty(k);
    e.style.colorScheme = b ? (v['--ink'] === '#161616' ? 'light' : 'dark') : '';
    Object.assign(e.dataset, { d: n.id, hd: n.id === 'sobrio' ? 'calm' : n.id === 'clasico' ? 'disc' : 'scene', lay: n.l, card: d.card, nav: d.nav, font: n.f, hl: d.h || '', tint: own ? '1' : '0' });
  }
  apply();

  // ---------- Imagen del encabezado ----------
  const scene = () => { const { id, d } = now(); return !d.i ? '' : `<i class="art" style="background-image:url(img/${id}.webp)"></i>`; };
  const mover = () => { const i = Ico(now().id); return i ? `<i class="trk"><i>${i}</i></i>` : ''; };
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const kindOf = name => { const n = plain(name); return LIKE.find(([re]) => re.test(n))?.[1]; };
  const badge = name => { const k = kindOf(name), d = D[k]; return d ? `<i class="bdg" style="--k:${d.k};--g:${mix(d.c, '#000000', .3)};background:${d.c};color:${over(d.c)}">${Ico(k)}</i>` : `<i class="bdg">${ic('wave')}</i>`; };

  // ---------- Pantalla de apariencia ----------
  let pane = 'd';
  let grp = '', q = '';
  const FACE = { sobrio: '<span class="cal"><i></i><i></i><i></i></span>', clasico: '<span class="disc" style="--p:70;--cf:#fff"></span>' };
  const thumb = id => { const d = D[id], c = d.i || (id === 'sobrio' ? '#17191d' : '#c4161c'); return `<button class="th" data-a="lookSet" data-k="d" data-v="${id}" aria-pressed="${now().id === id}" style="--hc:${c};background:${c};color:${over(c)}">${FACE[id] || `<img src="img/m/${id}.webp" alt="" width="300" height="200" loading="lazy" decoding="async">`}<b>${esc(nameOf(id))}</b></button>`; };
  const list = () => { // por categoría, o lo que calce con la búsqueda
    const w = plain(q.trim()), l = GR.filter(g => w || !grp || g[0] === grp).map(g => [LANG === 'en' ? g[2] : g[1], Object.keys(g[3]).filter(id => plain(D[id].es + ' ' + D[id].en).includes(w))]).filter(g => g[1].length);
    return l.length ? l.map(([t, ids]) => `<h2>${t}</h2><div class="ths">${ids.map(thumb).join('')}</div>`).join('') : `<p class="empty" style="margin-top:12px">${T('No hay un diseño con ese nombre.')}</p>`;
  };
  const sw = (k, list, cur) => `<div class="sws">${list.map(c => `<button class="sw" data-a="lookSet" data-k="${k}" data-v="${c}" aria-pressed="${cur === c}" aria-label="${T('Color')} ${c}" style="background:${c};color:${over(c)}">${cur === c ? ic('check') : ''}</button>`).join('')}<label class="sw any" aria-label="«Otro color»"><input type="color" data-look="${k}" value="${cur || '#888888'}">${ic('plus')}</label></div>`;
  const body = {
    d: () => `<input class="in" id="lk-q" type="search" autocomplete="off" placeholder="«Buscar una disciplina»" aria-label="«Buscar una disciplina»" value="${esc(q)}" style="margin-top:10px"><div class="chips" id="lk-g" role="group" aria-label="«Categoría»">${[['', T('Todos')], ...GR.map(g => [g[0], LANG === 'en' ? g[2] : g[1]])].map(([k, n]) => `<button class="chip flat ${grp === k ? 'on' : ''}" aria-pressed="${grp === k}" data-a="lookGrp" data-id="${k}">${n}</button>`).join('')}</div><div id="lk-l">${list()}</div>`,
    c: () => `<h2>«Color principal»</h2><p class="mut">«Encabezado, botones y gráficos.»</p>${sw('c', COLORS, now().c)}<h2>«Color de fondo»</h2><p class="mut">«La letra se ajusta sola para que siempre se lea bien.»</p>${sw('b', BACKS, now().b)}${L.c || L.b ? `<div class="btns"><button class="btn wide" data-a="lookSet" data-k="cb" data-v="">«Volver a los colores del diseño»</button></div>` : ''}`,
    f: () => `<h2>«Tipo de letra»</h2><div class="fts">${Object.entries(FN()).map(([k, n]) => `<button class="ft" data-a="lookSet" data-k="f" data-v="${k}" aria-pressed="${now().f === k}" style="font-family:${esc(fam(F[k][0]) || 'Archivo')}">${n}</button>`).join('')}</div>`,
    l: () => `<h2>«Cómo se ordenan tus rutinas y habilidades»</h2><div class="lys">${[['list', T('Lista'), '<rect x="4" y="7" width="40" height="6"/><rect x="4" y="19" width="40" height="6"/><rect x="4" y="31" width="40" height="6"/>'], ['cards', T('Tarjetas'), '<rect x="4" y="4" width="40" height="11" rx="3"/><rect x="4" y="18" width="40" height="11" rx="3"/><rect x="4" y="32" width="40" height="11" rx="3"/>'], ['tiles', T('Mosaico'), '<rect x="4" y="4" width="18" height="18" rx="3"/><rect x="26" y="4" width="18" height="18" rx="3"/><rect x="4" y="26" width="18" height="18" rx="3"/><rect x="26" y="26" width="18" height="18" rx="3"/>']].map(([k, n, s]) => `<button class="ly" data-a="lookSet" data-k="l" data-v="${k}" aria-pressed="${now().l === k}"><svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>${n}</button>`).join('')}</div>
    <div class="btns"><button class="btn wide" data-a="lookSet" data-k="all" data-v="">«Volver al estilo original»</button></div>`,
  };
  const prev = () => `<div class="top plain"><div class="stage">${scene()}</div><h1>${esc(nameOf(now().id))}</h1><p class="sub">«Así se verá tu app»</p></div>`;
  function open() {
    q = '';
    sheet(T('Apariencia'), `<div id="lk-prev">${prev()}</div><div class="seg" role="group" aria-label="«Qué cambiar»">${[['d', T('Diseño')], ['c', T('Colores')], ['f', T('Letra')], ['l', T('Orden')]].map(([k, n]) => `<button data-a="lookPane" data-id="${k}" aria-pressed="${pane === k}">${n}</button>`).join('')}</div><div id="lk-body">${tr(body[pane]())}</div>`);
  }
  const repaint = () => { const p = document.querySelector('#lk-prev'); if (p) p.innerHTML = prev(); };
  function set(k, v, soft) { // soft: mientras se arrastra el selector de color
    if (k === 'd') L = { d: v }; // un diseño nuevo llega con sus propios colores y letra
    else if (k === 'cb') { delete L.c; delete L.b; } else if (k === 'all') L = {}; else L[k] = v;
    L = clean(L); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { }
    apply(); repaint(); document.querySelectorAll('#view .stage').forEach(x => { x.innerHTML = scene(); }); if (soft) return;
    if (k === 'd' && document.querySelector('#lk-l')) return document.querySelectorAll('#lk-l .th').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === now().id)); // no redibuja la lista entera
    const b = document.querySelector('#lk-body'); if (b) b.innerHTML = tr(body[pane]());
  }
  const relist = () => { const l = document.querySelector('#lk-l'); if (l) l.innerHTML = list(); };
  const pick = g => { grp = g; q = ''; document.querySelector('#lk-q').value = ''; document.querySelectorAll('#lk-g .chip').forEach(b => { const on = b.dataset.id === g; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }); relist(); };
  document.addEventListener('input', e => { if (e.target.id === 'lk-q') { q = e.target.value; relist(); return; } const k = e.target.dataset?.look; if (k && e.target.type === 'color') set(k, e.target.value, true); });
  document.addEventListener('change', e => { const k = e.target.dataset?.look; if (k) set(k, e.target.value); });

  return { open, set, pick, scene, mover, badge, kindOf, now, pane: p => { pane = p; open(); }, ids: Object.keys(D) };
})();
