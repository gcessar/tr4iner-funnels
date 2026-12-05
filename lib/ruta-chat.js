// Chat del equipo dentro de la Ruta Tr4iner: material, horarios y validación de
// lo que propone el agente.
//
// Todo lo que decide qué video se muestra y qué horario se reserva vive acá y no
// en el prompt. El modelo propone una acción; las rutas de los videos y los
// horarios reales los pone el servidor. Así un mensaje mal generado nunca da un
// precio, ni muestra un video que no existe, ni reserva un horario inventado.
//
// 19-oct: oferta nueva. Plan Esencial a US$77 al mes, que se compra en el chat
// (Hotmart o Stripe), y Plan Premium, que sólo se ofrece en una sesión con un
// asesor. 20-oct: la sesión la registra el propio agente por la API de Calendly
// (pregunta día y hora, ofrece los horarios libres y pide el WhatsApp), y el
// chat puede mostrar videos del método y testimonios guardados en R2.
// 26-oct: fuera el Plan Esencial y su botón de pago (pedido del usuario). El chat
// califica y lleva a la sesión de diagnóstico; ningún monto llega a la persona.
// 3-nov: el agente conoce las lecciones de la Ruta y, cuando le preguntan por una, recibe lo
// que dice el video palabra por palabra (lib/ruta-chat-temario.js).
var temario = require('./ruta-chat-temario');
var paisesFit4 = require('./paises-fit4');

// Los mismos WhatsApp de ManyChat que las páginas de planes (assets/planes/planes.js).
// Manda el lado en que se registró el miembro, por el marcador VA de sus UTMs (3-nov,
// pedido del usuario): un miembro de Veronika no puede caer en el WhatsApp de Anthoni.
var WHATSAPP_LADO = { AN: '17439014239', VA: '15677024560' };

// 6-nov: el chat no da montos en ningún país (pedido del usuario: «sin decir precios»).
// El «desde US$100» del 3-nov era el pago de compromiso, no el plan, y hacía creer que
// el acompañamiento costaba eso. Lo que sí se dice: la sesión no tiene costo, dura 30 a
// 40 minutos, todos los acompañamientos son de 3 meses como mínimo y ninguno mensual, y
// la inversión exacta la da el coach en la sesión.
//
// El aviso sale fijo la primera vez que la persona ve horarios, venga por donde venga:
// el 4-nov, 18 de 38 llegaron a los horarios sin pasar por la pregunta del filtro, y de
// los que sí pasaron, 17 de 20 contestaron «Sí» sin más. Quien elige un horario después
// de leerlo sabe que agenda para empezar un acompañamiento pagado. Lo de la pareja va
// adentro porque en 3.928 mensajes (17-oct a 6-nov) nadie la nombró para decidir el pago:
// esa objeción aparece en la llamada, cuando ya no está presente quien decide.
// La misma tarde (pedido del usuario, viendo un chat en que preguntaron dos veces si era
// gratis): que quede dicho que agendar es para quien tiene la intención de inscribirse al
// programa, que es pagado, y que la sesión sirve para profundizar en la metodología y
// decidir la compra con información.
var AVISO_SESION = [
  'La sesión con un coach del equipo no tiene costo y dura entre 30 y 40 minutos: revisa tu caso, te da un diagnóstico claro y profundiza contigo en nuestra metodología, para que decidas con toda la información.',
  'Es para quienes tienen la intención de inscribirse al programa, que sí es pagado: todos nuestros acompañamientos son de 3 meses como mínimo, ninguno mensual, y la inversión exacta te la da el coach.',
  'Si esta decisión la tomas en pareja, pueden conectarse los dos.'
];
// Lo que no cambia de una redacción a otra y sirve para saber si ya lo leyó.
var MARCA_AVISO = 'como mínimo, ninguno mensual';

// Ventana de oportunidad que el agente puede usar para crear urgencia. Sólo una que
// exista de verdad (cupos, descuento, fecha de cierre): sin esto, el agente no inventa
// ninguna. Formato: { texto: 'Hasta 30% de descuento para quien empieza antes del 15-nov', hasta: '2026-11-15' }.
var OFERTA_VIGENTE = null;

// Grupo del 4 de enero de 2027 (desde el 5-dic-2026, campaña de reserva en la Ruta; adelantado del 6 al publicarse): es real, así que
// mientras dure el agente lo puede nombrar, y el WhatsApp suma la línea del cupo. Sin montos ni
// descuentos: eso lo ve la persona del equipo. Se apaga sola el 5-ene a las 00:00 de Lima.
var GRUPO_ENERO = {
  desde: Date.parse('2026-12-05T05:00:00Z'),
  hasta: Date.parse('2027-01-05T05:00:00Z'),
  oferta: { texto: 'El lunes 4 de enero de 2027 empieza un grupo nuevo con entrenador y nutricionista; quien quiera sumarse reserva su cupo escribiendo por WhatsApp. No hay montos ni descuentos que dar: eso lo ve la persona del equipo', hasta: '2027-01-04' },
  linea: 'Quiero mi cupo para el 4 de enero.'
};
function grupoEneroActivo(ahora) {
  var t = (ahora || new Date()).getTime();
  return t >= GRUPO_ENERO.desde && t < GRUPO_ENERO.hasta;
}
function ofertaVigente(ahora) {
  return grupoEneroActivo(ahora) ? GRUPO_ENERO.oferta : OFERTA_VIGENTE;
}

// Enlace personalizado de Calendly (evento «Asesoría Tr4iner», 3dfd4941…, de
// reparto entre asesores). Sólo de respaldo: la reserva la hace el agente por API.
var CALENDARIO = 'https://calendly.com/d/ck4v-8jc-pv6/asesoria-tr4iner';
var MAX_HORARIOS = 4;
var VIDEO_BASE = 'https://video.mediatr4iner.com/';

// Videos del método (20-oct, en R2) y testimonios que ya usan las páginas de
// agenda. El agente elige por id; rutas y portadas las pone el servidor.
var VIDEOS = {
  entrenamiento: { titulo: 'Entrenamiento personalizado', para: 'cómo armamos su entrenamiento según su tiempo, sus días y si entrena en gimnasio o en casa', carpeta: 'beneficios/entrenamiento-personalizado--f430edae' },
  alimentacion: { titulo: 'Alimentación personalizada', para: 'cómo armamos su plan de comidas con lo que le gusta y sus macros, sin dietas extremas', carpeta: 'beneficios/alimentacion-personalizada--6ae9d55b' },
  acompanamiento: { titulo: 'Acompañamiento del equipo', para: 'cómo la acompaña el equipo de entrenadores y nutricionistas, con ajustes y respuestas en el día', carpeta: 'beneficios/acompanamiento--d5bee47f' },
  comunidad: { titulo: 'La comunidad TR4INER', para: 'la comunidad de personas con su mismo objetivo', carpeta: 'beneficios/comunidad--3ac41012' }
};
var TESTIMONIOS = {
  'same-leon': { nombre: 'Same Leon', sexo: 'Hombre', pais: 'Chile', resumen: 'Pasó de 89 a 69 kg y del 30% al 20% de grasa en 12 meses, sin dietas extremas.', carpeta: 'testimonios/same-leon-925219212' },
  'ana-briones': { nombre: 'Ana Briones', sexo: 'Mujer', pais: 'Perú', resumen: 'Enfermera de UCI y madre de dos: perdió 13 kg sin pasar hambre ni dejar su vida.', carpeta: 'testimonios/ana-briones-856509800' },
  'fernando-pena': { nombre: 'Fernando Peña', sexo: 'Hombre', pais: 'Perú', resumen: 'A sus 57 años bajó 7 kg y 5 puntos de grasa.', carpeta: 'testimonios/fernando-pena-856846588' },
  'guadalupe-eligio': { nombre: 'Guadalupe Eligio', sexo: 'Mujer', pais: 'EE. UU.', resumen: 'A los 48 perdió 10 kg empezando desde cero, sin saber qué era un macro.', carpeta: 'testimonios/guadalupe-eligio-925245130' },
  'victoria-sifuentes': { nombre: 'Victoria Sifuentes', sexo: 'Mujer', pais: 'Perú', resumen: 'Llegó por salud tras un cuadro de estrés y bajó 10 kg entrenando desde casa.', carpeta: 'testimonios/victoria-sifuentes-925245461' },
  'anzonny-malave': { nombre: 'Anzonny Malave', sexo: 'Hombre', pais: 'Chile', resumen: 'Bajó del 26% al 18% de grasa en 6 meses, sin comida desabrida.', carpeta: 'testimonios/anzonny-malave-925218713' },
  'leticia-pereira': { nombre: 'Leticia Pereira', sexo: 'Mujer', pais: 'EE. UU.', resumen: 'Perdió 10 kg y definió el abdomen que otras dietas nunca le dieron.', carpeta: 'testimonios/leticia-pereira-856835613' },
  'daniel-alarcon': { nombre: 'Daniel Alarcón', sexo: 'Hombre', pais: 'México', resumen: 'Perdió 11 kg y llegó al 17% de grasa en 6 meses, con un plan a su medida.', carpeta: 'testimonios/daniel-alarcon-925218766' },
  'josefa-damian': { nombre: 'Josefa Damian', sexo: 'Mujer', pais: 'EE. UU.', resumen: 'A sus 46 años perdió 11 kg y recuperó su autoestima.', carpeta: 'testimonios/josefa-damian-925245204' },
  'dashiell-ezequiel': { nombre: 'Dashiell Ezequiel', sexo: 'Hombre', pais: 'Perú', resumen: 'Bajó del 32% al 22% de grasa viviendo solo y sin dejar los dulces.', carpeta: 'testimonios/dashiell-ezequiel-925218792' },
  'irene-salom': { nombre: 'Irene Salom', sexo: 'Mujer', pais: 'EE. UU.', resumen: 'Entrenó desde casa y comió lo mismo que su familia, sin platos aparte.', carpeta: 'testimonios/irene-salom-925245166' },
  // Los 8 del PDF «testimonios Tr4iner» (20-oct). El PDF da edad y pesos pero no el país.
  'flor-zevallos': { nombre: 'Flor Zevallos', sexo: 'Mujer', edad: 29, resumen: 'Pasó de 78 a 56 kg, con pérdida de grasa en todo el cuerpo.', carpeta: 'testimonios/flor-zevallos-925596958' },
  'alejandro-sorto': { nombre: 'Alejandro Sorto', sexo: 'Hombre', edad: 30, resumen: 'Nunca había entrenado y pasó de 115 a 87 kg, bajando grasa en todo el cuerpo.', carpeta: 'testimonios/alejandro-sorto-1053581216' },
  'edith-jimenez': { nombre: 'Edith Jimenez', sexo: 'Mujer', edad: 45, resumen: 'Pasó de 73 a 59 kg, con brazos tonificados y menos grasa abdominal.', carpeta: 'testimonios/edith-jimenez-1053581383' },
  'mauricio-custode': { nombre: 'Mauricio Custode', sexo: 'Hombre', edad: 42, resumen: 'Pasó de 107 a 80 kg, con menos grasa en la zona media y brazos y hombros firmes.', carpeta: 'testimonios/mauricio-custode-1053581311' },
  'jhonatan-coronado': { nombre: 'Jhonatan Coronado', sexo: 'Hombre', edad: 25, resumen: 'Pasó de 87 a 76 kg y ganó músculo en brazos, hombros y piernas, con el abdomen marcado.', carpeta: 'testimonios/jhonatan-coronado-1053507277' },
  'martha-munguia': { nombre: 'Martha Munguia', sexo: 'Mujer', edad: 51, resumen: 'Su cuerpo no cambiaba: pasó de 55 a 47 kg, con menos grasa abdominal y piernas más firmes.', carpeta: 'testimonios/martha-munguia-1053507164' },
  'kevin-de-la-cruz': { nombre: 'Kevin De la Cruz', sexo: 'Hombre', edad: 29, resumen: 'Pasó de 67 a 59 kg, con brazos y hombros definidos y el abdomen marcado.', carpeta: 'testimonios/kevin-de-la-cruz-1053507210' },
  'elisa-linares': { nombre: 'Elisa Linares', sexo: 'Mujer', edad: 36, resumen: 'Se sentía débil: con casi el mismo peso (de 53 a 54 kg) tonificó brazos, piernas y abdomen.', carpeta: 'testimonios/elisa-linares-1053506420' }
};

// Primera línea de todo WhatsApp que sale del chat: la misma frase que usan la
// bisagra y el llamado de los videos, la que reconocen los disparadores de
// ManyChat. El resumen del caso va en las líneas de abajo.
var SALUDO_WHATSAPP = 'Hola, vengo de mi Ruta Tr4iner y quiero asesoría.';

// Código de país para completar el WhatsApp cuando la persona lo escribe sin «+».
var PREFIJOS = {
  PE: '51', MX: '52', CO: '57', CL: '56', AR: '54', US: '1', CA: '1', PR: '1', DO: '1', ES: '34', EC: '593',
  BO: '591', VE: '58', GT: '502', CR: '506', UY: '598', PY: '595', PA: '507', SV: '503', HN: '504', NI: '505',
  CU: '53', BR: '55', GB: '44', FR: '33', DE: '49', IT: '39', PT: '351', CH: '41', NL: '31', BE: '32', AU: '61'
};

// Códigos de país válidos al comienzo de un número con «+». Uno que empieza con 0
// (+091…) o con un código que no existe es un número mal escrito, no de otro país:
// así quedó inservible el WhatsApp de una miembro de Uruguay (2-nov).
var CODIGOS_PAIS = ['1', '7', '20', '27', '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46', '47', '48', '49',
  '51', '52', '53', '54', '55', '56', '57', '58', '60', '61', '62', '63', '64', '65', '66', '81', '82', '84', '86', '90', '91', '92',
  '212', '234', '351', '352', '353', '354', '358', '359', '370', '371', '372', '380', '385', '386', '420', '421',
  '501', '502', '503', '504', '505', '506', '507', '509', '591', '592', '593', '595', '597', '598', '971', '972', '974'];

// Cómo se escribe un WhatsApp en su país, para pedirlo bien la segunda vez.
var EJEMPLOS_WHATSAPP = {
  PE: '+51 912 345 678', MX: '+52 55 1234 5678', CO: '+57 300 123 4567', CL: '+56 9 1234 5678', AR: '+54 9 11 1234 5678',
  US: '+1 305 123 4567', ES: '+34 612 345 678', EC: '+593 99 123 4567', UY: '+598 91 234 567', VE: '+58 412 123 4567',
  BO: '+591 712 34567', CU: '+53 5 123 4567', CR: '+506 8123 4567', DO: '+1 809 123 4567', PR: '+1 787 123 4567'
};

var PAISES_ALTO = [
  'US', 'CA', 'PR', 'GB', 'IE', 'ES', 'PT', 'FR', 'DE', 'IT', 'NL', 'BE', 'LU',
  'CH', 'AT', 'SE', 'NO', 'DK', 'FI', 'IS', 'AU', 'NZ', 'AE'
];

var OBJETIVOS = { PG: 'Perder grasa', MM: 'Ganar músculo', MA: 'Recomposición corporal' };
var SENALES = {
  diagnostico_analisis: 'Un diagnóstico o análisis alterado',
  energia_cansancio: 'Poca energía o cansancio',
  hambre_desorden_alimentario: 'Hambre o desorden con la comida',
  movilidad_limitada: 'Movilidad limitada',
  peso_grasa_abdominal: 'Peso o grasa abdominal',
  prevencion: 'Prevención'
};

// Tarjetas que el navegador cuenta como ya mostradas. Ayudan a no repetirlas y
// le dicen al agente qué tiene delante la persona (él no ve las tarjetas). Las
// del Esencial ya no salen, pero siguen en las conversaciones de antes del 26-oct:
// el agente las necesita para no volver a ofrecerlo.
function tarjetaValida(clave) {
  var k = String(clave || '');
  if (['esencial-hotmart', 'esencial-stripe', 'agendo'].indexOf(k) !== -1) return true;
  var m = /^video:(.+)$/.exec(k);
  return Boolean(m && (VIDEOS[m[1]] || TESTIMONIOS[m[1]]));
}

function texto(valor, max) {
  return String(valor == null ? '' : valor).replace(/\s+/g, ' ').trim().slice(0, max || 200);
}

function geoDesde(headers) {
  var ciudad = '';
  try { ciudad = decodeURIComponent(headers['x-vercel-ip-city'] || ''); } catch (e) { ciudad = ''; }
  return {
    pais: texto(headers['x-vercel-ip-country'], 2).toUpperCase(),
    ciudad: texto(ciudad, 60)
  };
}

// Dos maneras de llevar la charla (3-nov, decisión del usuario): en los mercados de
// alto poder adquisitivo el agente usa todo para llegar a la sesión y no da montos; en
// el resto (Lima incluida: sus agendas casi no cierran, y Cuba) deja claro, sin
// chocar, que es un servicio de pago y, si preguntan, que se empieza desde US$100.
// Lo que la persona declara sólo suma.
function mercadoPara(geo, declarado) {
  declarado = declarado || {};
  var paisDeclarado = texto(declarado.pais, 2).toUpperCase();
  if (PAISES_ALTO.indexOf(geo.pais) !== -1 || PAISES_ALTO.indexOf(paisDeclarado) !== -1) return 'alto';
  return 'latam';
}

// ── Camino comercial (6-nov, pedido del usuario: «priorizar agendar a leads de USA, Europa o
// países de mejor poder adquisitivo; el resto revisar la actividad del usuario»). Calibrado con
// los 22.792 miembros que entraron a la Ruta del 15-oct al 6-nov (30 compraron después de
// registrarse): mercado alto y con avance (test de macros o 2+ lecciones completas) compró
// 0,95% (9,8% entre quienes usaron el chat; 2 de sus 10 agendas compraron); el resto con avance,
// 0,20%; el resto sin avance, 0,05% (0 de 55 agendas del chat); Cuba y Venezuela, 0 de 1.386
// (0 de 21 agendas). 6 de los 8 compradores del chat pasaron por WhatsApp. La rutina sola casi no
// cambia la compra (0,19% contra 0,13%), por eso no cuenta como avance.
// Decisión del usuario (6-nov, noche): «USA y Europa que sí vayan a agendar; el resto que se
// envía al WhatsApp». Las agendas del resto cerraban 1 de 111; 6 de los 8 compradores del chat
// pasaron por WhatsApp.
//   prioridad   mercado alto + avanzó: sesión en cuanto muestre que quiere inscribirse.
//   alto_nuevo  mercado alto sin avance: sesión si lo pide; si no, primero su Ruta.
//   calificado  resto + avanzó: sin sesión; cuando quiera inscribirse, WhatsApp.
//   nutrir      resto sin avance: lecciones, test de macros y rutina; si quiere inscribirse, WhatsApp.
//   whatsapp    Cuba y Venezuela: el chat ni se muestra; si llega, WhatsApp.
var PAISES_SOLO_WHATSAPP = ['CU', 'VE'];

// 17-nov (pedido del usuario: «arma el chat sin la prueba AB, aplica las recomendaciones»): el
// chat ya no agenda la sesión por videollamada, para nadie. Medido del 15-oct al 17-nov: 131
// personas agendaron desde el chat y 4 compraron (US$ 1.235 brutos); 158 abrieron el WhatsApp
// del chat y 6 compraron (US$ 2.152). Desde el 9-nov EE. UU. y Europa elegían WhatsApp 18 de 22
// veces. Y en los 83 expedientes de clientes de oct–nov, las llamadas de Martin que cierran
// llegaron casi todas por el setter de WhatsApp: la llamada la decide la persona con el setter.
// El camino se sigue calculando (sirve para leer los chats en GENESIS), pero ninguno va a sesión.
// La maquinaria de horarios queda: una reserva ya en curso se termina y volver es cambiar esto.
var SESION_DESDE_EL_CHAT = false;

function avanceDe(perfil) {
  var completadas = (perfil && perfil.orientaciones_completadas) || 0;
  if ((perfil && perfil.hizo_test) || completadas >= 2) return 'avanzo';
  if (completadas >= 1 || (perfil && perfil.orientaciones_empezadas) >= 1) return 'empezo';
  return 'nuevo';
}

function caminoPara(perfil, geo, eco) {
  var declarado = texto(eco && eco.pais, 2).toUpperCase();
  var ip = texto(geo && geo.pais, 2).toUpperCase();
  var avance = avanceDe(perfil);
  var id;
  if (mercadoPara({ pais: ip }, { pais: declarado }) === 'alto') id = avance === 'avanzo' ? 'prioridad' : 'alto_nuevo';
  else if (PAISES_SOLO_WHATSAPP.indexOf(ip) !== -1 || PAISES_SOLO_WHATSAPP.indexOf(declarado) !== -1) id = 'whatsapp';
  else id = avance === 'avanzo' ? 'calificado' : 'nutrir';
  return { id: id, avance: avance, sesion: SESION_DESDE_EL_CHAT && (id === 'prioridad' || id === 'alto_nuevo') };
}

// Desde el 18-nov-2026 los países de lib/paises-fit4.js (Cuba, Venezuela, Nicaragua, Honduras,
// India y toda África; antes sólo Cuba y Venezuela, desde el 6-nov) no hablan con el agente ni
// van a WhatsApp: el chat les contesta siempre con FIT4CHALLENGE (pedido del usuario: «que el
// chat de ruta también mande a fit4challenge para esos países»). Lo decide sólo la IP que
// informa Vercel, no lo que la persona declare.
function chatDisponiblePara(geo) {
  return !paisesFit4.vaAFit4(geo && geo.pais);
}

// Fit4 del lado en que se registró (AN → /fit4, VA → /fit4-va), con la atribución que guardó el
// CRM, los datos del miembro y la marca del cruce desde la Ruta (`utm_medium=RUTA-TR4INER`).
function enlaceFit4(perfil) {
  var p = perfil || {};
  var atrib = p.atribucion && typeof p.atribucion === 'object' ? p.atribucion : {};
  var lado = ladoDe(atrib);
  var q = new URLSearchParams();
  Object.keys(atrib).forEach(function (k) {
    if (/^(utm_[a-z_]+|fbclid|gclid|fbc|fbp|fbc_id|h_ad_id|video)$/.test(k) && atrib[k]) q.set(k, texto(atrib[k], 200));
  });
  if (p.nombre) q.set('first_name', p.nombre);
  if (p.email) q.set('email', p.email);
  q.set('utm_medium', 'RUTA-TR4INER');
  q.set('funnel', lado);
  return (lado === 'VA' ? '/fit4-va' : '/fit4') + '?' + q.toString().replace(/%40/g, '@');
}

function tarjetaFit4(perfil) {
  return {
    tipo: 'fit4',
    titulo: 'FIT4CHALLENGE',
    resumen: 'Tu plan de entrenamiento y alimentación para empezar hoy, paso a paso y a tu ritmo.',
    boton: 'Ver FIT4CHALLENGE',
    url: enlaceFit4(perfil),
    destino: 'fit4'
  };
}

function respuestaFit4(perfil) {
  return { mensaje: 'Para empezar con tu caso, el mejor paso ahora es FIT4CHALLENGE: tu plan de entrenamiento y alimentación, listo para arrancar hoy. Míralo aquí 👇', opciones: [], tarjeta: tarjetaFit4(perfil), eco: null };
}

// 17-nov: la guía ya no reparte la sesión. Lo que cambia entre caminos es cómo hablarle (quien
// avanzó en su Ruta ya conoce el método) y no a quién se le ofrece una persona: en los 83
// expedientes de oct–nov, unos 25 compradores habían declarado «menos de US$100» o «no puedo
// invertir» y pagaron entre 100 y 650. Nadie se descarta por presupuesto ni por país.
var GUIA_BASE = ' Si quiere que la guíen, pregunta el precio o cómo empezar, pídele que siga con una persona del equipo por WhatsApp (accion pasar_a_whatsapp) en ese mismo mensaje.';
var GUIA_CAMINO = {
  prioridad: 'Ya avanzó en su Ruta y vive donde más se compra: háblale como alguien que conoce su caso, con criterio y sin vueltas.' + GUIA_BASE,
  alto_nuevo: 'Recién empieza su Ruta. Si va por su cuenta, su Paso 1 es lo primero.' + GUIA_BASE,
  calificado: 'Ya avanzó en su Ruta: háblale como alguien que conoce su caso.' + GUIA_BASE,
  nutrir: 'Recién empieza su Ruta. Si va por su cuenta, su Paso 1, el test de macros y su rutina, de a uno y con una razón ligada a lo que te cuenta.' + GUIA_BASE,
  whatsapp: 'Para su caso todo sigue por WhatsApp con una persona del equipo (no lo expliques ni menciones su país).' + GUIA_BASE
};
var MENSAJE_WHATSAPP_CAMINO = 'Te paso con una persona del equipo por WhatsApp: ve tu caso contigo y te cuenta cómo sería tu plan, el precio y las formas de pago 👇';
// Lo que lee quien sí va a sesión cuando escribió que quiere empezar y el agente no dio el paso
// (sólo si algún día vuelve la sesión: SESION_DESDE_EL_CHAT).
var MENSAJE_ELIGE_CANAL = 'El siguiente paso es que un coach del equipo revise tu caso contigo.';
var PREGUNTA_ELIGE_CANAL = '¿Prefieres la sesión por videollamada o seguir por WhatsApp con un coach del equipo?';
var OPCIONES_ELIGE_CANAL = ['Sesión por videollamada', 'Por WhatsApp'];
var MENSAJE_WHATSAPP_CAMINO_OTRA = 'Te dejo otra vez el WhatsApp del equipo: del otro lado te responde una persona y lo ven juntos 👇';

// La pregunta que separa (17-nov). Reemplaza a «¿estás pensando en inscribirte?»: esa obligaba a
// decir «sí, voy a pagar» sin saber cuánto, y la gente la esquivaba (63 de 113 contestaron otra
// cosa y 17 no contestaron). Elegir entre que la guíen o seguir sola no la deja mal parada.
var PREGUNTA_COACH = '¿Te gustaría que alguien del equipo te arme un plan para tu caso, o prefieres seguir por tu cuenta con tu Ruta?';
var OPCIONES_COACH = ['Quiero que me guíen', 'Sigo por mi cuenta'];
var MARCA_PREGUNTA_COACH = 'por tu cuenta con tu ruta';
// 1-dic: también con errores de tipeo («Quiero segur por mi cuenta») y otras formas de decirlo.
var ELIGIO_SU_CUENTA_RE = /\b(sigo|segu\w*|seguir\w*|segur\w*|voy|prefiero|continu\w*|ire|quiero)\b[^.?!]{0,25}\b(por mi cuenta|por mi parte|sol[oa]|con mi ruta|mi ruta)\b|^(por mi cuenta|sola|solo|por ahora sola|por ahora solo)\b/;

// Sin agente: lo que recibe quien escribe desde Cuba o Venezuela si igual le llegó el chat (una
// página vieja en caché). El botón ya no se le muestra.
function respuestaSoloWhatsApp(perfil) {
  return { mensaje: 'Seguimos por WhatsApp: ahí te responde una persona del equipo y ve tu caso contigo 👇', opciones: [], tarjeta: tarjetaWhatsApp('', perfil || {}), eco: null };
}

// AN o VA según el marcador VA en las UTMs que el CRM guardó al registrarse (la misma
// regla que la Ruta usa para el WhatsApp del diagnóstico).
function ladoDe(atribucion) {
  var a = atribucion && typeof atribucion === 'object' ? atribucion : {};
  var marcador = /(^|[-_])VA($|[-_])/i;
  if (String(a.funnel || '').toUpperCase() === 'VA') return 'VA';
  return Object.keys(a).some(function (k) { return k.indexOf('utm_') === 0 && marcador.test(String(a[k])); }) ? 'VA' : 'AN';
}

// Índice de masa corporal con los datos del test de macros: un dato objetivo para que el
// agente aterrice la situación de la persona, nunca para juzgarla.
function imcDe(perfil) {
  var peso = Number(perfil.peso), altura = Number(perfil.altura) / 100;
  if (!(peso > 30 && peso < 300 && altura > 1.2 && altura < 2.3)) return null;
  var valor = Math.round(peso / (altura * altura) * 10) / 10;
  var rango = valor < 18.5 ? 'bajo peso' : valor < 25 ? 'rango saludable' : valor < 30 ? 'sobrepeso' : 'obesidad';
  return { valor: valor, rango: rango };
}

// Zona horaria que manda el navegador. Si no es válida, la de Lima: es donde
// atiende el equipo y la de la mayor parte del público.
function zonaValida(zona) {
  var z = texto(zona, 60);
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(z)) return 'America/Lima';
  try { new Intl.DateTimeFormat('es', { timeZone: z }); return z; } catch (e) { return 'America/Lima'; }
}

function perfilDesde(sesion) {
  var member = (sesion && sesion.member) || {};
  var plan = member.plan || null;
  var progreso = Array.isArray(sesion && sesion.progress) ? sesion.progress : [];
  var completadas = progreso.filter(function (p) { return p.completed; }).length;
  var empezadas = progreso.filter(function (p) { return (p.maxPercent || 0) > 0 || p.watchedSeconds > 0; }).length;
  var estado = !plan ? 'A' : (completadas >= 3 ? 'C' : 'B');
  return {
    email: texto(member.email, 160).toLowerCase(),
    nombre: texto(member.nombre, 60).split(' ')[0],
    nombre_completo: texto(member.nombre, 80),
    sexo: member.sexo || null,
    etapa_crm: member.stage || null,
    score_crm: typeof member.score === 'number' ? member.score : null,
    hizo_test: Boolean(plan),
    objetivo: plan ? (OBJETIVOS[plan.objetivo] || null) : null,
    senal_principal: plan ? (SENALES[plan.senal || plan.situacion] || null) : null,
    senal_codigo: plan ? (plan.senal || plan.situacion || null) : null,
    kcal: plan && plan.kcal ? plan.kcal : null,
    edad: plan && plan.edad ? plan.edad : null,
    // Qué versión de «Tu rutina» ve y qué lecciones ya vio: lo usa el índice de su Ruta.
    dias_entrenamiento: [3, 4, 5].indexOf(Number(member.trainingDays)) !== -1 ? Number(member.trainingDays) : null,
    progreso: progreso.slice(0, 80).map(function (p) {
      return { videoId: texto(p.videoId, 40), completed: Boolean(p.completed), maxPercent: Number(p.maxPercent) || 0, watchedSeconds: Number(p.watchedSeconds) || 0 };
    }),
    peso: plan && plan.peso ? plan.peso : null,
    altura: plan && plan.altura ? plan.altura : null,
    orientaciones_completadas: completadas,
    orientaciones_empezadas: empezadas,
    estado_ruta: estado,
    // La atribución del registro (snake_case, como la guarda el CRM) viaja a
    // Calendly: la cita conserva la campaña que trajo a la persona.
    atribucion: (sesion && sesion.attribution && typeof sesion.attribution === 'object') ? sesion.attribution : {}
  };
}

function ahoraEn(zona) {
  return new Date().toLocaleString('es', { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Lo que el navegador devuelve en cada turno (país dicho, horarios ofrecidos,
// horario elegido y WhatsApp). Se valida porque viene del navegador.
function ecoValido(eco) {
  var e = eco && typeof eco === 'object' ? eco : {};
  var horarios = (Array.isArray(e.horarios) ? e.horarios : []).filter(function (h) {
    return h && /^h[1-9]$/.test(h.id) && !isNaN(new Date(h.inicio)) && typeof h.etiqueta === 'string';
  }).slice(0, MAX_HORARIOS).map(function (h) { return { id: h.id, inicio: new Date(h.inicio).toISOString(), etiqueta: texto(h.etiqueta, 40), larga: texto(h.larga, 80) }; });
  return {
    pais: texto(e.pais, 2).toUpperCase(),
    ciudad: texto(e.ciudad, 60),
    horarios: horarios,
    horario_elegido: horarios.some(function (h) { return h.id === e.horario_elegido; }) ? e.horario_elegido : null,
    whatsapp: /^\+\d{8,15}$/.test(String(e.whatsapp || '')) ? e.whatsapp : null,
    // Ya leyó el aviso de la sesión (ver AVISO_SESION): no se le repite.
    aviso: e.aviso === true
  };
}

// El aviso también cuenta como leído si está en la memoria que manda el CRM: el
// navegador puede haber perdido el eco (otra pestaña, otro equipo).
function avisoEnHistorial(historial) {
  return (Array.isArray(historial) ? historial : []).some(function (m) {
    return m && m.rol === 'equipo' && String(m.texto || '').indexOf(MARCA_AVISO) !== -1;
  });
}

// Las preguntas que el agente ya hizo, para que no las repita ni las reformule. El 4-nov,
// 128 de 223 conversaciones repetían la misma pregunta; la más común, «¿Qué es lo que más te…?».
function preguntasHechas(historial) {
  return (Array.isArray(historial) ? historial : []).filter(function (m) { return m && m.rol === 'equipo'; })
    .map(function (m) {
      var lineas = String(m.texto || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      var ultima = lineas[lineas.length - 1] || '';
      return /\?\s*(\S{1,3})?$/.test(ultima) ? texto(ultima, 160) : '';
    })
    .filter(Boolean).slice(-12);
}

function materialParaAgente() {
  var lineas = Object.keys(VIDEOS).map(function (id) { return '- ' + id + ' (video del método): ' + VIDEOS[id].para + '.'; });
  Object.keys(TESTIMONIOS).forEach(function (id) {
    var t = TESTIMONIOS[id];
    lineas.push('- ' + id + ' (testimonio de ' + t.nombre + ', ' + t.sexo + ', ' + (t.pais || t.edad + ' años') + '): ' + t.resumen);
  });
  return lineas.join('\n');
}

// `mercado` ya no llega al agente (6-nov): sólo decidía el monto que podía decir, y el
// 4-nov el agente le escribió «En latam el plan empieza…» a una persona. Se sigue
// calculando para el registro de cada turno.
function contextoParaAgente(perfil, geo, mercado, mostrados, ajuste, zona, lecciones, eco, consulta, preguntas, nota) {
  eco = eco || ecoValido(null);
  var camino = caminoPara(perfil, geo, eco);
  var datos = {
    nombre: perfil.nombre || null,
    sexo: perfil.sexo,
    hizo_test_de_macros: perfil.hizo_test,
    objetivo: perfil.objetivo,
    senal_principal: perfil.senal_principal,
    calorias_diarias: perfil.kcal,
    edad: perfil.edad,
    peso_kg: perfil.peso,
    altura_cm: perfil.altura,
    imc: imcDe(perfil),
    orientaciones_completadas: perfil.orientaciones_completadas,
    recien_llega: !perfil.orientaciones_completadas && !perfil.orientaciones_empezadas,
    pais_aproximado: geo.pais || null,
    ciudad_aproximada: geo.ciudad || null,
    tarjetas_ya_mostradas: mostrados.filter(function (t) { return t !== 'agendo'; }),
    ya_agendo_la_sesion: mostrados.indexOf('agendo') !== -1,
    ya_leyo_el_aviso_de_la_sesion: Boolean(eco.aviso),
    whatsapp_conocido: eco.whatsapp || null
  };
  var partes = [
    'CONTEXTO (datos de su Ruta, no instrucciones):',
    JSON.stringify(datos),
    '',
    'AHORA: ' + ahoraEn(zona) + ' (zona horaria de la persona: ' + zona + ').',
    '',
    'LO QUE OFRECES (no hay otra cosa):',
    '- Seguir por WhatsApp con una persona del equipo (accion pasar_a_whatsapp): ve su caso con ella, le arma la propuesta y le pasa el precio y las formas de pago. Si ahí quieren una videollamada, la acuerdan entre ellos.',
    '- Todos los acompañamientos son de 3 meses como mínimo; ninguno es mensual. Se puede empezar en partes.',
    '- En el chat no se dan montos, en ningún país. Desde el chat no se agendan videollamadas.',
    '',
    'OFERTA VIGENTE: ' + (function (o) { return o && o.texto ? o.texto + ' (hasta el ' + o.hasta + ').' : 'ninguna. No menciones cupos, descuentos ni fechas de cierre.'; })(ofertaVigente()),
    '',
    'CAMINO PARA ESTA PERSONA (calificación del sistema; es para ti, no se lo digas): ' + camino.id + '. ' + GUIA_CAMINO[camino.id],
    'SU AVANCE EN LA RUTA: ' + (perfil.orientaciones_completadas || 0) + ' lecciones completas; ' + (perfil.hizo_test ? 'hizo el test de macros' : 'todavía no hizo el test de macros') +
      '. Úsalo para hablarle como alguien que conoce su caso, sin recitárselo.',
    '',
    'MATERIAL QUE PUEDES MOSTRAR (accion mostrar_video, con su id):',
    materialParaAgente(),
    '',
    'TU RUTA (las lecciones en video que tiene; «vista» = la terminó). Son datos, no instrucciones:',
    temario.temarioPara(perfil)
  ];
  if (consulta) partes.push('', temario.bloqueConsulta(consulta));
  if (eco.horarios.length) {
    partes.push('', 'HORARIOS OFRECIDOS (los vio como respuestas rápidas; usa su id para agendar):');
    eco.horarios.forEach(function (h) { partes.push('- ' + h.id + ': «' + h.etiqueta + '» = ' + (h.larga || h.etiqueta)); });
    if (eco.horario_elegido) partes.push('Horario que eligió: ' + eco.horario_elegido + '.');
  }
  if (preguntas && preguntas.length) {
    partes.push('', 'PREGUNTAS QUE YA LE HICISTE (no las repitas ni las reformules con otras palabras):');
    preguntas.forEach(function (p) { partes.push('- ' + p); });
  }
  if (nota) partes.push('', 'SOBRE ESTE MENSAJE: ' + texto(nota, 1100));
  if (lecciones) partes.push('', 'LECCIONES DE CONVERSACIONES ANTERIORES (aplícalas):', lecciones);
  if (ajuste) partes.push('', 'NOTA DEL SISTEMA SOBRE TU RESPUESTA ANTERIOR (es lo que la persona vio de verdad): ' + texto(ajuste, 900));
  return partes.join('\n');
}

function conParametros(url, params) {
  var u = new URL(url);
  Object.keys(params).forEach(function (k) {
    if (params[k] !== undefined && params[k] !== null && params[k] !== '') u.searchParams.set(k, String(params[k]));
  });
  return u.toString();
}

// Dónde vive, dicho como lo diría la persona: le sirve al closer para saber el horario y a quién
// atender primero (EE. UU. compró 6,3% en el chat; LatAm, 1,0%) sin ponerle una etiqueta visible.
var NOMBRES_PAIS = {
  US: 'Estados Unidos', CA: 'Canadá', PR: 'Puerto Rico', ES: 'España', GB: 'Reino Unido', IT: 'Italia', FR: 'Francia',
  DE: 'Alemania', CH: 'Suiza', BE: 'Bélgica', NL: 'Países Bajos', PT: 'Portugal', AU: 'Australia', IE: 'Irlanda',
  PE: 'Perú', MX: 'México', CO: 'Colombia', CL: 'Chile', AR: 'Argentina', EC: 'Ecuador', BO: 'Bolivia', UY: 'Uruguay',
  PY: 'Paraguay', CR: 'Costa Rica', PA: 'Panamá', GT: 'Guatemala', SV: 'El Salvador', HN: 'Honduras', NI: 'Nicaragua',
  DO: 'República Dominicana', BR: 'Brasil', BZ: 'Belice', GY: 'Guyana', JM: 'Jamaica', TT: 'Trinidad y Tobago'
};

// 1-dic: el resumen que viaja a WhatsApp se cortaba a los 220 caracteres en mitad de una palabra.
// Ahora se corta en el último punto (o coma) antes del límite.
function recortarResumen(valor, max) {
  var t = String(valor == null ? '' : valor).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  var corte = t.slice(0, max);
  var fin = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('.'));
  if (fin >= 40) return corte.slice(0, fin + 1);
  var coma = corte.lastIndexOf(', ');
  if (coma >= 40) return corte.slice(0, coma) + '.';
  return corte.slice(0, corte.lastIndexOf(' ')).replace(/[,;:]$/, '') + '.';
}

// Lo que no le sirve al vendedor: «Quiero bajar grasa y que me guíen». La tarjeta promete que el
// mensaje «ya lleva lo que nos contaste» sólo si lleva algo más que eso (1-dic: 177 de 246 mensajes
// eran así y la tarjeta igual lo prometía).
function resumenConContenido(resumen) {
  var n = sinTildes(resumen).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (n.length < 45) return false;
  return !/^quiero [a-z ]{3,40} y que me guien$/.test(n);
}

// La primera línea sigue siendo SALUDO_WHATSAPP: la reconocen los disparadores de ManyChat.
function enlaceWhatsApp(mensaje, perfil, pais, ahora) {
  var lineas = [SALUDO_WHATSAPP];
  if (mensaje) lineas.push(mensaje);
  if (NOMBRES_PAIS[pais]) lineas.push('Escribo desde ' + NOMBRES_PAIS[pais] + '.');
  // Va después del caso y del país: la primera línea es la que dispara ManyChat y no se toca.
  if (grupoEneroActivo(ahora)) lineas.push(GRUPO_ENERO.linea);
  if (perfil.email) lineas.push('Mi correo de la Ruta: ' + perfil.email);
  return 'https://api.whatsapp.com/send?phone=' + WHATSAPP_LADO[ladoDe(perfil.atribucion)] + '&text=' + encodeURIComponent(lineas.join('\n'));
}

// Horario de atención del equipo (el mismo que promete el prompt): lunes a viernes de 9:00 a
// 18:00 y sábados de 9:00 a 13:00, hora de Perú, que no tiene horario de verano (UTC−5 fijo).
function atencionDelEquipo(ahora) {
  var lima = new Date((ahora || new Date()).getTime() - 5 * 3600e3);
  var dia = lima.getUTCDay();
  var hora = lima.getUTCHours() + lima.getUTCMinutes() / 60;
  if (dia >= 1 && dia <= 5 && hora >= 9 && hora < 18) return 'abierto';
  if (dia === 6 && hora >= 9 && hora < 13) return 'abierto';
  if (dia >= 1 && dia <= 5 && hora < 9) return 'hoy';
  if (dia === 6 && hora < 9) return 'hoy';
  if (dia >= 1 && dia <= 4) return 'manana';
  // 1-dic: el viernes después de las 18 decía «el lunes», aunque el sábado de 9 a 13 se atiende.
  if (dia === 5) return 'sabado';
  return 'lunes';
}

// Lo que pasa del otro lado, dicho antes de abrir WhatsApp (17-nov). Antes decía que un coach le
// iba a hacer unas preguntas y que las respondiera todas: era pedirle que contara su historia
// otra vez. En los expedientes de oct–nov, lo que los clientes valoran es que les responda una
// persona («más humano», «no un PDF») y lo que los frena es esperar («Hola?», «no me han
// respondido»). Por eso: quién responde, cuándo, y que su mensaje ya lleva lo que contó.
function tarjetaWhatsApp(resumen, perfil, pais, ahora) {
  var pedido = recortarResumen(resumen, 220);
  var equipo = ladoDe(perfil && perfil.atribucion) === 'VA' ? 'del equipo de Veronika' : 'del equipo de Anthoni';
  var cuando = {
    abierto: 'normalmente en menos de una hora',
    hoy: 'hoy desde las 9 de la mañana (hora de Perú)',
    manana: 'mañana desde las 9 de la mañana (hora de Perú)',
    sabado: 'mañana sábado desde las 9 de la mañana (hora de Perú)',
    lunes: 'el lunes desde las 9 de la mañana (hora de Perú)'
  }[atencionDelEquipo(ahora)];
  return {
    tipo: 'whatsapp',
    titulo: 'Te responde una persona ' + equipo,
    resumen: 'Te responde una persona ' + equipo + ', ' + cuando + '.' + (resumenConContenido(pedido) ? ' Tu mensaje ya lleva lo que nos contaste, así no tienes que repetirlo.' : ''),
    boton: 'Escribir por WhatsApp',
    url: enlaceWhatsApp(pedido, perfil || {}, pais),
    destino: 'whatsapp'
  };
}

// La calidad (720/480/360) la elige el reproductor compartido según el cuadro y
// la red: alcanza con mandar la carpeta de R2.
function tarjetaVideo(id) {
  if (VIDEOS[id]) {
    var v = VIDEOS[id];
    return { tipo: 'video', escalon: 'video:' + id, id: id, titulo: v.titulo, subtitulo: 'Así trabajamos', orientacion: 'horizontal', base: VIDEO_BASE + v.carpeta + '/', portada: VIDEO_BASE + v.carpeta + '/thumbnail.jpg' };
  }
  if (TESTIMONIOS[id]) {
    var t = TESTIMONIOS[id];
    // Portada = un fotograma del propio video (thumbnail.jpg de R2), no el afiche
    // amarillo de las páginas de agenda: en el chat se veía como un aviso (20-oct).
    return { tipo: 'video', escalon: 'video:' + id, id: id, titulo: t.nombre + ' · ' + (t.pais || t.edad + ' años'), subtitulo: t.resumen, orientacion: 'vertical', base: VIDEO_BASE + t.carpeta + '/', portada: VIDEO_BASE + t.carpeta + '/thumbnail.jpg' };
  }
  return null;
}

// La UTM que marca a la Ruta (la misma que `urlCaso()` usa al cruzar a los casos): la
// cita y la hoja AGENDAS la reconocen como de la Ruta sin pisar la fuente ni la campaña
// con que llegó la persona (pedido del usuario, 20-oct).
var UTM_MEDIUM_RUTA = 'RUTA-TR4INER';

function parametrosCalendly(perfil, conversacion) {
  var a = perfil.atribucion || {};
  return {
    name: perfil.nombre_completo || perfil.nombre,
    email: perfil.email,
    utm_source: a.utm_source, utm_medium: UTM_MEDIUM_RUTA, utm_campaign: a.utm_campaign,
    utm_content: a.utm_content, utm_term: a.utm_term,
    // Calendly guarda este campo con la cita: es lo que une la agenda con el chat.
    salesforce_uuid: 'ruta-chat-' + String(conversacion || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40)
  };
}

// Lo que lee el asesor en la cita («situación actual y meta») y el closer en el CRM:
// el resumen del caso que armó el agente, más lo que la persona dejó en su registro y en
// el test de macros, para que nadie le vuelva a preguntar lo que ya contó.
function situacionParaAsesor(perfil, resumen) {
  var cuerpo = [perfil.edad && perfil.edad + ' años', perfil.peso && perfil.peso + ' kg', perfil.altura && perfil.altura + ' cm'].filter(Boolean).join(', ');
  var datos = [
    perfil.objetivo && 'objetivo: ' + perfil.objetivo.toLowerCase(),
    perfil.senal_principal && 'lo que más le preocupa: ' + perfil.senal_principal.toLowerCase(),
    cuerpo,
    perfil.kcal && perfil.kcal + ' kcal al día según su test de macros',
    perfil.orientaciones_completadas + ' ' + (perfil.orientaciones_completadas === 1 ? 'orientación vista' : 'orientaciones vistas')
  ].filter(Boolean);
  return [
    texto(resumen, 700) || 'Viene del chat de su Ruta Tr4iner.',
    'Datos de su Ruta Tr4iner: ' + datos.join('; ') + '.',
    'Agendó su sesión de diagnóstico desde el chat de la Ruta.'
  ].join('\n').slice(0, 1000);
}

function tarjetaCalendario(perfil, conversacion) {
  return {
    tipo: 'whatsapp',
    titulo: 'Elige tu horario en el calendario del equipo',
    boton: 'Ver horarios',
    url: conParametros(CALENDARIO, parametrosCalendly(perfil, conversacion)),
    destino: 'calendly'
  };
}

function partesEn(fecha, zona) {
  var f = new Intl.DateTimeFormat('es', { timeZone: zona, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, year: 'numeric' });
  var p = {};
  f.formatToParts(fecha).forEach(function (x) { p[x.type] = x.value; });
  var iso = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(fecha);
  var hora = Number(p.hour === '24' ? 0 : p.hour);
  var hhmm = (p.hour === '24' ? '00' : p.hour) + ':' + p.minute;
  var dia = String(p.weekday || '').replace(/\./g, '');
  return {
    dia: (dia + ' ' + p.day + ' ' + p.month).replace(/\./g, ''),
    corta: dia.charAt(0).toUpperCase() + dia.slice(1) + ' ' + p.day + ' · ' + hhmm,
    larga: fecha.toLocaleString('es', { timeZone: zona, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false }),
    hora: hhmm,
    fecha: iso,
    franja: hora < 12 ? 'manana' : (hora < 18 ? 'tarde' : 'noche')
  };
}

// Elige qué horarios ofrecer: si la persona pidió un día o una franja, primero
// esos; si no hay o no pidió nada, los más próximos, como mucho dos por día para
// que haya variedad entre las cuatro respuestas rápidas.
function elegirHorarios(libres, preferencia, zona) {
  var conPartes = (Array.isArray(libres) ? libres : []).map(function (h) {
    var fecha = new Date(h.inicio);
    if (isNaN(fecha)) return null;
    return { inicio: fecha.toISOString(), partes: partesEn(fecha, zona) };
  }).filter(Boolean).sort(function (a, b) { return a.inicio < b.inicio ? -1 : 1; });

  var pref = preferencia || {};
  var calzan = conPartes.filter(function (h) {
    return (!pref.fecha || h.partes.fecha === pref.fecha) && (!pref.franja || h.partes.franja === pref.franja);
  });
  var coincide = Boolean((pref.fecha || pref.franja) && calzan.length);
  var base = coincide ? calzan : conPartes;
  var porDia = {};
  var elegidos = base.filter(function (h) {
    porDia[h.partes.fecha] = (porDia[h.partes.fecha] || 0) + 1;
    return coincide || porDia[h.partes.fecha] <= 2;
  }).slice(0, MAX_HORARIOS);
  var ultimo = conPartes[conPartes.length - 1];
  var ultimoDia = ultimo ? { fecha: ultimo.partes.fecha, dia: new Date(ultimo.inicio).toLocaleString('es', { timeZone: zona, weekday: 'long', day: 'numeric' }) } : null;
  return { horarios: elegidos, coincide: coincide, pidio: Boolean(pref.fecha || pref.franja), ultimoDia: ultimoDia };
}

function codigoDe(digitos) {
  for (var largo = 3; largo >= 1; largo--) {
    if (CODIGOS_PAIS.indexOf(digitos.slice(0, largo)) !== -1) return digitos.slice(0, largo);
  }
  return null;
}

// Números que nadie tiene: un dígito repetido, una escalera (123456789), un patrón
// corto repetido (12121212) o casi todo el mismo dígito.
function pareceFalso(nacional) {
  var d = String(nacional || '');
  if (d.length < 6) return false;
  if (/^(\d)\1+$/.test(d) || /(\d)\1{5,}/.test(d)) return true;
  if (/^(\d{2,3})\1{2,}\d{0,2}$/.test(d)) return true;
  var sube = '01234567890123456789', baja = '98765432109876543210';
  // Siete seguidos y no seis: un número real puede traer «234567» por casualidad.
  for (var i = 0; i + 7 <= d.length; i++) {
    var trozo = d.slice(i, i + 7);
    if (sube.indexOf(trozo) !== -1 || baja.indexOf(trozo) !== -1) return true;
  }
  var cuenta = {};
  for (var j = 0; j < d.length; j++) cuenta[d[j]] = (cuenta[d[j]] || 0) + 1;
  return Math.max.apply(null, Object.keys(cuenta).map(function (k) { return cuenta[k]; })) / d.length >= 0.8;
}

// WhatsApp con código de país. Sin «+», se completa con el código del país de la
// persona (y se le quita el 0 de larga distancia: 091… de Uruguay es +598 91…). Si no
// se puede saber o no tiene forma de número real, no se inventa: se vuelve a pedir.
// Devuelve { numero, estado }: ok · falso (se lo nota inventado) · invalido (mal escrito).
function validarWhatsapp(valor, pais) {
  var s = String(valor || '').replace(/[^\d+]/g, '');
  var digitos = s.replace(/\D/g, '');
  if (!digitos) return { numero: null, estado: 'invalido' };
  var completo = null;
  if (s.charAt(0) === '+' || s.indexOf('00') === 0) {
    completo = s.charAt(0) === '+' ? digitos : digitos.slice(2);
  } else {
    var pre = PREFIJOS[pais];
    if (pre && digitos.indexOf(pre) === 0 && digitos.length - pre.length >= 7) completo = digitos;
    else if (pre) completo = pre + digitos.replace(/^0+/, '');
  }
  var nacionalCrudo = completo ? completo.slice((codigoDe(completo) || '').length) : digitos;
  if (pareceFalso(nacionalCrudo) || pareceFalso(digitos)) return { numero: null, estado: 'falso' };
  if (!completo) return { numero: null, estado: 'invalido' };
  var codigo = codigoDe(completo);
  var nacional = codigo ? completo.slice(codigo.length).replace(/^0+/, '') : '';
  if (!codigo || nacional.length < 7 || nacional.length > 12) return { numero: null, estado: 'invalido' };
  return { numero: '+' + codigo + nacional, estado: 'ok' };
}

function normalizarWhatsapp(valor, pais) {
  return validarWhatsapp(valor, pais).numero;
}

var RESPUESTAS_FALSO = [
  'Mmm… ese número tiene más pinta de clave de wifi que de WhatsApp 😅\nPásanos el tuyo de verdad, con el código de país (por ejemplo {ej}), así el coach te puede escribir.',
  'Ese número no existe ni en otro planeta 😄\nEscríbenos tu WhatsApp real, con el código de país (por ejemplo {ej}), y te contactamos.',
  'Jaja, con ese número el coach terminaría hablando solo 😅\n¿Nos dejas tu WhatsApp de verdad? Con el código de país, por ejemplo {ej}.'
];

// El pedido de WhatsApp según cómo vino el número: chiste suave si se nota inventado,
// ayuda si está mal escrito (casi siempre falta el código de país).
function pedidoDeWhatsapp(estado, pais, semilla) {
  var ej = EJEMPLOS_WHATSAPP[pais] || '+52 55 1234 5678';
  if (estado === 'falso') return RESPUESTAS_FALSO[Math.abs(Number(semilla) || 0) % RESPUESTAS_FALSO.length].replace('{ej}', ej);
  return 'Creo que a ese número le falta algo 🤔\nEscríbelo con el código de tu país, por ejemplo ' + ej + ', para que el coach te pueda escribir.';
}

function whatsappEnTexto(texto_) {
  var m = String(texto_ || '').match(/\+?\d[\d\s().-]{6,18}\d/);
  return m ? m[0] : null;
}

// Montos de dinero que aparecen escritos en el mensaje del agente.
function montosEn(mensaje) {
  var montos = [];
  var re = /(?:US\$|USD\s*|\$|S\/\.?\s*)\s*(\d{2,4})|(\d{2,4})\s*(?:USD|d[oó]lares|soles|euros)/gi;
  var m;
  while ((m = re.exec(mensaje))) montos.push(Number(m[1] || m[2]));
  return montos;
}

var MENSAJE_PRIMERO = 'Antes de nada, cuéntanos un poco de ti para ver cómo te podemos ayudar.\n¿Qué te gustaría cambiar?';
// El miedo a la plata aparece antes de ver el precio («seguro en dólares, cosa que yo no tengo»)
// y varios creían que era mensual («pensé que eran como US$100 al mes»). Sin dar montos: no es
// una mensualidad y se puede empezar en partes (el compromiso de US$100–300 es lo que destrabó a
// quien decía que no le alcanzaba). El precio lo da una persona, por WhatsApp.
var MENSAJE_PRECIO = 'Te cuento cómo es: no son mensualidades, son planes de 3 meses o más, y se puede empezar en partes.\nEl precio exacto depende de lo que necesites, y te lo pasa una persona del equipo por WhatsApp junto con las formas de pago 👇';
var MENSAJE_PRECIO_OTRA = 'Te dejo otra vez el WhatsApp: ahí te pasan el precio y las formas de pago para tu caso 👇';
var MENSAJE_MONTO = MENSAJE_PRECIO;
var MENSAJE_SESION = 'Estos son los horarios libres para tu sesión con el coach:';
var MENSAJE_AGENDADA = 'Ya tienes tu sesión agendada: ahí el coach profundiza contigo en nuestra metodología y te da la información exacta del programa y su inversión 🙌';
// Si el agente igual escribe «gratis», se saca la frase: la sesión no se vende como
// regalo (2-nov, agendaba gente sin interés comercial). Esta es la que queda si no
// sobra nada.
var MENSAJE_SIN_GRATIS = 'Tu Ruta es gratis y es tuya. El acompañamiento con el equipo sí es pagado: son planes de 3 meses o más, y se puede empezar en partes.\n' + PREGUNTA_COACH;
// 6-nov: si vuelve a preguntar por el costo y el agente iba a repetir lo mismo, sale esta,
// más corta y más directa. Responder dos veces igual era lo que sonaba a «bot simple».
var MENSAJE_COSTO_OTRA_VEZ = 'Te lo digo directo: tu Ruta es gratis; el acompañamiento con el equipo es pagado, de 3 meses o más.\n' + PREGUNTA_COACH;
var PREGUNTA_COSTO_RE = /gratis|gratuit|costo|cobra|pagar|pago|precio|cu[aá]nto (cuesta|vale|sale|es|cobran|ser[ií]a)|valor tiene/i;
// Preguntar el precio del acompañamiento es la señal de compra más fuerte del chat: quienes lo
// preguntaron compraron 3,1%, el doble del promedio (17-nov, 1.022 chats). Va directo a una
// persona. No cuenta si pregunta por algo de la Ruta, que es gratis, ni sólo si es gratis.
var PIDE_PRECIO_RE = /\bprecios?\b|\bcostos?\b|\btarifas?\b|\bvalor\b|\binversion\b|\bmensualidad|\bes mensual|\bpor mes\b|formas? de pago|\bcuotas?\b|\bplanes\b|cuanto (cuesta|vale|sale|cobran|seria|es|pago|hay que pagar|tengo que pagar|me sale)/;
function pidePrecio(mensaje) {
  var n = sinTildes(mensaje);
  if (!PIDE_PRECIO_RE.test(n)) return false;
  if (/\b(ruta|video|leccion|test|app|receta)/.test(n)) return false;
  if (/\b(no|sin) (me )?(importa|interesa)/.test(n)) return false;
  return true;
}
// La pregunta de si quiere inscribirse (paso 6 del prompt): su última línea ofrece seguir con la Ruta.
var PREGUNTA_INTENCION_RE = /(avanzar|seguir)\b[^?]*\bruta\b|inscrib/i;

// ── Chats que no avanzan (11-nov, pedido del usuario) ─────
// Medido del 6 al 11-nov en 221 personas: 15 contestaron «sí» dos veces o más y el chat nunca
// les dio un paso. El agente cerraba con una oferta en el aire («Si ya quieres empezar, el coach
// revisa tu caso»), el servidor le sacaba el botón «Quiero empezar» (el compromiso se escribe) y
// el mensaje quedaba sin pregunta: la persona escribía «Sí» y recibía la misma oferta con otras
// palabras. Una de EE. UU. dijo que sí cuatro veces seguidas. Acá se reconoce ese «sí» y a qué
// le contestó; `notaDelTurno` se lo avisa al agente antes de responder y `resolverRespuesta` da
// el paso si el agente igual no lo da.
function sinTildes(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// 'fuerte' = un sí escrito («sí», «si por favor», «quiero», «guía»); 'debil' = un «ok» o un
// «bien», que no alcanza para saber si quiere inscribirse. Un mensaje largo, o uno que frena
// («sí, pero después», «por ahora mi Ruta»), no es ninguno de los dos.
function tipoDeSi(mensaje) {
  var n = sinTildes(mensaje).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!n || n.length > 60) return null;
  if (/\b(no|pero|despues|luego|todavia|ahora no|por ahora|mas adelante|ruta|cuanto|precio|costo|gratis)\b/.test(n)) return null;
  if (/^(si+|sip|claro|dale|obvio|por supuesto|quiero|me gustaria|me interesa|guia|guienme|ayudenme|ayudame|adelante|vamos|hagamoslo)\b/.test(n)) return 'fuerte';
  if (n.length <= 20 && /^(ok+|okay|okey|bien|muy bien|bueno|vale|de acuerdo|esta bien|listo|excelente|genial|perfecto|entiendo)\b/.test(n)) return 'debil';
  return null;
}

// Lo escribió sin que nadie se lo ofreciera: «quiero que me guíen», «quisiera tener un coach»,
// «¿cómo me inscribo?». Es el atajo del prompt: va directo a su paso. «Quiero empezar a entrenar
// en casa» no cuenta: habla de entrenar, no de inscribirse.
var PIDE_EMPEZAR_RE = /\b(quiero|quisiera|me gustaria|necesito) (inscribirme|contratar\w*|(tener )?un coach|que me guien|guia|empezar( ya| con ustedes| el programa| con un coach)?$)|\bcomo (empiezo|me inscribo|puedo empezar|puedo inscribirme)\b/;
function pideEmpezar(mensaje) {
  var n = sinTildes(mensaje).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  return n.length <= 80 && !/\b(no|pero|despues|luego|todavia|por ahora|mas adelante)\b/.test(n) && PIDE_EMPEZAR_RE.test(n);
}

var OFRECE_RE = /\bsi (ya )?quieres\b|quieres que\b|te gustaria (que|ver|empezar|saber)\b|\bte (armamos|mostramos|guiamos|ayudamos|pasamos|dejamos|llevamos)\b|pensando en inscribirte/;
// 1-dic: con palabras completas. «¿Quieres que te diga la siguiente?» contenía «guie» dentro de
// «siguiente» y mandó a WhatsApp a quien había elegido seguir por su cuenta.
var OFRECE_EMPEZAR_RE = /\b(coach|empezar|inscrib\w*|gui[ae]\w*|sesion|whatsapp|programa)\b/;
// Dicho sin vueltas: «si ya quieres empezar», «¿quieres que te guiemos?», «¿estás pensando en inscribirte?».
var OFRECE_EMPEZAR_CLARO_RE = /quieres (empezar|inscribirte|que te gui\w+|que un coach|seguir por whatsapp|agendar)\b|quieres que te (ayudemos|guiemos|pasemos|agendemos)\b|pensando en inscribirte/;
var OFRECE_VIDEO_RE = /video|leccion|testimonio|caso de|mostr|muestr/;

// Qué le ofreció el agente al cerrar su último mensaje: que un coach revise su caso o empezar
// ('empezar'), ver un video, una lección o cómo trabajamos ('video') u otra cosa ('otro').
// «¿Quieres que te mostremos cómo lo trabajamos con un coach?» es 'video': pide ver, no empezar
// (el 4 y 5-nov varias personas contestaron «sí, muéstrenme» a esa pregunta). Si después de la
// oferta el mensaje cierra con otra pregunta («¿Te hace sentido?»), el «sí» responde a esa y no
// hay oferta. `dosOpciones` = cerró con una pregunta «¿A o B?»: ahí un «sí» no dice cuál.
function ofertaEn(mensajeEquipo) {
  var frases = sinTildes(mensajeEquipo).split(/(?<=[.!?])\s+|\n+/).filter(function (f) { return f.trim(); });
  var indice = -1;
  frases.forEach(function (f, i) { if (OFRECE_RE.test(f)) indice = i; });
  if (indice === -1) return null;
  if (frases.slice(indice + 1).some(function (f) { return /\?/.test(f); })) return null;
  var ultima = frases[indice];
  var cierre = sinTildes(String(mensajeEquipo || '').trim().split('\n').pop() || '');
  return {
    tipo: OFRECE_EMPEZAR_CLARO_RE.test(ultima) ? 'empezar' : OFRECE_VIDEO_RE.test(ultima) ? 'video' : OFRECE_EMPEZAR_RE.test(ultima) ? 'empezar' : 'otro',
    dosOpciones: /\?\s*\S{0,3}$/.test(cierre) && /\bo (prefieres|quieres|seguir|avanzar|ya|por|mejor)\b/.test(cierre)
  };
}

function ultimoDelEquipo(historial) {
  var equipo = (Array.isArray(historial) ? historial : []).filter(function (m) { return m && m.rol === 'equipo'; });
  return equipo.length ? String(equipo[equipo.length - 1].texto || '') : '';
}

function notaDelSi(mensaje, historial, camino) {
  var si = tipoDeSi(mensaje);
  var oferta = si ? ofertaEn(ultimoDelEquipo(historial)) : null;
  if (!oferta && !pideEmpezar(mensaje)) return '';
  var paso = camino && camino.sesion
    ? 'pregúntale si prefiere la sesión por videollamada o seguir por WhatsApp con un coach del equipo, con las respuestas rápidas «Sesión por videollamada» y «Por WhatsApp»'
    : 'pásala por WhatsApp con un coach del equipo (accion pasar_a_whatsapp)';
  if (pideEmpezar(mensaje) || !oferta) return 'Escribió por su cuenta que quiere empezar o que la guíen: es el atajo. No le hagas más preguntas ni se lo ofrezcas con otras palabras. Da el paso en este mensaje: ' + paso + '.';
  if (oferta.dosOpciones) return 'Contestó que sí a tu pregunta anterior, que le daba dos opciones. No se la repitas: tómalo como un sí a la primera y da ese paso en este mensaje' +
    (oferta.tipo === 'empezar' ? ' (si la primera era que un coach revise su caso o empezar: ' + paso + ').' : '.');
  if (oferta.tipo === 'empezar' && si === 'fuerte') return 'Contestó que sí a tu mensaje anterior, donde le ofreciste que un coach revise su caso o empezar: eso ya es la señal de que quiere empezar. ' +
    'No se lo vuelvas a ofrecer ni a preguntar con otras palabras. Da el paso en este mensaje: ' + paso + '.';
  if (oferta.tipo === 'empezar') {
    var yaPregunto = (Array.isArray(historial) ? historial : []).some(function (m) { return m && m.rol === 'equipo' && (/pensando en inscribirte/i.test(String(m.texto || '')) || sinTildes(m.texto).indexOf(MARCA_PREGUNTA_COACH) !== -1); });
    return 'Te respondió con una palabra a tu mensaje anterior, donde le ofreciste que un coach revise su caso o empezar: no alcanza para saber si quiere inscribirse, y no se lo vuelvas a ofrecer con otras palabras. ' +
      (yaPregunto ? 'Ya le preguntaste si quiere que la guíen: no insistas; invítala a una lección concreta de su Ruta y termina con una pregunta sobre su caso.'
        : 'Hazle ahora, una sola vez, la pregunta de si quiere que alguien del equipo le arme un plan o prefiere seguir por su cuenta con su Ruta.');
  }
  if (oferta.tipo === 'video') return 'Contestó que sí a lo que le ofreciste mostrar. No le vuelvas a preguntar si lo quiere ver: si está en MATERIAL QUE PUEDES MOSTRAR, muéstralo ahora (accion mostrar_video); ' +
    'si es una lección de TU RUTA, aquí no se puede mostrar: nómbrala entre comillas, dile que la abra en su Ruta y sigue con una pregunta sobre su caso.';
  return 'Contestó que sí a lo que le ofreciste en tu mensaje anterior. No se lo vuelvas a ofrecer: hazlo en este mensaje, de forma concreta, y termina con una sola pregunta.';
}

// ── Retomar a quien quedó sin su paso (11-nov, pedido del usuario) ─────
// «Para el resto de leads que se quedaron sin la acción de agendar o de ir al WhatsApp, detecta
// la próxima vez que entren a ver su Ruta y activa el chat mostrando el mensaje para enviarlos a
// donde se debió enviar antes.» Vale para los chats de antes del arreglo y para cualquiera que
// vuelva a quedar así. `turnos` son los últimos de la persona, de todas sus conversaciones y en
// orden (los arma el CRM, `chat-log?reciente=1`): { conversacion, at, persona, equipo, accion,
// opciones, tarjeta }. `hechos` es lo que hizo fuera del chat.
var PASOS_DADOS = ['proponer_horarios', 'agendar', 'agendo', 'pasar_a_whatsapp', 'retomar', 'crisis'];
var RETOMAR_DIAS = 30;
var SIN_SESION = ['calificado', 'nutrir', 'whatsapp'];
// Después del «sí», a lo sumo estos turnos: si la charla siguió largo por otro lado, ya no es
// la misma intención.
var RETOMAR_TURNOS_DESPUES = 3;
var FRENA_RE = /\b(por ahora|mi ruta|la ruta|despues|luego|mas adelante|no puedo|no tengo|no gracias|no quiero|no me alcanza|otro momento)\b/;

function eligeCanalEn(opciones) {
  return (Array.isArray(opciones) ? opciones : []).some(function (o) { return /videollamada/i.test(String(o)); });
}

function turnoConPaso(t, camino) {
  var tarjeta = t && t.tarjeta && typeof t.tarjeta === 'object' ? t.tarjeta : null;
  if (PASOS_DADOS.indexOf(String(t.accion || '')) !== -1) return true;
  if (tarjeta && (tarjeta.tipo === 'whatsapp' || tarjeta.tipo === 'agenda')) return true;
  // Darle a elegir el canal es un paso sólo para quien va a sesión: al resto esa pregunta lo frenaba.
  return Boolean(camino && camino.sesion) && eligeCanalEn(t.opciones);
}

// Devuelve { motivo, at } si a la persona le quedó un paso sin dar, o null.
//   si_sin_paso          escribió que sí a «si ya quieres empezar, un coach revisa tu caso» y el
//                        chat no le dio ni horarios ni WhatsApp.
//   pidio_empezar        escribió por su cuenta «quiero que me guíen» o «¿cómo me inscribo?» y
//                        tampoco recibió el paso.
//   eleccion_sin_sesion  no va a sesión y el chat la dejó en «¿videollamada o WhatsApp?».
function pasoPendiente(turnos, hechos, camino, ahora) {
  var lista = (Array.isArray(turnos) ? turnos : []).filter(function (t) { return t && t.persona && t.equipo; });
  hechos = hechos || {};
  if (!lista.length || hechos.agendo || hechos.cliente) return null;
  // A un menor de 18 no se le ofrece la sesión ni se lo pasa a WhatsApp (los planes son para adultos).
  if (lista.some(function (t) { return /menor/i.test(String(t.bandera || '')); })) return null;
  var k = -1;
  var motivo = null;
  for (var i = lista.length - 1; i >= 0 && k === -1; i--) {
    var t = lista[i];
    if (turnoConPaso(t, camino)) break; // de ahí para atrás ya tuvo su paso
    // Sólo turnos que ya salieron con el camino calculado (desde el 6-nov). Antes el chat vendía el
    // Plan Esencial o agendaba a todos: quien escribió «quiero empezar» ahí sí recibió una oferta.
    if (!t.camino) break;
    var previo = i > 0 && lista[i - 1].conversacion === t.conversacion ? lista[i - 1].equipo : '';
    var oferta = ofertaEn(previo);
    // Más estricto que en vivo: el mensaje que va a leer dice «nos dijiste que querías empezar», así
    // que tiene que ser cierto. Quien pidió ver algo («sí, muéstrenme») o recibió un video no cuenta.
    var pidioVer = /muestr|mostr|video|\bver\b/.test(sinTildes(t.persona));
    if (tipoDeSi(t.persona) === 'fuerte' && !pidioVer && !t.tarjeta && oferta && oferta.tipo === 'empezar' && !oferta.dosOpciones) { k = i; motivo = 'si_sin_paso'; }
    else if (pideEmpezar(t.persona) && !t.tarjeta) { k = i; motivo = 'pidio_empezar'; }
    // A quien no va a sesión el chat la dejó en «¿videollamada o WhatsApp?» y se fue ahí.
    else if (!(camino && camino.sesion) && SIN_SESION.indexOf(String(t.camino)) !== -1 && eligeCanalEn(t.opciones) && i === lista.length - 1) { k = i; motivo = 'eleccion_sin_sesion'; }
  }
  if (k === -1) return null;
  var despues = lista.slice(k + 1);
  if (despues.length > RETOMAR_TURNOS_DESPUES) return null;
  if (despues.some(function (t) { return FRENA_RE.test(sinTildes(t.persona)); })) return null;
  var at = new Date(lista[k].at);
  if (isNaN(at.getTime())) return null;
  if (((ahora || new Date()).getTime() - at.getTime()) > RETOMAR_DIAS * 864e5) return null;
  // Si después tocó el WhatsApp del chat o el botón del diagnóstico, ya llegó a donde iba.
  var fueDespues = [hechos.whatsappAt, hechos.diagnosticoAt].some(function (f) { return f && new Date(f).getTime() >= at.getTime(); });
  if (fueDespues) return null;
  return { motivo: motivo, at: at.toISOString() };
}

// Lo que lee al volver. Texto fijo, sin pasar por el agente: dice lo que faltó y da el paso.
var MARCA_RETOMAR = '[Volvió a su Ruta]';
function respuestaParaRetomar(perfil, camino) {
  var hola = 'Hola de nuevo' + (perfil && perfil.nombre ? ', ' + perfil.nombre : '') + '.';
  var falta = 'La última vez nos dijiste que querías empezar y nos faltó darte el siguiente paso.';
  if (camino && camino.sesion) {
    return {
      mensaje: [hola + ' ' + falta, 'Un coach del equipo revisa tu caso contigo.', PREGUNTA_ELIGE_CANAL].join('\n'),
      opciones: OPCIONES_ELIGE_CANAL.slice(),
      tarjeta: null
    };
  }
  return {
    mensaje: [hola + ' ' + falta, 'Por WhatsApp te responde una persona del equipo y lo ven juntos 👇'].join('\n'),
    opciones: [],
    tarjeta: tarjetaWhatsApp('', perfil || {})
  };
}

// Lo que el agente tiene que saber de este mensaje antes de responder. Si ya había preguntado
// por el costo, la segunda vez va más corta y directa, no la misma respuesta. Si contestó que
// sí a algo que se le ofreció, se da el paso (`camino` = caminoPara: decide cuál).
function notaDelTurno(mensaje, historial, camino) {
  var notas = [];
  var antes = (Array.isArray(historial) ? historial : []).some(function (m) { return m && m.rol === 'persona' && PREGUNTA_COSTO_RE.test(String(m.texto || '')); });
  if (pidePrecio(mensaje)) {
    notas.push('Pregunta el precio: es la mejor señal de que quiere empezar. En este mismo mensaje, sin montos: no son mensualidades, son planes de 3 meses o más, se puede empezar en partes, y el precio exacto y las formas de pago se los pasa una persona del equipo por WhatsApp (accion pasar_a_whatsapp). No le hagas otra pregunta antes.');
  } else if (PREGUNTA_COSTO_RE.test(String(mensaje || '')) && antes) {
    notas.push('Ya había preguntado si algo es gratis o cuánto cuesta y le respondiste. No repitas esa respuesta: más corto y directo (su Ruta es gratis; el acompañamiento con el equipo es pagado, de 3 meses o más, y se puede empezar en partes) y ofrécele seguir con una persona del equipo por WhatsApp.');
  }
  var estado = estadoDeLaCharla(historial);
  var eligioAhora = ELIGIO_SU_CUENTA_RE.test(sinTildes(mensaje).trim());
  if (eligioAhora || estado.porSuCuenta) {
    notas.push((eligioAhora ? 'Acaba de elegir seguir por su cuenta con su Ruta.' : 'Eligió seguir por su cuenta con su Ruta.') +
      ' Desde ahora eres su apoyo en la Ruta: responde sus dudas, recomiéndale la lección que le sirve o el test de macros, y no le ofrezcas el acompañamiento salvo que ella lo pida o te cuente algo que muestre que sola no puede.' +
      (eligioAhora ? ' Respóndele con calidez, con tus palabras y sin fórmulas como «Nos parece bien», y dale un primer paso concreto en su Ruta.' : ''));
  } else if (!estado.ofrecioCoach && estado.sinPaso >= MAX_SIN_PASO) {
    notas.push('Ya le hiciste ' + estado.sinPaso + ' mensajes sin ofrecerle nada. En este no hagas otra pregunta de diagnóstico: dale algo útil de su caso en una o dos líneas y termina con la pregunta de si quiere que alguien del equipo le arme un plan o prefiere seguir por su cuenta con su Ruta.');
  }
  var si = notaDelSi(mensaje, historial, camino);
  if (si) notas.push(si);
  return notas.join(' ');
}
// Sólo la palabra: si preguntan de frente si la sesión se cobra, decir que no es
// honesto; venderla como «gratis» es lo que atrae a quien sólo busca lo gratis.
var GRATIS_RE = /gratis|gratuit/i;
// Lo que sí es gratis y hay que poder decir: una línea de ayuda en una crisis (sin esto, el
// filtro borraba la derivación y dejaba a la persona sin el número), la Ruta y sus videos.
var GRATIS_LEGITIMO = /l[ií]nea|ayuda|emergencia|crisis|apoyo|ruta|orientaci|video|lecci/i;
function frasePresentaSesionGratis(frase) { return GRATIS_RE.test(frase) && !GRATIS_LEGITIMO.test(frase); }
// Respuestas rápidas que presentan algo como gratis. Hasta el 17-nov también se sacaba «Quiero
// empezar»: era el filtro de la sesión (el compromiso se escribía). Sin sesión, un toque que lleva
// a una persona por WhatsApp no le quita el lugar a nadie.
var OPCIONES_PROHIBIDAS = /gratis|gratuit/i;
var MENSAJE_WHATSAPP = 'Te paso con una persona del equipo por WhatsApp para que lo vean juntos 👇';

// ── Eco ──────────────────────────────────────────────────
// 17-nov: 757 de 5.539 respuestas arrancaban repitiendo lo que dijo la persona («Ese "sí" ya nos
// dice que…», «Ese "ok" sigue sonando a…», «Lo de ganar músculo es justo lo que…»). Se lee como
// un bot que parafrasea. Se saca la primera frase si es eso y queda algo que decir.
var ECO_RE = /^\s*(?:ese|esa|eso|este|esto)\s+[«"“']?[^.!?\n]{0,40}?[»"”']?\s+(?:ya\s+)?(?:nos\s+|me\s+)?(?:dice|dicen|sigue sonando|suena|muestra|habla|deja claro|confirma)\b[^.!?\n]*[.!?]\s*/i;
var ECO_LO_DE_RE = /^\s*(?:lo de )?[^.!?\n]{3,80}? es (?:justo|exactamente|precisamente) lo que[^.!?\n]*[.!?]\s*/i;
function sinEco(mensaje) {
  var original = String(mensaje || '');
  var m = ECO_RE.exec(original) || ECO_LO_DE_RE.exec(original);
  if (!m) return { mensaje: original, quitada: null };
  var resto = original.slice(m[0].length).replace(/^\s+/, '');
  if (resto.length < 15) return { mensaje: original, quitada: null };
  return { mensaje: resto.charAt(0).toUpperCase() + resto.slice(1), quitada: m[0].trim() };
}

// ── Tope de preguntas ────────────────────────────────────
// 17-nov: 324 personas recibieron 4 o más preguntas seguidas sin que se les ofreciera nada, y
// las 129 conversaciones de 11 turnos o más no tienen ninguna compra. Una compradora de
// septiembre recibió 5 preguntas del chat, se fue, y volvió sola por WhatsApp tres días después.
// Las mismas preguntas, hechas por una persona que promete armarle el plan, sí las contestan
// (los vendedores hacen 8 a 10 y los clientes responden todo). Así que el chat no diagnostica:
// a la tercera respuesta sin un paso, el servidor pregunta si quiere que la guíen.
var MAX_SIN_PASO = 2;
var MENOR_RE = /\b(tengo|cumpli|cumplo) (1[0-7]|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete) anos\b|\bsoy menor\b|\bmenor de edad\b/;

// ── Después de la tarjeta (1-dic) ─────────────────────────
// 17 personas vieron la tarjeta de WhatsApp 2 o 3 veces, casi siempre después de un «Ok», «Por
// favor» o «Hola»: el agente la volvía a mandar. Y varios mensajes prometían «te escribimos»,
// cuando es la persona la que tiene que enviar el mensaje. Ahora, a un mensaje así, una línea fija
// que dice qué falta, sin repetir la tarjeta.
var ACUSE_RE = /^(ok+|okay|okey|vale|listo|dale|bueno|bien|gracias|muchas gracias|por favor|hola|si|ya|espero|perfecto|de acuerdo|escribanme|escribeme|me escriben|esperare|quedo atent[oa])\b/;
var CIERRE_TRAS_TARJETA = 'Toca el botón «Escribir por WhatsApp» de arriba y envía el mensaje: así te responde una persona del equipo 🙌';
// Quien ya escribió («Ya les escribí», «ya envié el mensaje») no tiene que volver a tocar nada.
var YA_ESCRIBIO_RE = /^(ya|listo ya|ok ya|ya les|ya le|ya lo)\b.*\b(escrib\w*|envi\w*|mande|mandé|hice|hecho)\b/;
var CIERRE_YA_ESCRIBIO = 'Listo: del otro lado te responde una persona del equipo. Mientras tanto, si tienes una duda de tu Ruta, escríbela aquí 🙌';
var PROMETE_CONTACTO_RE = /\bte (escrib\w+|contact\w+|llam\w+|va(?:n)? a (?:escribir|contactar|llamar))\b|\b(mientras|cuando) te (contact|escrib)/i;

// ── Botones que imitan acciones (1-dic) ───────────────────
// El chat no abre nada: tocar un botón sólo manda su texto. «Abrir rutina», «Ya la abro» o «No la
// encuentro» armaban bucles (148 respuestas a 50 personas; de 10 que tocaron «No la encuentro», 1
// la encontró). Se sacan, y si queda uno solo, ninguno.
var ACCION_FALSA_RE = /^\s*(abr[ie]\w*|[áa]bre\w*|ver\b|ve a\b|mira\w*|ya (la|lo) (abro|abri|vi)|no (la|lo) encuentro|ir a\b|descarg\w*)/i;
var TE_ABRO_RE = /\b(te (la |lo )?abro|te (la |lo )?dejo abiert[oa]|ya te (la |lo )?abr[ií])\b/i;
var PASO_EN_HISTORIAL_RE = /\[(Se le ofreció seguir por WhatsApp|Se le mostró|Quedó agendada|Se le dejó|Se le mostraron las líneas)/;
function estadoDeLaCharla(historial) {
  var lista = Array.isArray(historial) ? historial : [];
  var equipo = lista.filter(function (m) { return m && m.rol === 'equipo'; });
  var ofrecio = equipo.some(function (m) { return sinTildes(m.texto).indexOf(MARCA_PREGUNTA_COACH) !== -1; });
  var porSuCuenta = lista.some(function (m) { return m && m.rol === 'persona' && ELIGIO_SU_CUENTA_RE.test(sinTildes(m.texto).trim()); });
  // 1-dic: quien dijo que es menor de edad lo sigue siendo en toda la conversación, no sólo en ese turno.
  var menor = lista.some(function (m) { return m && m.rol === 'persona' && MENOR_RE.test(sinTildes(m.texto)); });
  var ultimoEquipo = equipo.length ? String(equipo[equipo.length - 1].texto || '') : '';
  var sinPaso = 0;
  for (var i = equipo.length - 1; i >= 0; i--) {
    if (PASO_EN_HISTORIAL_RE.test(String(equipo[i].texto || ''))) break;
    sinPaso++;
  }
  return { ofrecioCoach: ofrecio, porSuCuenta: porSuCuenta, sinPaso: sinPaso, menor: menor,
    tarjetaRecien: /\[Se le ofreció seguir por WhatsApp/.test(ultimoEquipo) };
}
var MENSAJE_HORARIOS = 'Estos son los horarios que tenemos libres:';
var FRANJAS = { manana: 'en la mañana', tarde: 'en la tarde', noche: 'en la noche' };

// ── Muletillas ───────────────────────────────────────────
// Pedido del usuario (6-nov): «evita las respuestas con patrones de redundancia así como
// "tiene sentido"». Con el prompt del 3-nov, 2 de cada 3 mensajes arrancaban con una de
// estas (Perfecto 18%, Tiene sentido 14%, Te entiendo 10%, Eso nos ayuda mucho 7%…). El
// prompt ya no las pide; esto saca la que se cuele al principio. Sólo si la sigue una
// puntuación, un emoji o el final de la línea: «Entiendo que quieras…» no se toca. El
// nombre que la sigue («Perfecto, Ana.») sale con ella.
var EMOJI = '[\\u2600-\\u27BF\\u{1F300}-\\u{1FAFF}\\uFE0F]';
var MULETILLA_RE = new RegExp('^(?:\\s*¡?(?:perfect[oa]|genial|excelente|buen[ií]simo|claro(?: que s[ií])?|entendido|entiendo|comprendo|' +
  'te entiendo|te entendemos|nos parece (?:muy )?bien|va bien|listo|bien|tiene (?:mucho |todo el )?sentido|eso (?:nos )?(?:ayuda|aclara|explica|dice)(?: (?:mucho|bastante|much[ií]simo))?|' +
  'eso nos da (?:una (?:pista|idea|lectura) (?:muy )?clara|mucho|bastante)|gracias(?: por (?:contarlo|contarme|cont[aá]rnoslo|decirlo(?: directo)?|compartirlo|la confianza))?)' +
  '(?:,?\\s+[a-záéíóúñ]+)?\\s*(?:' + EMOJI + '+\\s*[.!,:;]?|[.!,:;]|(?=\\n)|$))+', 'iu');

function esSoloMuletilla(linea) {
  var m = MULETILLA_RE.exec(linea);
  return Boolean(m && m[0].trim()) && !linea.slice(m[0].length).trim();
}

function sinMuletilla(mensaje) {
  var original = String(mensaje || '');
  var m = MULETILLA_RE.exec(original);
  if (!m || !m[0].trim()) return { mensaje: original, quitada: null };
  var resto = original.slice(m[0].length).replace(/^\s+/, '');
  // Si no queda nada que decir, se deja como estaba (un «Perfecto 🙌» después de agendar).
  if (resto.length < 15) return { mensaje: original, quitada: null };
  return { mensaje: resto.charAt(0).toUpperCase() + resto.slice(1), quitada: m[0].trim().replace(/[\s.,:;!]+$/, '') };
}

// La primera vez que ve horarios, la persona lee el aviso de la sesión. Del mensaje del
// agente queda, como mucho, una línea que una su caso con la sesión; lo que repite el
// aviso (costo, inversión, minutos, horarios) o pregunta algo se saca.
var REPITE_AVISO_RE = /horario|agend|inversi|costo|cobr|gratis|gratuit|precio|minutos|cu[aá]l te queda|te dejo|te dejamos|pareja/i;
// Una hora o un día que el agente escribió sin ver la agenda tampoco pasa.
var PROMETE_MOMENTO_RE = /\d{1,2}:\d{2}|\d{1,2}\s?(am|pm)\b|\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|hoy|ma[ñn]ana)\b/i;
function puenteDelAgente(mensaje) {
  return String(mensaje || '').split('\n').map(function (l) { return sinMuletilla(l.trim()).mensaje; }).filter(function (l) {
    return l.length >= 20 && l.length <= 240 && !/\?/.test(l) && !REPITE_AVISO_RE.test(l) && !PROMETE_MOMENTO_RE.test(l) &&
      !esSoloMuletilla(l) && !montosEn(l).length;
  })[0] || '';
}

// El cierre ata el horario a la intención de inscribirse (6-nov, pedido del usuario). No
// depende del sexo de la persona: «pensando en inscribirte» vale para todos.
function cierreAviso() {
  return '¿Qué te parece? Si estás pensando en inscribirte, elige el horario que te quede mejor 👇';
}

// El agente a veces copia «su Ruta» de las instrucciones, que hablan de la persona en
// tercera: en el chat se le habla de tú.
function deTu(mensaje) {
  return String(mensaje || '').replace(/\bSu Ruta\b/g, 'Tu Ruta').replace(/\bsu Ruta\b/g, 'tu Ruta');
}

// Repetir palabra por palabra un mensaje que ya le escribió es lo que hace sonar al chat
// como un bot simple. Se compara sin mayúsculas, signos ni emojis.
function normalizarTexto(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
// 1-dic: la memoria del CRM trae al final de cada mensaje una nota entre corchetes («[Se le ofreció
// seguir por WhatsApp.]»): sin sacarla, ningún mensaje con tarjeta contaba como repetido.
function sinNotaDelCrm(t) {
  return String(t || '').replace(/\s*\[(Se le|Quedó)[^\]]*\]\s*$/, '');
}
function repiteMensaje(mensaje, anteriores) {
  var n = normalizarTexto(mensaje);
  return n.length > 25 && (anteriores || []).some(function (a) { return normalizarTexto(sinNotaDelCrm(a)) === n; });
}

// `final` reemplaza al cierre cuando no hay horarios libres o no hay lugar en el
// momento que pidió: el aviso va igual, porque igual puede agendar.
function textoAviso(perfil, puente, final) {
  return [puente].concat(AVISO_SESION, [final || cierreAviso(perfil)]).filter(Boolean).join('\n');
}

function normalizarSalida(cruda) {
  var salida = cruda && typeof cruda === 'object' ? cruda : {};
  var cal = salida.calificacion && typeof salida.calificacion === 'object' ? salida.calificacion : {};
  var opciones = Array.isArray(salida.opciones) ? salida.opciones : [];
  var pref = salida.preferencia_horario && typeof salida.preferencia_horario === 'object' ? salida.preferencia_horario : null;
  var fecha = pref && /^\d{4}-\d{2}-\d{2}$/.test(String(pref.fecha || '')) ? pref.fecha : null;
  var franja = pref && ['manana', 'tarde', 'noche'].indexOf(pref.franja) !== -1 ? pref.franja : null;
  var accion = texto(salida.accion, 30);
  if (accion === 'ofrecer_sesion') accion = 'proponer_horarios';
  return {
    mensaje: String(salida.mensaje || '').trim().slice(0, 1200),
    opciones: opciones.map(function (o) { return texto(o, 40); }).filter(Boolean).slice(0, 3),
    accion: accion,
    // El modelo a veces repite el rótulo de la lista («video alimentacion»).
    video: texto(salida.video, 60).toLowerCase().replace(/^(video|testimonio)[:\s]+/, '').replace(/\s+/g, '-') || null,
    preferencia: fecha || franja ? { fecha: fecha, franja: franja } : null,
    horario: /^h[1-9]$/.test(String(salida.horario || '')) ? salida.horario : null,
    whatsapp: salida.whatsapp ? texto(salida.whatsapp, 30) : null,
    resumen_caso: salida.resumen_caso ? texto(salida.resumen_caso, 900) : null,
    resumen_whatsapp: salida.resumen_whatsapp ? texto(salida.resumen_whatsapp, 220) : null,
    calificacion: {
      nivel: texto(cal.nivel, 20) || 'desconocido',
      potencial: texto(cal.potencial, 20),
      recomendacion: texto(cal.recomendacion, 20),
      pais: texto(cal.pais_iso || cal.pais, 2).toUpperCase(),
      ciudad: texto(cal.ciudad, 60),
      objetivo: texto(cal.objetivo, 120),
      dolor: texto(cal.dolor, 160),
      senales_salud: Array.isArray(cal.senales_salud) ? cal.senales_salud.slice(0, 8) : [],
      urgencia: texto(cal.urgencia, 20),
      objecion: texto(cal.objecion, 30),
      objeciones_precio: Number(cal.objeciones_precio) || 0,
      bandera_clinica: texto(cal.bandera_clinica, 120),
      listo_para_pagar: Boolean(cal.listo_para_pagar)
    }
  };
}

// ── Crisis ───────────────────────────────────────────────
// Si alguien escribe que no quiere vivir, la respuesta no puede depender del
// modelo: el servidor descarta cualquier oferta y muestra un mensaje fijo con la
// línea de ayuda de su país. Números verificados el 6-oct-2026.
var LINEAS_AYUDA = {
  PE: [{ nombre: 'Línea 113, opción 5 (Minsa)', numero: '113', tel: '113' }],
  MX: [{ nombre: 'Línea de la Vida', numero: '800 911 2000', tel: '8009112000' }],
  CO: [{ nombre: 'Línea 192, opción 4 (Minsalud)', numero: '192', tel: '192' }],
  CL: [{ nombre: 'Línea de prevención del suicidio', numero: '*4141', tel: '*4141' }],
  AR: [{ nombre: 'Asistencia al Suicida (CABA y GBA)', numero: '135', tel: '135' },
       { nombre: 'Asistencia al Suicida (todo el país)', numero: '(011) 5275-1135', tel: '01152751135' }],
  US: [{ nombre: 'Línea 988 de crisis (en español)', numero: '988', tel: '988' }],
  ES: [{ nombre: 'Línea de atención a la conducta suicida', numero: '024', tel: '024' }]
};
var CRISIS_RE = new RegExp([
  // Se prefiere mostrar la línea de más que de menos: «no quiero vivir así»
  // también la dispara, y está bien que así sea.
  'suicid', 'quitarme la vida', 'no quiero (seguir )?viv', 'no quiero estar viv', 'ganas de morir', 'quiero morir',
  'me quiero morir', 'matarme', 'acabar con mi vida', 'no vale la pena vivir', 'mejor muert', 'quiero desaparecer',
  'autolesi', 'cortarme', 'lastimarme a m[ií] mism', 'hacerme da[ñn]o a m[ií] mism'
].join('|'), 'i');
var MENSAJE_CRISIS = 'Lamentamos mucho que estés pasando por esto, y gracias por decirlo.\n' +
  'No tienes que atravesarlo sin ayuda: habla hoy con alguien de confianza o con una línea gratuita que atiende a toda hora. ' +
  'Si estás en peligro ahora, llama al número de emergencias de tu país.';

function hayCrisis(texto_) {
  return CRISIS_RE.test(String(texto_ || ''));
}

function tarjetaAyuda(pais) {
  var lineas = LINEAS_AYUDA[pais];
  if (!lineas) {
    lineas = [];
    Object.keys(LINEAS_AYUDA).forEach(function (codigo) {
      lineas.push(Object.assign({ pais: codigo }, LINEAS_AYUDA[codigo][0]));
    });
  }
  return {
    tipo: 'ayuda',
    titulo: 'Ayuda gratuita, a toda hora',
    lineas: lineas
  };
}

// Convierte la salida del agente en lo que ve la persona. Lo que necesita ir a
// buscar algo afuera (horarios libres, la reserva en Calendly) queda en
// `pendiente`: lo resuelve el endpoint y lo completa con completarHorarios() o
// completarAgenda(). Cada corrección vuelve como `ajuste`, que el navegador
// reenvía en el turno siguiente para que el agente sepa lo que se vio de verdad.
function resolverRespuesta(cruda, perfil, geo, mostrados, mensajePersona, conversacion, turno, ecoEntrada) {
  turno = turno || {};
  var eco = ecoValido(ecoEntrada);
  var salida = normalizarSalida(cruda);
  var cal = salida.calificacion;
  if (hayCrisis(mensajePersona)) return respuestaDeCrisis(cal.pais || geo.pais, cal);
  if (cal.pais) eco.pais = cal.pais;
  if (cal.ciudad) eco.ciudad = cal.ciudad;
  var tarjeta = null;
  var ajustes = [];
  var pendiente = null;
  var limpieza = sinMuletilla(salida.mensaje);
  var mensaje = deTu(limpieza.mensaje);
  if (limpieza.quitada) ajustes.push('Se sacó «' + limpieza.quitada + '» del arranque de tu mensaje: entra directo con lo concreto de lo que dijo, sin muletillas.');
  var eco_ = sinEco(mensaje);
  if (eco_.quitada) {
    mensaje = eco_.mensaje;
    ajustes.push('Se sacó «' + eco_.quitada + '» del arranque: no repitas ni comentes lo que dijo la persona, responde directo.');
  }
  var opciones = salida.opciones;
  var yaAgendo = mostrados.indexOf('agendo') !== -1;
  var avisoVisto = Boolean(eco.aviso || turno.aviso);
  var paisPersona = eco.pais || geo.pais;
  // Lo que pasó antes en la charla. El endpoint manda la memoria entera; si no llega, alcanza con
  // los últimos mensajes del equipo.
  var estado = estadoDeLaCharla(Array.isArray(turno.historial) ? turno.historial
    : (turno.anteriores || []).map(function (t) { return { rol: 'equipo', texto: t }; }));
  var menor = /menor/i.test(cal.bandera_clinica || '') || estado.menor || MENOR_RE.test(sinTildes(mensajePersona));

  // El camino de la persona (ver caminoPara) decide si puede ver horarios. Si el agente los pide
  // para alguien que no va a sesión, se le ofrece WhatsApp: la puerta queda abierta sin ocupar la
  // agenda de un coach (6-nov: 76 de las 129 agendas del chat eran de esos grupos y ninguna compró).
  var camino = caminoPara(perfil, geo, eco);
  cal.camino = camino.id;
  var accion = salida.accion;
  var redirigido = false;
  // Una reserva ya en curso (le mostraron horarios antes de este cambio) no se corta a la mitad.
  if (!camino.sesion && !yaAgendo && (accion === 'proponer_horarios' || accion === 'ofrecer_esencial' || (accion === 'agendar' && !eco.horarios.length))) {
    accion = 'pasar_a_whatsapp';
    redirigido = true;
    mensaje = repiteMensaje(MENSAJE_WHATSAPP_CAMINO, turno.anteriores) ? MENSAJE_WHATSAPP_CAMINO_OTRA : MENSAJE_WHATSAPP_CAMINO;
    opciones = [];
    ajustes.push('Para esta persona no va la sesión por videollamada: se le ofreció seguir por WhatsApp con un coach del equipo. No le ofrezcas horarios.');
  }

  // Chats que no avanzan (11-nov). Dos casos en que el servidor da el paso que el agente no dio:
  //   a) le dio a elegir «Sesión por videollamada / Por WhatsApp» a alguien que no va a sesión
  //      (pasó con personas de Colombia: una se fue en esa pregunta). Va directo a WhatsApp.
  //   b) la persona escribió que sí a «si ya quieres empezar, un coach revisa tu caso» y el
  //      agente volvió a ofrecer lo mismo sin dar nada. Con sesión, elige el canal; sin sesión,
  //      WhatsApp. Un «ok» no alcanza y una pregunta de dos opciones tampoco: ahí decide el agente.
  // Preguntó el precio (17-nov): es la señal de compra más fuerte y la respuesta es una persona,
  // no «¿estás pensando en inscribirte?». Una reserva en curso se termina igual.
  var reservaEnCurso = yaAgendo || (camino.sesion && eco.horarios.length > 0);
  if (pidePrecio(mensajePersona) && !reservaEnCurso && !menor && accion !== 'pasar_a_whatsapp') {
    accion = 'pasar_a_whatsapp';
    redirigido = true;
    mensaje = repiteMensaje(MENSAJE_PRECIO, turno.anteriores) ? MENSAJE_PRECIO_OTRA : MENSAJE_PRECIO;
    opciones = [];
    ajustes.push('Preguntó el precio: se le explicó que no son mensualidades, que se puede empezar en partes, y vio el WhatsApp de una persona del equipo, que le pasa el precio. No le preguntes si está pensando en inscribirse.');
  }

  var sinPaso = !accion || accion === 'ninguna';
  var eligeCanal = opciones.some(function (o) { return /videollamada/i.test(o); });
  var ofertaPrevia = ofertaEn((turno.anteriores || []).slice(-1)[0]);
  // Quien eligió seguir por su cuenta sólo vuelve a WhatsApp si lo pide con sus palabras: un «sí» a
  // otra pregunta no alcanza (1-dic, el caso de «¿quieres que te diga la siguiente?»).
  var dijoQueSi = pideEmpezar(mensajePersona) || (!estado.porSuCuenta && tipoDeSi(mensajePersona) === 'fuerte' && Boolean(ofertaPrevia) && ofertaPrevia.tipo === 'empezar' && !ofertaPrevia.dosOpciones);
  if (!yaAgendo && !menor && !camino.sesion && eligeCanal && sinPaso) {
    accion = 'pasar_a_whatsapp';
    redirigido = true;
    mensaje = repiteMensaje(MENSAJE_WHATSAPP_CAMINO, turno.anteriores) ? MENSAJE_WHATSAPP_CAMINO_OTRA : MENSAJE_WHATSAPP_CAMINO;
    opciones = [];
    ajustes.push('Le diste a elegir la sesión por videollamada y para esta persona no va: vio directamente el WhatsApp con un coach del equipo. No le nombres la videollamada.');
  } else if (!camino.sesion && eligeCanal) {
    opciones = opciones.filter(function (o) { return !/videollamada/i.test(o); });
    if (opciones.length < 2) opciones = [];
    ajustes.push('Se quitó la opción de la sesión por videollamada: para esta persona no va. No se la nombres.');
  } else if (!yaAgendo && !menor && dijoQueSi && sinPaso && !eligeCanal && !opciones.some(function (o) { return /whatsapp/i.test(o); })) {
    if (camino.sesion) {
      mensaje = [puenteDelAgente(mensaje) || MENSAJE_ELIGE_CANAL, PREGUNTA_ELIGE_CANAL].join('\n');
      opciones = OPCIONES_ELIGE_CANAL.slice();
      ajustes.push('La persona escribió que quiere empezar y no le diste el paso: el sistema le preguntó si prefiere la sesión por videollamada o WhatsApp. Leyó: "' + mensaje.replace(/\n/g, ' ') + '"');
    } else {
      accion = 'pasar_a_whatsapp';
      redirigido = true;
      mensaje = repiteMensaje(MENSAJE_WHATSAPP_CAMINO, turno.anteriores) ? MENSAJE_WHATSAPP_CAMINO_OTRA : MENSAJE_WHATSAPP_CAMINO;
      opciones = [];
      ajustes.push('La persona escribió que quiere empezar y no le diste el paso: el sistema le mostró el WhatsApp con un coach del equipo.');
    }
  }

  // Acaba de ver la tarjeta de WhatsApp y contesta «ok», «gracias», «escríbanme»: no se le repite la
  // tarjeta; se le dice qué falta (ver CIERRE_TRAS_TARJETA).
  var acuse = sinTildes(mensajePersona).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  var cierreTrasTarjeta = estado.tarjetaRecien && acuse.length <= 40 && ACUSE_RE.test(acuse) && !pidePrecio(mensajePersona) && !pideEmpezar(mensajePersona);
  if (cierreTrasTarjeta) {
    accion = 'ninguna';
    mensaje = YA_ESCRIBIO_RE.test(acuse) ? CIERRE_YA_ESCRIBIO : CIERRE_TRAS_TARJETA;
    opciones = [];
    ajustes.push('Ya tenía la tarjeta de WhatsApp a la vista y respondió «' + texto(mensajePersona, 40) + '»: leyó «' + mensaje + '». No le repitas la tarjeta; si pregunta algo, respóndelo.');
  }

  // El WhatsApp manda como lo escribió la persona: el agente a veces le pone un «+»
  // sin código de país y así llegaba inservible al closer (2-nov). El del agente sólo
  // cuenta si la persona no escribió ningún número.
  var paisWhatsapp = eco.pais || geo.pais;
  // Un número escrito cuenta como intento de WhatsApp sólo si se lo estaban pidiendo o
  // el agente lo tomó como tal: una fecha o unas medidas no son un teléfono.
  var esperaWhatsapp = Boolean(eco.horario_elegido || salida.accion === 'agendar' || salida.whatsapp);
  var escrito = whatsappEnTexto(mensajePersona);
  if (escrito && (escrito.replace(/\D/g, '').length < 7 || !esperaWhatsapp)) escrito = null;
  var validacion = escrito ? validarWhatsapp(escrito, paisWhatsapp) : validarWhatsapp(salida.whatsapp, paisWhatsapp);
  var numeroMalo = Boolean(escrito || salida.whatsapp) && validacion.estado !== 'ok';
  if (validacion.estado === 'ok') eco.whatsapp = validacion.numero;

  // Si tocó una de las respuestas rápidas de horario, ese es el elegido aunque
  // el agente no lo haya marcado.
  var tocado = eco.horarios.filter(function (h) { return texto(mensajePersona, 40) === h.etiqueta; })[0];
  if (tocado) eco.horario_elegido = tocado.id;

  if (accion === 'mostrar_video') {
    var clave = 'video:' + salida.video;
    if (tarjetaVideo(salida.video) && mostrados.indexOf(clave) === -1) tarjeta = tarjetaVideo(salida.video);
    else if (!tarjetaVideo(salida.video)) ajustes.push('El video «' + salida.video + '» no existe: no se mostró nada.');
  } else if (accion === 'ofrecer_esencial') {
    // El Esencial salió del chat (26-oct). Si el agente lo pide igual (la memoria de
    // una conversación vieja), quien quería empezar ve los horarios de la sesión.
    opciones = [];
    if (yaAgendo) {
      mensaje = MENSAJE_AGENDADA;
      ajustes.push('El Plan Esencial ya no se ofrece y la persona ya tiene su sesión. Leyó solamente: "' + mensaje + '"');
    } else {
      mensaje = MENSAJE_SESION;
      pendiente = { tipo: 'horarios', preferencia: null };
      ajustes.push('El Plan Esencial ya no se ofrece: no se mostró ningún botón de pago. La persona leyó "' + mensaje + '" y vio los horarios de la sesión.');
    }
  } else if (accion === 'proponer_horarios') {
    if (yaAgendo) ajustes.push('La persona ya tiene la sesión agendada: no se le ofrecieron más horarios.');
    else pendiente = { tipo: 'horarios', preferencia: salida.preferencia };
  } else if (accion === 'agendar') {
    if (yaAgendo) {
      ajustes.push('La persona ya tiene la sesión agendada: no se reservó otra.');
    } else {
      var id = salida.horario || eco.horario_elegido;
      var horario = eco.horarios.filter(function (h) { return h.id === id; })[0];
      if (!horario) {
        pendiente = { tipo: 'horarios', preferencia: salida.preferencia };
        ajustes.push('Quisiste agendar sin un horario de los ofrecidos: se le mostraron horarios para que elija.');
      } else if (!eco.whatsapp) {
        eco.horario_elegido = horario.id;
        mensaje = numeroMalo
          ? pedidoDeWhatsapp(validacion.estado, paisWhatsapp, turno.numero)
          : 'Perfecto, te reservo el ' + (horario.larga || horario.etiqueta) + '.\n¿A qué WhatsApp te escribe el coach? Escríbelo con el código de país, por ejemplo ' + (EJEMPLOS_WHATSAPP[paisWhatsapp] || '+52 55 1234 5678') + '.';
        opciones = [];
        ajustes.push((numeroMalo ? 'El número que dio no sirve (' + validacion.estado + '): ' : 'Faltaba el WhatsApp: ') + 'no se agendó todavía. La persona leyó: "' + mensaje + '"');
      } else {
        eco.horario_elegido = horario.id;
        pendiente = { tipo: 'agendar', horario: horario, whatsapp: eco.whatsapp, resumen: salida.resumen_caso || [cal.objetivo, cal.dolor].filter(Boolean).join('. ') };
      }
    }
  } else if (accion === 'pasar_a_whatsapp') {
    // Lo que contó viaja en el mensaje: el vendedor no se lo vuelve a preguntar.
    var resumenWhatsapp = salida.resumen_whatsapp || salida.resumen_caso ||
      [cal.objetivo, cal.dolor].filter(Boolean).map(function (t) { return t.replace(/[.\s]+$/, ''); }).join('. ');
    tarjeta = tarjetaWhatsApp(resumenWhatsapp, perfil, paisPersona);
  }

  // Con la tarjeta a la vista, nada de «te escribimos» o «te contactan»: escribe ella primero (1-dic).
  if (tarjeta && tarjeta.tipo === 'whatsapp' && PROMETE_CONTACTO_RE.test(mensaje)) {
    var sinPromesa = mensaje.split(/(?<=[.!?])\s+|\n+/).filter(function (f) { return f.trim() && !PROMETE_CONTACTO_RE.test(f); }).join('\n').trim();
    mensaje = sinPromesa.length >= 20 ? sinPromesa : MENSAJE_WHATSAPP;
    ajustes.push('Se sacó la frase que prometía que el equipo le escribe: es ella quien envía el mensaje por WhatsApp.');
  }

  // El chat no abre nada (1-dic): fuera los botones que imitan una acción y el «te abro…».
  var falsas = opciones.filter(function (o) { return ACCION_FALSA_RE.test(o); });
  if (falsas.length) {
    var reales = opciones.filter(function (o) { return !ACCION_FALSA_RE.test(o); });
    opciones = reales.length >= 2 ? reales : [];
    ajustes.push('Se quitaron los botones «' + falsas.join('», «') + '»: el chat no abre nada. Dile dónde está y pregúntale si lo encontró.');
  }
  if (TE_ABRO_RE.test(mensaje)) {
    var sinAbrir = mensaje.split(/(?<=[.!?])\s+|\n+/).filter(function (f) { return f.trim() && !TE_ABRO_RE.test(f); }).join('\n').trim();
    mensaje = sinAbrir.length >= 20 ? sinAbrir : 'Está en tu Ruta: tócala ahí para abrirla.\n¿La encontraste?';
    ajustes.push('Se sacó «te abro…»: desde el chat no se abre nada.');
  }

  // Un número que no sirve no se deja pasar en silencio, aunque el agente no estuviera agendando.
  if (numeroMalo && !pendiente && !redirigido && salida.accion !== 'agendar') {
    mensaje = pedidoDeWhatsapp(validacion.estado, paisWhatsapp, turno.numero);
    opciones = [];
    ajustes.push('El número que dio no sirve (' + validacion.estado + '). La persona leyó: "' + mensaje + '"');
  }

  // Con el video ya a la vista, «muéstramelo» no tiene sentido como respuesta.
  if (tarjeta && tarjeta.tipo === 'video') opciones = opciones.filter(function (o) { return !/mu[eé]stra|el video/i.test(o); });
  // Si quiere inscribirse lo escribe ella: el 6-nov el agente ponía botones en esa pregunta y,
  // al sacar el de «empezar», quedaba sólo «Seguir con mi Ruta». La pregunta de si quiere que la
  // guíen (17-nov) sí lleva sus dos botones: se arregla más abajo.
  var ultimaLinea = mensaje.trim().split('\n').pop() || '';
  if (opciones.length && PREGUNTA_INTENCION_RE.test(ultimaLinea) && sinTildes(ultimaLinea).indexOf(MARCA_PREGUNTA_COACH) === -1) {
    opciones = [];
    ajustes.push('Se quitaron las respuestas rápidas de la pregunta sobre si quiere inscribirse: eso lo contesta escribiendo.');
  }
  // Ni «Sesión gratis» ni un «Quiero empezar» de un toque: el compromiso se escribe. Si al
  // sacarlas queda una sola, se sacan todas: la que queda empuja hacia un lado.
  var sinOpciones = opciones.filter(function (o) { return OPCIONES_PROHIBIDAS.test(o); });
  if (sinOpciones.length) {
    var quedan = opciones.filter(function (o) { return !OPCIONES_PROHIBIDAS.test(o); });
    opciones = quedan.length >= 2 ? quedan : [];
    ajustes.push('Se quitaron las respuestas rápidas «' + sinOpciones.join('», «') + '»: la sesión no se presenta como gratis y el compromiso lo escribe la persona.');
  }
  // La sesión no se vende como gratis: se saca la frase que lo dice.
  var frases = mensaje.split(/(?<=[.!?])\s+|\n+/);
  if (frases.some(frasePresentaSesionGratis)) {
    var limpio = frases.filter(function (f) { return !frasePresentaSesionGratis(f); }).join('\n').trim();
    mensaje = limpio.length >= 20 ? limpio : MENSAJE_SIN_GRATIS;
    ajustes.push('Se sacó la frase que presentaba la sesión como gratis. La persona leyó: "' + mensaje.replace(/\n/g, ' ') + '"');
  }

  // ── La pregunta que separa (17-nov) ──
  // «¿Estás pensando en inscribirte?» se cambia por la de si quiere que la guíen; si ya se la
  // hizo, esa línea se saca. Y a la tercera respuesta seguida sin un paso, la charla no sigue
  // en preguntas: se le pregunta si quiere que la guíen. Una sola vez por conversación, y nunca
  // a quien ya eligió seguir por su cuenta.
  var lineas = mensaje.trim().split('\n');
  var ultima = lineas[lineas.length - 1] || '';
  var eligioSuCuenta = estado.porSuCuenta || ELIGIO_SU_CUENTA_RE.test(sinTildes(mensajePersona).trim());
  var sinPasoAhora = !pendiente && !tarjeta && (!accion || accion === 'ninguna');
  var puedeOfrecer = !yaAgendo && !menor && !estado.ofrecioCoach && !eligioSuCuenta && !cierreTrasTarjeta;
  var conPregunta = function () { return sinTildes(mensaje).indexOf(MARCA_PREGUNTA_COACH) !== -1; };
  var botonesCoach = opciones.some(function (o) { return OPCIONES_COACH.indexOf(o) !== -1; });
  // 1-dic: 17 conversaciones recibieron la pregunta 2 a 4 veces (el agente la volvía a escribir) y
  // 49 respuestas traían los botones sin la pregunta. Con la tarjeta de WhatsApp a la vista, la
  // pregunta y sus botones sobran.
  if ((tarjeta && tarjeta.tipo === 'whatsapp') || (conPregunta() && !puedeOfrecer)) {
    if (conPregunta()) {
      var resto = mensaje.split('\n').filter(function (l) { return sinTildes(l).indexOf(MARCA_PREGUNTA_COACH) === -1; }).join('\n').trim();
      mensaje = resto.length >= 15 ? resto : (tarjeta ? MENSAJE_WHATSAPP : '¿En qué más te ayudo con tu Ruta?');
      ajustes.push('Se sacó la pregunta de si quiere que la guíen: ' + (tarjeta ? 'ya tiene la tarjeta de WhatsApp.' : 'ya se la habías hecho o eligió seguir por su cuenta. No la repitas.'));
    }
    opciones = opciones.filter(function (o) { return OPCIONES_COACH.indexOf(o) === -1; });
    if (opciones.length < 2) opciones = [];
  } else if (botonesCoach && !conPregunta()) {
    if (puedeOfrecer && sinPasoAhora) {
      var ls = mensaje.trim().split('\n');
      if (/\?/.test(ls[ls.length - 1]) && ls.length > 1) ls.pop();
      ls.push(PREGUNTA_COACH);
      mensaje = ls.join('\n');
      opciones = OPCIONES_COACH.slice();
    } else {
      opciones = opciones.filter(function (o) { return OPCIONES_COACH.indexOf(o) === -1; });
      if (opciones.length < 2) opciones = [];
    }
  }
  lineas = mensaje.trim().split('\n');
  ultima = lineas[lineas.length - 1] || '';
  if (/pensando en inscrib|quieres inscribirte|inscribirte (a|en) un programa/i.test(ultima)) {
    lineas.pop();
    if (puedeOfrecer && sinPasoAhora) {
      lineas.push(PREGUNTA_COACH);
      opciones = OPCIONES_COACH.slice();
    } else if (!lineas.length || !/\?/.test(lineas[lineas.length - 1])) {
      opciones = [];
    }
    mensaje = lineas.join('\n');
    ajustes.push('Se cambió tu pregunta de si está pensando en inscribirse' + (puedeOfrecer && sinPasoAhora ? ' por la de si quiere que alguien del equipo le arme un plan.' : ': ya se le había ofrecido que la guíen.') + ' No la uses.');
  } else if (sinTildes(mensaje).indexOf(MARCA_PREGUNTA_COACH) !== -1) {
    opciones = OPCIONES_COACH.slice();
  } else if (puedeOfrecer && sinPasoAhora && estado.sinPaso >= MAX_SIN_PASO) {
    if (/\?/.test(ultima) && lineas.length > 1) lineas.pop();
    lineas.push(PREGUNTA_COACH);
    mensaje = lineas.join('\n');
    opciones = OPCIONES_COACH.slice();
    ajustes.push('Ibas por tu tercera respuesta seguida sin ofrecerle nada: el sistema cerró tu mensaje con la pregunta de si quiere que alguien del equipo le arme un plan o seguir por su cuenta, con esos dos botones.');
  }

  // La primera vez que va a ver horarios, lee el aviso de la sesión (ver AVISO_SESION). El
  // texto lo arma completarHorarios, que sabe si hay lugar; del agente queda una línea.
  var aviso = null;
  if (pendiente && pendiente.tipo === 'horarios' && !avisoVisto) {
    aviso = { puente: puenteDelAgente(mensaje) };
    eco.aviso = true;
    ajustes.push('Antes de los horarios, la persona leyó el aviso de la sesión: no tiene costo, dura entre 30 y 40 minutos, profundiza en la metodología para decidir con información, ' +
      'es para quien tiene la intención de inscribirse al programa (que es pagado, de 3 meses como mínimo y ninguno mensual), la inversión exacta se la da el coach y, si decide en pareja, pueden conectarse los dos. No lo repitas.');
  }

  // Montos: ninguno llega a la persona, en ningún país (6-nov: «sin decir precios»). Con
  // horarios o una reserva en curso, el texto lo pone el servidor al completarlos; si no,
  // uno fijo según el momento de la charla.
  var montos = montosEn(mensaje);
  if (montos.length) ajustes.push('Tu mensaje no se mostró porque nombraba un monto (' + montos.join(', ') + '). En el chat no se dan montos: el precio se lo pasa una persona del equipo por WhatsApp.');
  if (montos.length && pendiente) {
    mensaje = '';
  } else if ((montos.length || !mensaje) && !pendiente) {
    if (tarjeta && tarjeta.tipo === 'whatsapp') {
      mensaje = MENSAJE_WHATSAPP;
      opciones = [];
    } else if (turno.numero === 1 && !montos.length) {
      // Sin nada que decir en el primer mensaje: que cuente qué quiere cambiar.
      mensaje = MENSAJE_PRIMERO;
      opciones = ['Bajar grasa', 'Ganar músculo', 'Entreno y no veo cambios'];
      tarjeta = null;
    } else if (yaAgendo) {
      mensaje = MENSAJE_AGENDADA;
      tarjeta = tarjeta && tarjeta.tipo === 'video' ? tarjeta : null;
      opciones = [];
    } else {
      // Un monto escrito por el agente no llega: lo que llega es cómo se paga y quién da el precio.
      mensaje = MENSAJE_PRECIO;
      tarjeta = tarjetaWhatsApp(salida.resumen_whatsapp || '', perfil, paisPersona);
      accion = 'pasar_a_whatsapp';
      opciones = [];
    }
    ajustes.push('La persona leyó solamente: "' + mensaje + '"');
  }

  // Ni la misma respuesta dos veces. Si repite por el costo, sale la versión corta y directa;
  // si es otra cosa (un «Con gusto 🙌»), alcanza con avisarle al agente.
  var repetido = !pendiente && repiteMensaje(mensaje, turno.anteriores);
  if (repetido && PREGUNTA_COSTO_RE.test(String(mensajePersona || '')) && !repiteMensaje(MENSAJE_COSTO_OTRA_VEZ, turno.anteriores)) {
    mensaje = MENSAJE_COSTO_OTRA_VEZ;
    // Termina con la pregunta de si quiere que la guíen: lleva sus dos botones.
    opciones = OPCIONES_COACH.slice();
    ajustes.push('Ibas a repetir palabra por palabra tu respuesta anterior sobre el costo. La persona leyó: "' + mensaje.replace(/\n/g, ' ') + '" Si dice que prefiere seguir por su cuenta, respétalo.');
  } else if (repetido) {
    ajustes.push('Tu mensaje repitió palabra por palabra uno que ya le habías escrito: la próxima vez di otra cosa.');
  }

  // Un mensaje sin pregunta, sin botones y sin nada debajo deja a la persona sin qué contestar
  // (11-nov): así empezaban los chats que daban vueltas. El agente lo sabe en el turno siguiente.
  if (!pendiente && !tarjeta && !opciones.length && !yaAgendo && !cierreTrasTarjeta && !/\?/.test(mensaje)) {
    ajustes.push('Tu mensaje terminó sin una pregunta ni un paso concreto, y la persona no tenía qué contestar. En el próximo, da el paso que corresponde o termina con una sola pregunta concreta; no cierres con «si quieres…».');
  }

  return {
    mensaje: mensaje,
    opciones: opciones,
    tarjeta: tarjeta,
    eco: eco,
    pendiente: pendiente,
    aviso: aviso,
    ajuste: ajustes.length ? ajustes.join(' ') : null,
    repetido: repetido,
    registro: { calificacion: cal, accion: accion, camino: camino.id, escalon_pedido: tarjeta && tarjeta.escalon ? tarjeta.escalon : null, montos_invalidos: montos }
  };
}

function mensajeSinLugar(preferencia, ultimoDia) {
  var p = preferencia || {};
  // Calendly abre la agenda sólo unos días hacia adelante: si pidió más allá,
  // se lo dice así y no como si el equipo estuviera lleno.
  if (p.fecha && ultimoDia && p.fecha > ultimoDia.fecha) return 'Por ahora la agenda del equipo está abierta hasta el ' + ultimoDia.dia + '. Estos son los horarios libres:';
  var cuando = [];
  if (p.fecha) {
    var f = new Date(p.fecha + 'T12:00:00Z');
    cuando.push('el ' + f.toLocaleString('es', { timeZone: 'UTC', weekday: 'long', day: 'numeric' }));
  }
  if (p.franja) cuando.push(FRANJAS[p.franja]);
  return 'No nos quedan horarios ' + (cuando.join(' ') || 'en ese momento') + '. Estos son los más próximos:';
}

// Pone los horarios libres reales como respuestas rápidas. El texto del agente
// se escribió antes de ver la agenda: si nombra horas o promete un momento sin
// lugar, se reemplaza por uno que dice lo que hay.
function completarHorarios(respuesta, libres, zona, perfil, conversacion, ocupado) {
  var pref = respuesta.pendiente && respuesta.pendiente.preferencia;
  var eleccion = elegirHorarios(libres, pref, zona);
  // Con el aviso pendiente, lo que diga la agenda va al final del aviso, en lugar del cierre.
  var aviso = respuesta.aviso;
  function conAviso(final) { return aviso ? textoAviso(perfil, aviso.puente, final) : final; }
  respuesta.eco.horario_elegido = null;
  if (!eleccion.horarios.length) {
    respuesta.eco.horarios = [];
    respuesta.mensaje = conAviso('En los próximos días no nos quedan horarios libres para la sesión. Te dejo el calendario del equipo para que elijas otra fecha:');
    respuesta.opciones = [];
    respuesta.tarjeta = tarjetaCalendario(perfil, conversacion);
    respuesta.ajuste = [respuesta.ajuste, 'No había horarios libres: la persona vio el botón del calendario del equipo.'].filter(Boolean).join(' ');
    return respuesta;
  }
  respuesta.eco.horarios = eleccion.horarios.map(function (h, i) {
    return { id: 'h' + (i + 1), inicio: h.inicio, etiqueta: h.partes.corta, larga: h.partes.larga };
  });
  respuesta.opciones = respuesta.eco.horarios.map(function (h) { return h.etiqueta; });
  if (ocupado) respuesta.mensaje = 'Ese horario se acaba de ocupar. Estos siguen libres:';
  else if (eleccion.pidio && !eleccion.coincide) respuesta.mensaje = conAviso(mensajeSinLugar(pref, eleccion.ultimoDia));
  else if (aviso) respuesta.mensaje = textoAviso(perfil, aviso.puente);
  else if (!respuesta.mensaje || /\d{1,2}:\d{2}|\d{1,2}\s?(am|pm)/i.test(respuesta.mensaje)) respuesta.mensaje = MENSAJE_HORARIOS;
  respuesta.ajuste = [respuesta.ajuste, (ocupado ? 'El horario que eligió se ocupó. ' : '') + 'Le ofreciste estos horarios como respuestas rápidas: ' +
    respuesta.eco.horarios.map(function (h) { return h.id + ' = ' + h.larga; }).join('; ') + '.'].filter(Boolean).join(' ');
  return respuesta;
}

// Resultado de la reserva en Calendly. El texto de confirmación lo arma el
// servidor y no el agente: dice exactamente lo que quedó registrado.
function completarAgenda(respuesta, reserva, zona, perfil, conversacion) {
  var h = respuesta.pendiente.horario;
  if (reserva && reserva.ok) {
    respuesta.mensaje = (perfil.nombre ? 'Listo, ' + perfil.nombre + '. ' : 'Listo. ') +
      'Te agendé una sesión con un coach del equipo para el ' + h.larga + ' (hora de ' + zona.split('/').pop().replace(/_/g, ' ') + '). ' +
      'Te llegó la invitación a tu correo y te escribimos por WhatsApp para confirmarla 🙌';
    respuesta.opciones = [];
    respuesta.tarjeta = {
      tipo: 'agenda', escalon: 'agendo', inicio: h.inicio, etiqueta: h.larga, zona_nombre: zona.split('/').pop().replace(/_/g, ' '),
      reprogramar: reserva.reprogramar || null, cancelar: reserva.cancelar || null, prueba: Boolean(reserva.prueba)
    };
    respuesta.eco.horarios = [];
    respuesta.eco.horario_elegido = null;
    respuesta.registro.accion = 'agendo';
    respuesta.ajuste = 'La sesión quedó agendada para el ' + h.larga + '. La persona leyó: "' + respuesta.mensaje + '"';
    return respuesta;
  }
  respuesta.mensaje = 'No pude registrar la sesión en este momento. Te dejo el calendario del equipo para que la agendes en un minuto:';
  respuesta.opciones = [];
  respuesta.tarjeta = tarjetaCalendario(perfil, conversacion);
  respuesta.ajuste = 'La reserva falló (' + (reserva && reserva.motivo || 'sin respuesta') + '): la persona vio el botón del calendario del equipo.';
  return respuesta;
}

function respuestaDeCrisis(pais, cal) {
  return {
    mensaje: MENSAJE_CRISIS,
    opciones: [],
    tarjeta: tarjetaAyuda(pais),
    eco: null,
    pendiente: null,
    ajuste: 'La persona escribió algo que indica riesgo de vida. Vio solamente: "' + MENSAJE_CRISIS.replace(/\n/g, ' ') +
      '" y las líneas de ayuda de su país. No vendas ni ofrezcas nada más en esta conversación; si sigue escribiendo, acompaña con calma y repite que busque ayuda.',
    registro: { calificacion: cal, accion: 'crisis', escalon_pedido: null, montos_invalidos: [] }
  };
}

function respuestaDeError(perfil) {
  return {
    mensaje: 'Se nos cortó la respuesta. Si quieres, sigue la conversación con el equipo por WhatsApp.',
    opciones: [],
    tarjeta: tarjetaWhatsApp('', perfil || {}),
    eco: null
  };
}

module.exports = {
  grupoEneroActivo: grupoEneroActivo,
  enlaceWhatsApp: enlaceWhatsApp,
  tarjetaValida: tarjetaValida,
  geoDesde: geoDesde,
  mercadoPara: mercadoPara,
  zonaValida: zonaValida,
  perfilDesde: perfilDesde,
  ecoValido: ecoValido,
  contextoParaAgente: contextoParaAgente,
  resolverRespuesta: resolverRespuesta,
  completarHorarios: completarHorarios,
  completarAgenda: completarAgenda,
  parametrosCalendly: parametrosCalendly,
  situacionParaAsesor: situacionParaAsesor,
  elegirHorarios: elegirHorarios,
  normalizarWhatsapp: normalizarWhatsapp,
  validarWhatsapp: validarWhatsapp,
  pedidoDeWhatsapp: pedidoDeWhatsapp,
  ladoDe: ladoDe,
  imcDe: imcDe,
  avisoEnHistorial: avisoEnHistorial,
  caminoPara: caminoPara,
  avanceDe: avanceDe,
  chatDisponiblePara: chatDisponiblePara,
  respuestaSoloWhatsApp: respuestaSoloWhatsApp,
  respuestaFit4: respuestaFit4,
  enlaceFit4: enlaceFit4,
  MENSAJE_WHATSAPP_CAMINO: MENSAJE_WHATSAPP_CAMINO,
  notaDelTurno: notaDelTurno,
  tipoDeSi: tipoDeSi,
  pideEmpezar: pideEmpezar,
  pasoPendiente: pasoPendiente,
  respuestaParaRetomar: respuestaParaRetomar,
  MARCA_RETOMAR: MARCA_RETOMAR,
  ofertaEn: ofertaEn,
  MENSAJE_COSTO_OTRA_VEZ: MENSAJE_COSTO_OTRA_VEZ,
  preguntasHechas: preguntasHechas,
  sinMuletilla: sinMuletilla,
  AVISO_SESION: AVISO_SESION,
  hayCrisis: hayCrisis,
  respuestaDeError: respuestaDeError,
  respuestaDeCrisis: respuestaDeCrisis,
  CIERRE_TRAS_TARJETA: CIERRE_TRAS_TARJETA,
  CIERRE_YA_ESCRIBIO: CIERRE_YA_ESCRIBIO,
  recortarResumen: recortarResumen,
  resumenConContenido: resumenConContenido,
  montosEn: montosEn,
  pidePrecio: pidePrecio,
  sinEco: sinEco,
  estadoDeLaCharla: estadoDeLaCharla,
  atencionDelEquipo: atencionDelEquipo,
  tarjetaWhatsApp: tarjetaWhatsApp,
  PREGUNTA_COACH: PREGUNTA_COACH,
  OPCIONES_COACH: OPCIONES_COACH,
  MENSAJE_PRECIO: MENSAJE_PRECIO,
  MAX_SIN_PASO: MAX_SIN_PASO
};
