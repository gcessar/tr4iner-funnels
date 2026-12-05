const { forward } = require('../../../lib/genesis-proxy');
// Vistas y clics de los puntos de reserva del 4 de enero en la Ruta (6-dic-2026). La persona la
// pone el CRM desde la sesión; el navegador sólo dice qué punto vio o tocó.
module.exports = async function reserva(request, response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'Método no permitido' });
  return forward(request, response, 'reserva', { method: 'POST' });
};
