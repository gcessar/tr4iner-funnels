/* Reserva del grupo del 4 de enero en la Ruta (5-dic-2026 al 4-ene-2027). Reemplaza al banner Black.
   Se incluye con <script src="/biblioteca/reserva.js" defer></script> en videos/ y plan/.
   - TODO lo que se ve lo manda el CRM en la sesión (`member.reserva`, `src/lib/reserva-enero.ts`):
     textos de cada fase, el aviso de las fechas de corte, los textos de cada punto y su enlace.
     `null` = fuera de fecha o ya compró → no se muestra nada.
   - Este archivo dibuja la barra de arriba y registra vistas y clics de TODOS los puntos
     (`/api/genesis/reserva`). Las páginas le piden registrar con la cola `window.TR4ReservaCola`
     (`['vista', punto]` o `['clic', punto]`), así no importa quién cargó primero; y todo enlace
     con `data-reserva-punto` cuenta su clic solo.
   - El destino es `/enero27`, que redirige al WhatsApp de Tr4iner con «Hola, quiero mi cupo para
     el 4 de enero». Se abre en otra pestaña para que la Ruta quede abierta. */
(function () {
  var LLAVE = 'tr4_reserva_vista_';

  function diaLima() { return new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10); }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function enviar(accion, punto) {
    try {
      fetch('/api/genesis/reserva', {
        method: 'POST', credentials: 'same-origin', keepalive: true,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ accion: accion, punto: punto, page: location.pathname })
      }).catch(function () {});
    } catch (e) {}
  }

  // Una vista por punto y día desde este navegador (el CRM igual descarta las repetidas).
  function registrar(accion, punto) {
    if (!window.TR4_RESERVA || !punto) return;
    if (accion === 'vista') {
      var llave = LLAVE + punto + '_' + diaLima();
      try { if (sessionStorage.getItem(llave) === '1') return; sessionStorage.setItem(llave, '1'); } catch (e) {}
    }
    enviar(accion, punto);
  }

  function vaciar() {
    var cola = window.TR4ReservaCola || [];
    window.TR4ReservaCola = [];
    cola.forEach(function (item) { registrar(item[0], item[1]); });
  }

  // Prefijo `rsvb`: la página ya usa `.rv` para animar secciones (5-dic: la barra les pintaba el fondo).
  var css = '\
.rsvb{position:sticky;top:0;z-index:120;background:#0d0b07;color:#FFFDF6;overflow:hidden;font-family:"Instrument Sans",-apple-system,sans-serif}\
.rsvb::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(245,197,24,.22) 50%,transparent 70%);transform:translateX(-100%);animation:rsvb-brillo 4.5s ease-in-out infinite;pointer-events:none}\
.rsvb::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:#F5C518;opacity:.85}\
.rsvb-in{position:relative;display:flex;align-items:center;justify-content:center;gap:14px;max-width:1120px;margin:0 auto;padding:7px 18px;min-height:42px}\
.rsvb-tag{flex:none;display:flex;align-items:center;gap:7px;font:700 11px/1 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:#F5C518}\
.rsvb-dot{width:7px;height:7px;border-radius:50%;background:#F5C518;animation:rsvb-pulso 1.6s ease-out infinite}\
.rsvb-msgs{position:relative;flex:1 1 auto;min-width:0;height:20px;max-width:560px}\
.rsvb-msg{position:absolute;inset:0;display:flex;align-items:center;font-size:14px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transform:translateY(8px);animation:rsvb-rota 9s infinite}\
.rsvb-msg b{color:#F5C518;font-weight:700}\
.rsvb-msg:nth-child(2){animation-delay:4.5s}\
.rsvb-btn{flex:none;display:inline-flex;align-items:center;gap:6px;background:#F5C518;color:#16130E;font:700 13px/1 "Instrument Sans",sans-serif;padding:9px 15px;border-radius:999px;text-decoration:none;animation:rsvb-latido 2.4s ease-in-out infinite;transition:filter .2s}\
.rsvb-btn:hover{filter:brightness(1.08)}\
@keyframes rsvb-brillo{0%,55%{transform:translateX(-100%)}100%{transform:translateX(100%)}}\
@keyframes rsvb-pulso{0%{box-shadow:0 0 0 0 #F5C518}100%{box-shadow:0 0 0 9px transparent}}\
@keyframes rsvb-latido{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}\
@keyframes rsvb-rota{0%{opacity:0;transform:translateY(8px)}6%,44%{opacity:1;transform:none}50%,100%{opacity:0;transform:translateY(-8px)}}\
@media(max-width:640px){.rsvb-in{gap:10px;padding:6px 12px;min-height:40px}.rsvb-tag span{display:none}.rsvb-msgs{height:32px}.rsvb-msg{font-size:12.5px;line-height:1.25;white-space:normal}.rsvb-btn{padding:8px 12px;font-size:12.5px}}\
@media(prefers-reduced-motion:reduce){.rsvb::before,.rsvb-dot,.rsvb-btn{animation:none}.rsvb-msg{animation:none;opacity:0}.rsvb-msg:first-child{opacity:1;transform:none}}';

  function montarBarra(r) {
    if (document.getElementById('rsvb-barra') || !r.barra) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var el = document.createElement('div');
    el.id = 'rsvb-barra'; el.className = 'rsvb'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Grupo del 4 de enero');
    el.innerHTML =
      '<div class="rsvb-in">' +
        '<div class="rsvb-tag"><i class="rsvb-dot"></i><span>Grupo de enero</span></div>' +
        '<div class="rsvb-msgs">' +
          '<div class="rsvb-msg"><b>' + esc(r.barra.gancho) + '</b></div>' +
          '<div class="rsvb-msg">' + esc(r.barra.segunda) + '</div>' +
        '</div>' +
        '<a class="rsvb-btn" href="' + esc(r.enlaces.barra) + '" target="_blank" rel="noopener" data-reserva-punto="barra">' + esc(r.barra.boton) + '</a>' +
      '</div>';
    document.body.insertBefore(el, document.body.firstChild);
    registrar('vista', 'barra');
  }

  // Todo enlace con data-reserva-punto cuenta su clic, esté donde esté.
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('[data-reserva-punto]') : null;
    if (a) registrar('clic', a.getAttribute('data-reserva-punto'));
  }, true);

  window.TR4Reserva = { registrar: registrar, vaciar: vaciar, esc: esc };

  function iniciar() {
    var prueba = window.RV_PRUEBA; // maqueta: el objeto `reserva` como lo manda el CRM, o null
    var listo = function (r) {
      window.TR4_RESERVA = r || null;
      if (r) { montarBarra(r); vaciar(); }
      try { document.dispatchEvent(new CustomEvent('tr4-reserva', { detail: window.TR4_RESERVA })); } catch (e) {}
    };
    if (prueba !== undefined) return listo(prueba);
    fetch('/api/genesis/me', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { listo(d && d.member ? d.member.reserva : null); })
      .catch(function () { listo(null); });
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
