// Lo único que debes completar tú, el dueño de la app. Pasos en LEEME.md.
// Este archivo es público: aquí NO va la clave de Gemini, cada persona pega la suya en la app. La de pickerKey sí puede ir, si la limitas como dice LEEME.md.
const CONFIG = {
  googleClientId: '183118311136-l2oqo3g4050l6tlahqe3tf85pcsdkqf5.apps.googleusercontent.com',   // termina en .apps.googleusercontent.com. Vacío = la app funciona sin cuentas, solo en el dispositivo
  pickerKey: '',        // para explorar Drive desde la app. Limitada a Google Picker API y a tu sitio. Opcional
  // Servicios gratuitos de OpenStreetMap, para un grupo chico. Si los cambias, cambia también el dominio en index.html
  lugaresUrl: 'https://overpass-api.de/api/interpreter',
  direccionesUrl: 'https://nominatim.openstreetmap.org/search',
  modeloIA: 'gemini-3.8-flash',
};
