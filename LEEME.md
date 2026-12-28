# tolift

App web instalable, sin servidor propio. Los registros viven en el dispositivo y, con las cuentas activadas, en la planilla de cada persona.

## Instalarla en el celular (una vez, unos minutos)

El celular necesita que la app venga de una dirección `https`. GitHub Pages lo da gratis.

1. En el computador, descomprime la carpeta `na-gym`.
2. Crea una cuenta en https://github.com y luego un repositorio **público** llamado `GYM_APP`.
3. Toca *uploading an existing file* y arrastra **todo el contenido** de la carpeta, incluidas `fonts` e `icons`. Confirma con *Commit changes*.
4. Ve a *Settings > Pages*. En *Branch* elige `main` y `/ (root)`, y guarda.
5. En un par de minutos queda en `https://nicoaninatd-a11y.github.io/GYM_APP/`. Ábrela en el celular:
   - **iPhone:** Safari > Compartir > Agregar a inicio.
   - **Android:** Chrome > menú de tres puntos > Instalar app o Agregar a pantalla principal.
6. Desde ahí entra siempre por el ícono. En iPhone, el ícono y Safari guardan datos por separado.

El repositorio público muestra el código y tu rutina inicial. No muestra tus sesiones, tus marcas ni tu cuenta.

## Usarla solo en el computador

- Rápido: doble clic en `index.html`. Funciona todo menos reproducir videos dentro de la app.
- Completo: abre una terminal en la carpeta, ejecuta `python -m http.server 8000` y entra a `http://localhost:8000`.

## Activar las cuentas de Google (una vez, lo hace solo el dueño)

Sin este paso la app funciona sin cuentas y guarda todo en el dispositivo. Los usuarios no hacen nada de esto: solo tocan *Continuar con Google*.

1. En https://console.cloud.google.com crea un proyecto.
2. En *APIs y servicios > Biblioteca* habilita **Google Drive API** y **Google Sheets API**.
3. Configura la pantalla de consentimiento (*Google Auth Platform*): público **Externo**, tu nombre de app y tu correo. En permisos agrega `openid`, `email`, `profile` y `drive.file`.
4. Crea un cliente de OAuth de tipo **Aplicación web**. En *Orígenes autorizados de JavaScript* pon `https://nicoaninatd-a11y.github.io` (sin nada después). Para probar en el computador agrega `http://localhost` y `http://localhost:8000`.
5. Copia el ID de cliente en `config.js`, en `googleClientId`. **No copies el secreto del cliente**: la app no lo usa.
6. Completa el correo en `privacidad.html` y pon su dirección, `https://nicoaninatd-a11y.github.io/GYM_APP/privacidad.html`, en la pantalla de consentimiento.
7. En *Público* toca **Publicar app**. Mientras diga *Prueba*, solo entran los correos que agregues a mano, hasta 100.

El ID de cliente es público por diseño. Solo funciona desde las direcciones del paso 4.

## Lista de ejercicios con enlaces de YouTube

No hay nada que configurar. En *Ejercicios > Agregar ejercicio* cada persona escribe el nombre, una descripción si quiere, y pega el enlace de YouTube. La app no busca en YouTube ni usa claves.

- Todo queda en la hoja *APP Ejercicios guardados* de su planilla.
- Los ejercicios de las rutinas que aún no tienen enlace están en *Sin enlace todavía*, para agregárselo con un toque.
- Un ejercicio se puede eliminar si no está en una rutina ni en el historial. Si lo está, se le puede quitar el video.

## Apariencia

El ícono de la paleta, arriba en cada pantalla, abre *Apariencia*. También está en Ajustes. Cada persona elige lo suyo:

- **Diseño:** 83 opciones, con buscador y categorías. La app parte con *Sobrio*. Hay uno por cada disciplina de los Juegos de París 2024 y de Milano Cortina 2026, más una categoría de escalada y montaña (escalada, boulder, roca, velocidad y montañismo) y otros como saco, kickboxing, crossfit, HIIT, pádel, yoga, pilates, cómic, arcade y cuaderno. Todos menos *Sobrio* y *Clásico* traen una ilustración, su propia forma de encabezado y una barra que avanza con los ejercicios hechos. Nada se mueve solo, así que no gastan batería.
- **Colores:** principal y de fondo, con un selector para usar cualquiera. La letra se ajusta sola para que se lea.
- **Letra:** nueve tipos, uno pensado para leer fácil.
- **Orden:** rutinas y habilidades en lista, tarjetas o mosaico.

La elección queda en ese equipo: no va a la planilla ni cambia los datos. Los diseños están en `estilo.js`, en la tabla `GR`: ahí se cambian sus colores, su letra, su distribución y la forma de su encabezado. El diseño inicial es `BASE`.

Las ilustraciones están en `img/`, una por diseño y con el mismo nombre que en la tabla: `img/ring.webp` (1200×675, con el motivo a la derecha y la izquierda casi vacía para el texto) y su miniatura `img/m/ring.webp` (300×200). Para cambiar una, reemplaza los dos archivos, pon en la tabla el color del lado izquierdo como fondo del encabezado y sube el número de `na-gym-img-2` en `sw.js`. El celular solo baja las que se usan.

De dónde salen:

- **56 se armaron en Canva** con figuras gratuitas de su biblioteca (*Elementos*) y fondos hechos con formas. Son casi todas las que muestran deportistas. Las figuras son de sus autores y se usan con la licencia de contenido gratuito de Canva: valen como parte de estos diseños, pero no se pueden sacar y repartir sueltas ni usar como logo o marca.
- **9 son ilustraciones generadas antes en Canva**: ring, saco, lucha, halterofilia, gimnasio, crossfit, HIIT, atletismo y triatlón.
- **16 se dibujaron para la app**: cómic, arcade, cuaderno, pádel, aguas abiertas, natación artística, pista, tiro, pentatlón, combinada nórdica, skimo, skeleton, pista corta, curling, bobsleigh y luge.

## Plan en uso

Arriba en *Hoy* está el plan en uso. Al tocarlo se elige otro y la pantalla pasa de inmediato a la rutina que le toca. También se puede crear un plan nuevo o entrenar sin plan.

## Habilidades

En *Habilidades > Agregar habilidad* se crea cualquiera con su nombre. Se elige qué registrar (tiempo, metros o km), si se cuentan repeticiones y cómo se lleva:

- **Por separado:** sus sesiones quedan solo en su propia lista.
- **Junto a un plan:** además aparece en *Hoy* los días elegidos. Puede ir con un plan fijo o con el que esté en uso. También se agrega desde el plan, en *Habilidades junto a este plan*.

Cada habilidad puede tener **entrenamientos**, por ejemplo *HIIT sesión 1* y *HIIT sesión 2*. Cada uno lleva sus enlaces (YouTube se ve dentro de la app, los demás se abren aparte), sus ejercicios y su propio historial. Las repeticiones de cada ejercicio, como los golpes al saco, muestran la mejor sesión, el total y un gráfico.

## Explorar Drive desde la app (opcional, lo hace solo el dueño)

Agrega el botón *Explorar mi Drive* en las fuentes. Requiere tener activadas las cuentas de Google.

1. En el **mismo proyecto** de Google Cloud habilita **Google Picker API**.
2. Crea otra *Clave de API*. En *Restricciones de API* deja solo **Google Picker API**. En *Sitios web* agrega `https://nicoaninatd-a11y.github.io/*` y `https://docs.google.com/*`. Sin el segundo, Google dice que la clave no es válida.
3. Cópiala en `pickerKey` de `config.js`. Puede ser pública porque solo sirve desde tu sitio y solo para abrir el selector.

- La app solo puede leer los archivos elegidos. Quitar una fuente nunca borra el archivo original.
- Los Google Docs y las presentaciones se leen como PDF. De las hojas de cálculo se lee solo la primera hoja.
- Se lee siempre la versión actual del archivo, hasta 12 MB.

## Asesoría con IA

Rutinas > Asesoría con IA. No entrena un modelo: le pasa a uno ya entrenado las fuentes y los datos que la persona elige. La app explica los dos modos paso a paso.

- **Copiar y pegar:** gratis, con cualquier chat de IA.
- **Automática:** cada persona usa su propia clave de Gemini, guardada solo en su equipo. Nunca pongas la tuya en `config.js`. Es para mayores de 18 años.
- **Sobre qué trabaja:** rutinas nuevas, una rutina o un plan completo. Solo puede cambiar lo elegido.
- **Tres salidas:** después de la vista previa, la persona modifica su app, guarda en PDF o descarta. Nada cambia antes de eso, y modificar se puede deshacer.
- **Configuraciones guardadas:** recuerdan el pedido, las fuentes y la privacidad.
- **Privacidad:** Protegida (por defecto), Aproximada o Completa. Con clave gratis, la Completa está bloqueada en el modo automático.
- **Fuentes:** la lista queda en la planilla. Los archivos de hasta 5 MB van a *tolift/Fuentes* en el Drive de cada persona.
- El modelo se cambia en `modeloIA` de `config.js`.

## La planilla de cada persona

- Todo lo que la app guarda en el Drive queda en una sola carpeta, **tolift**, que se crea sola al terminar el perfil:
  - la planilla *tolift - Nombre*, con una hoja por función: perfil, registro, planes, rutinas, ejercicios, ejercicios guardados, habilidades, entrenamientos, fuentes y asesorías. Sus nombres empiezan con `APP`;
  - una planilla **por cada plan de entrenamiento**, titulada con el nombre del plan. Adentro hay una tabla por rutina, con su color, los días en que toca y sus ejercicios. Al final van las habilidades que acompañan al plan. Si renombras el plan, se renombra; si lo eliminas, va a la papelera del Drive, donde se puede recuperar por 30 días;
  - la carpeta *Asesorías*, con los PDF, y la carpeta *Fuentes*, con los archivos.
- Las rutinas que no están en ningún plan quedan en la hoja *APP Rutinas* de la planilla principal, junto con todas las demás.
- Si ya tenías una planilla o carpetas "NA Gym" creadas por la app, entran a *tolift* en la próxima sincronización, con sus datos y el nombre nuevo.
- La carpeta *tolift* se puede renombrar o mover. Si sacas la planilla de ella, la app la vuelve a poner adentro.
- La lista completa de qué se guarda y qué permisos hay está en la app, en Ajustes > Privacidad y datos.
- La app solo tiene permiso para los archivos que ella crea y los que la persona elige en el selector. No puede ver el resto del Drive. Por eso tampoco puede usar tu planilla antigua "NA Gym".
- Edita siempre en la app: lo que escribas a mano en esas hojas se reemplaza y no vuelve a la app. En la planilla de un plan puedes agregar hojas tuyas: esas no se tocan.
- La cuenta se vincula una vez. El pase de Google dura cerca de una hora y la app lo renueva con el primer toque, sin volver a pedir permisos. Se puede desactivar en Ajustes.
- Para quitarle el permiso: https://myaccount.google.com/permissions

## Compartir rutinas y planes

En una rutina o un plan, toca *Más opciones > Compartir*. El contenido va dentro del enlace, así que no hay que configurar nada ni pasa por un servidor. Quien lo recibe ve una vista previa y lo agrega. En iPhone el enlace abre Safari y no el ícono: ahí se copia y se pega en *Rutinas > Más opciones > Importar con un enlace*.

## Centros cercanos (Habilidades)

- La ubicación es opcional y no se guarda. También se puede escribir una comuna.
- El mapa y los lugares son de OpenStreetMap, gratis y sin clave. Lo mantienen voluntarios y puede faltar información. Por eso siempre está el botón de Google Maps.
- Los servidores públicos de OpenStreetMap aceptan un uso chico, entre amigos. Si la app crece a muchos usuarios, cambia `lugaresUrl` y `direccionesUrl` en `config.js` por un servicio propio o pagado.

## Idiomas

Español e inglés, en Ajustes o en la pantalla de entrada. Las traducciones están en `i18n.js`. No se traducen los nombres que escribe cada persona ni los de los ejercicios.

## Seguridad

- Que el repositorio sea público permite leer y copiar el código, no cambiarlo. Solo escriben tú y quien agregues como colaborador.
- Activa la verificación en dos pasos en GitHub y en Google. Tu cuenta es la puerta de entrada a la app.
- No aceptes *pull requests* que no entiendas y no agregues colaboradores que no conozcas.
- **Nunca subas** al repositorio: una clave de Gemini, el secreto del cliente de OAuth ni tus archivos de respaldo.
- Los demás sitios que publiques en `nicoaninatd-a11y.github.io` comparten el almacenamiento del navegador con esta app. No publiques ahí código ajeno.

## Datos

- Todo se guarda en tu dispositivo. Con cuenta, también en tu planilla. Sin cuentas activadas, celular y computador no se sincronizan.
- También puedes descargar un respaldo en archivo y cargarlo en otro equipo. Cargar reemplaza lo que haya ahí.
- *Copiar para pegar* deja tus sesiones con las mismas columnas de la hoja REGISTRO.

## Cambiar el código

| Archivo | Qué tiene |
|---|---|
| `app.js` | Toda la lógica y las pantallas |
| `app.css` | Forma de las pantallas, tarjetas y menú |
| `estilo.js` | Diseños, colores y letras que cada persona puede elegir |
| `iconos.js` | El ícono de cada disciplina |
| `img/` | La ilustración de cada diseño |
| `config.js` | Lo que completas tú: cuentas, selector de Drive y modelo de IA |
| `drive.html` y `drive.js` | Selector de Google Drive, aislado del resto |
| `privacidad.html` | Página de privacidad. Completa el correo de contacto |
| `sheets.js` | Cuenta, perfil, planilla y limpieza de datos |
| `coach.js` | Asesoría con IA |
| `share.js` | Compartir e importar |
| `places.js` y `vendor/` | Centros cercanos y mapa |
| `pdf.js` | Crea los PDF |
| `i18n.js` | Español e inglés |
| `data.js` | Datos iniciales, copiados de la planilla |
| `sw.js` | Lo que permite abrirla sin internet |

Sube el archivo cambiado al mismo repositorio. El cambio aparece la segunda vez que abras la app y tus registros se mantienen.
