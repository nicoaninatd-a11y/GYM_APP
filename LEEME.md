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

## Tutoriales de YouTube (cada persona pone su clave)

Tú no configuras nada. Cada persona crea su propia clave gratis de *YouTube Data API v3* y la pega en la app: se la pide el buscador la primera vez, con los pasos, y se cambia o se borra en Ajustes.

- La clave queda solo en el equipo, separada por cuenta. No va al Drive, a los respaldos ni al repositorio. En un equipo nuevo se pega otra vez.
- Cada clave permite 100 búsquedas al día. Repetir una búsqueda de los últimos 30 días y ver videos no gasta.
- Buscar o ver un tutorial no guarda nada. Al tocar *Guardar*, el ejercicio y su tutorial quedan en la app y en la hoja *APP Ejercicios guardados*. Al quitar el video, sale de la hoja.
- `google/busquedas.gs` era la lista compartida anterior y ya no se usa. Si la habías activado, puedes borrar esa implementación y su clave.
- Las reglas de YouTube piden un solo proyecto de Google Cloud por app y no mencionan el caso de que cada usuario traiga su clave. Entre amigos no debería importar; si publicas la app para mucha gente, conviene consultarlo con su formulario de auditoría.

## Explorar Drive desde la app (opcional, lo hace solo el dueño)

Agrega el botón *Explorar mi Drive* en las fuentes. Requiere tener activadas las cuentas de Google.

1. En el **mismo proyecto** de Google Cloud habilita **Google Picker API**.
2. Crea otra *Clave de API*. En *Restricciones de API* deja solo **Google Picker API**. En *Sitios web* agrega `https://nicoaninatd-a11y.github.io/*` y `https://docs.google.com/*`. Sin el segundo, Google dice que la clave no es válida.
3. Cópiala en `pickerKey` de `config.js`. Puede ser pública porque solo sirve desde tu sitio y solo para abrir el selector. No uses aquí la clave de YouTube.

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
  - la planilla *tolift - Nombre*, con una hoja por función: perfil, registro, planes, rutinas, ejercicios, ejercicios guardados, deportes, fuentes y asesorías. Sus nombres empiezan con `APP`;
  - una planilla **por cada plan de entrenamiento**, titulada con el nombre del plan. Adentro hay una tabla por rutina, con su color, los días en que toca y sus ejercicios. Si renombras el plan, se renombra; si lo eliminas, va a la papelera del Drive, donde se puede recuperar por 30 días;
  - la carpeta *Asesorías*, con los PDF, y la carpeta *Fuentes*, con los archivos.
- Las rutinas que no están en ningún plan quedan en la hoja *APP Rutinas* de la planilla principal, junto con todas las demás.
- Si ya tenías una planilla o carpetas "NA Gym" creadas por la app, entran a *tolift* en la próxima sincronización, con sus datos y el nombre nuevo.
- La carpeta *tolift* se puede renombrar o mover. Si sacas la planilla de ella, la app la vuelve a poner adentro.
- La lista completa de qué se guarda y qué permisos hay está en la app, en Ajustes > Tus datos son tuyos.
- La app solo tiene permiso para los archivos que ella crea y los que la persona elige en el selector. No puede ver el resto del Drive. Por eso tampoco puede usar tu planilla antigua "NA Gym".
- Edita siempre en la app: lo que escribas a mano en esas hojas se reemplaza y no vuelve a la app. En la planilla de un plan puedes agregar hojas tuyas: esas no se tocan.
- La cuenta se vincula una vez. El pase de Google dura cerca de una hora y la app lo renueva con el primer toque, sin volver a pedir permisos. Se puede desactivar en Ajustes.
- Para quitarle el permiso: https://myaccount.google.com/permissions

## Compartir rutinas y planes

En una rutina o un plan, toca *Compartir*. El contenido va dentro del enlace, así que no hay que configurar nada ni pasa por un servidor. Quien lo recibe ve una vista previa y lo agrega. En iPhone el enlace abre Safari y no el ícono: ahí se copia y se pega en *Rutinas > Importar con un enlace*.

## Centros cercanos (Deportes)

- La ubicación es opcional y no se guarda. También se puede escribir una comuna.
- El mapa y los lugares son de OpenStreetMap, gratis y sin clave. Lo mantienen voluntarios y puede faltar información. Por eso siempre está el botón de Google Maps.
- Los servidores públicos de OpenStreetMap aceptan un uso chico, entre amigos. Si la app crece a muchos usuarios, cambia `lugaresUrl` y `direccionesUrl` en `config.js` por un servicio propio o pagado.

## Idiomas

Español e inglés, en Ajustes o en la pantalla de entrada. Las traducciones están en `i18n.js`. No se traducen los nombres que escribe cada persona ni los de los ejercicios.

## Seguridad

- Que el repositorio sea público permite leer y copiar el código, no cambiarlo. Solo escriben tú y quien agregues como colaborador.
- Activa la verificación en dos pasos en GitHub y en Google. Tu cuenta es la puerta de entrada a la app.
- No aceptes *pull requests* que no entiendas y no agregues colaboradores que no conozcas.
- **Nunca subas** al repositorio: una clave de Gemini, el secreto del cliente de OAuth ni tus archivos de respaldo. Tampoco una clave de YouTube: YouTube prohíbe ponerla en código abierto.
- Los demás sitios que publiques en `nicoaninatd-a11y.github.io` comparten el almacenamiento del navegador con esta app. No publiques ahí código ajeno.

## Datos

- Todo se guarda en tu dispositivo. Con cuenta, también en tu planilla. Sin cuentas activadas, celular y computador no se sincronizan.
- También puedes descargar un respaldo en archivo y cargarlo en otro equipo. Cargar reemplaza lo que haya ahí.
- *Copiar para pegar* deja tus sesiones con las mismas columnas de la hoja REGISTRO.

## Cambiar el código

| Archivo | Qué tiene |
|---|---|
| `app.js` | Toda la lógica y las pantallas |
| `app.css` | Colores y diseño |
| `config.js` | Lo que completas tú: cuentas, selector de Drive y modelo de IA |
| `google/busquedas.gs` | Ya no se usa. Era la lista compartida de búsquedas |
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
