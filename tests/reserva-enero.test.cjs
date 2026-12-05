const test = require('node:test');
const assert = require('node:assert/strict');
const chat = require('../lib/ruta-chat.js');

const lima = (dia, hora) => new Date(dia + 'T' + (hora || '12:00') + ':00-05:00');

test('el grupo del 4 de enero vale del 5-dic al 4-ene de Lima', () => {
  assert.equal(chat.grupoEneroActivo(lima('2026-12-04', '23:59')), false);
  assert.equal(chat.grupoEneroActivo(lima('2026-12-05', '00:00')), true);
  assert.equal(chat.grupoEneroActivo(lima('2027-01-04', '23:59')), true);
  assert.equal(chat.grupoEneroActivo(lima('2027-01-05', '00:00')), false);
});

test('durante la campaña el WhatsApp del chat suma la línea del cupo, sin tocar la primera', () => {
  const perfil = { email: 'ana@ejemplo.com', atribucion: {} };
  const dentro = decodeURIComponent(chat.enlaceWhatsApp('Quiero bajar grasa', perfil, 'PE', lima('2026-12-15')).split('&text=')[1]);
  assert.match(dentro, /^Hola, vengo de mi Ruta Tr4iner y quiero asesoría\.\nQuiero bajar grasa\nEscribo desde Perú\.\nQuiero mi cupo para el 4 de enero\.\nMi correo de la Ruta: ana@ejemplo\.com$/);
  const fuera = decodeURIComponent(chat.enlaceWhatsApp('Quiero bajar grasa', perfil, 'PE', lima('2027-01-06')).split('&text=')[1]);
  assert.doesNotMatch(fuera, /cupo/);
});
