/*
  /enero27 sin formulario (4-dic-2026, pedido del usuario: máximo CRO en el celular).

  Tres cosas:
  1. Los botones `[data-wa]` (arriba, barra fija y cierre) son enlaces reales a wa.me con el
     WhatsApp de Anthoni en el HTML. Si la visita trae el marcador VA, acá se cambian al de
     Veronika. Es la misma regla que `assets/planes/planes.js` (esTraficoVA y la Ruta): si
     cambia allá, cambiarla acá.
  2. La barra fija de abajo en el celular: aparece cuando el botón de arriba sale de la
     pantalla y se esconde cuando se ve el del cierre (nunca dos botones a la vista).
  3. Los 19 testimonios en video, con el marcado y los estilos de planes.css. Copia de la
     parte de testimonios de planes.js: aquel script arma además la tarjeta del número, que
     esta página ya no tiene.

  Medición: el clic al WhatsApp lo registra GA4 solo (clic saliente de la medición mejorada:
  `linkUrl` = a qué WhatsApp, `linkId` = cuál de los tres botones). El evento del dataLayer
  (`enero27_whatsapp_click`) queda para cuando GTM lo reenvíe; hoy GTM no reenvía eventos
  propios a GA4 (ver CLAUDE.md del CRM, panel Fit4).
*/
(function () {
  var WHATSAPP = { AN: "17439014239", VA: "15677024560" };
  var MENSAJE = "Hola, quiero mi cupo para el 4 de enero";
  var R2 = "https://video.mediatr4iner.com/";

  window.dataLayer = window.dataLayer || [];
  function medir(evento, extra) {
    var datos = { event: evento, planes_pagina: "enero27" };
    Object.keys(extra || {}).forEach(function (clave) { datos[clave] = extra[clave]; });
    window.dataLayer.push(datos);
  }

  // ── 1. A qué WhatsApp ─────────────────────────────────────────
  var tr4 = window.TR4Track || {};
  var params = tr4.getCanonicalParams ? tr4.getCanonicalParams() : new URLSearchParams(window.location.search);
  var limpiar = tr4.decodeUtmValue || function (valor) { return valor == null ? "" : String(valor); };
  var atrib = {};
  params.forEach(function (valor, clave) { if (valor) atrib[clave] = limpiar(valor); });
  if (tr4.getAttribution) {
    var guardada = tr4.getAttribution();
    Object.keys(guardada).forEach(function (clave) { if (!(clave in atrib) && guardada[clave]) atrib[clave] = guardada[clave]; });
  }
  function esTraficoVA(a) {
    var marcador = /(^|[-_])VA($|[-_])/i;
    var campana = String(a.utm_campaign || "").toUpperCase();
    if (campana === "TR4INER-VA" || campana === "CASOS-VA") return true;
    if (String(a.funnel || "").toUpperCase() === "VA") return true;
    if (marcador.test(String(a.funnel_variant || ""))) return true;
    return Object.keys(a).some(function (clave) { return clave.indexOf("utm_") === 0 && marcador.test(String(a[clave])); });
  }
  // Desde la Ruta manda el lado en que se registró el miembro (`funnel=AN|VA`), como en planes.js.
  var desdeRuta = String(atrib.utm_medium || "").toUpperCase() === "RUTA-TR4INER";
  var destino = desdeRuta
    ? (String(atrib.funnel || "").toUpperCase() !== "AN" && esTraficoVA(atrib) ? "VA" : "AN")
    : (esTraficoVA(atrib) ? "VA" : "AN");
  var enlace = "https://wa.me/" + WHATSAPP[destino] + "?text=" + encodeURIComponent(MENSAJE);

  function prepararBoton(boton) {
    boton.href = enlace;
    boton.addEventListener("click", function () {
      medir("enero27_whatsapp_click", { enero27_boton: boton.id || "cta", enero27_funnel: destino });
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-wa]"), prepararBoton);

  // ── 2. Barra fija del celular ─────────────────────────────────
  var arriba = document.getElementById("cta-hero");
  var final = document.getElementById("cta-final");
  if (arriba && "IntersectionObserver" in window) {
    var barra = document.createElement("div");
    barra.className = "barra";
    barra.innerHTML =
      '<a class="cta" id="cta-barra" data-wa rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>Quiero mi cupo</a>';
    document.body.appendChild(barra);
    prepararBoton(barra.firstChild);

    var celular = window.matchMedia("(max-width: 759px)");
    var arribaSeVe = true;
    var finalSeVe = false;
    function actualizar() {
      var mostrar = celular.matches && !arribaSeVe && !finalSeVe;
      barra.classList.toggle("visible", mostrar);
      barra.setAttribute("aria-hidden", String(!mostrar));
      barra.firstChild.tabIndex = mostrar ? 0 : -1;
      // Lugar al final de la página para que la barra no tape el pie.
      document.documentElement.style.setProperty("--barra", celular.matches ? "80px" : "0px");
    }
    new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.target === arriba) arribaSeVe = entrada.isIntersecting || entrada.boundingClientRect.top > 0;
      });
      actualizar();
    }).observe(arriba);
    if (final) {
      new IntersectionObserver(function (entradas) {
        finalSeVe = entradas[0].isIntersecting;
        actualizar();
      }).observe(final);
    }
    if (celular.addEventListener) celular.addEventListener("change", actualizar);
    actualizar();
  }

  // ── 3. Testimonios (copia de planes.js) ───────────────────────
  var raiz = document.getElementById("testimonios");
  if (!raiz) return;
  var CASOS = [
    ["mujer", "ana-briones-856509800", "ana-briones", "Ana Briones", "Perú", "Enfermera de UCI y madre de dos: perdió 13 kg sin pasar hambre ni dejar su vida."],
    ["hombre", "same-leon-925219212", "same-leon", "Same Leon", "Chile", "Pasó de 89 a 69 kg y del 30% al 20% de grasa en 12 meses, sin dietas extremas."],
    ["mujer", "flor-zevallos-925596958", "flor-zevallos", "Flor Zevallos", "29 años", "Pasó de 78 a 56 kg, con pérdida de grasa en todo el cuerpo."],
    ["hombre", "alejandro-sorto-1053581216", "alejandro-sorto", "Alejandro Sorto", "30 años", "Nunca había entrenado y pasó de 115 a 87 kg, bajando grasa en todo el cuerpo."],
    ["mujer", "guadalupe-eligio-925245130", "guadalupe-eligio", "Guadalupe Eligio", "EE. UU.", "A los 48 perdió 10 kg empezando desde cero, sin saber qué era un macro."],
    ["hombre", "daniel-alarcon-925218766", "daniel-alarcon", "Daniel Alarcón", "México", "Perdió 11 kg y llegó al 17% de grasa en 6 meses, con un plan a su medida."],
    ["mujer", "victoria-sifuentes-925245461", "victoria-sifuentes", "Victoria Sifuentes", "Perú", "Llegó por salud tras un cuadro de estrés y bajó 10 kg entrenando desde casa."],
    ["hombre", "mauricio-custode-1053581311", "mauricio-custode", "Mauricio Custode", "42 años", "Pasó de 107 a 80 kg, con menos grasa en la zona media y brazos y hombros firmes."],
    ["mujer", "josefa-damian-925245204", "josefa-damian", "Josefa Damian", "EE. UU.", "A sus 46 años perdió 11 kg y recuperó su autoestima."],
    ["hombre", "anzonny-malave-925218713", "anzonny-malave", "Anzonny Malave", "Chile", "Bajó del 26% al 18% de grasa en 6 meses, sin comida desabrida."],
    ["mujer", "edith-jimenez-1053581383", "edith-jimenez", "Edith Jimenez", "45 años", "Pasó de 73 a 59 kg, con brazos tonificados y menos grasa abdominal."],
    ["hombre", "dashiell-ezequiel-925218792", "dashiell-ezequiel", "Dashiell Ezequiel", "Perú", "Bajó del 32% al 22% de grasa viviendo solo y sin dejar los dulces."],
    ["mujer", "leticia-pereira-856835613", "leticia-pereira", "Leticia Pereira", "EE. UU.", "Perdió 10 kg y definió el abdomen que otras dietas nunca le dieron."],
    ["hombre", "jhonatan-coronado-1053507277", "jhonatan-coronado", "Jhonatan Coronado", "25 años", "Pasó de 87 a 76 kg y ganó músculo en brazos, hombros y piernas, con el abdomen marcado."],
    ["mujer", "martha-munguia-1053507164", "martha-munguia", "Martha Munguia", "51 años", "Su cuerpo no cambiaba: pasó de 55 a 47 kg, con menos grasa abdominal y piernas más firmes."],
    ["hombre", "fernando-pena-856846588", "fernando-pena", "Fernando Peña", "Perú", "A sus 57 años bajó 7 kg y 5 puntos de grasa."],
    ["mujer", "irene-salom-925245166", "irene-salom", "Irene Salom", "EE. UU.", "Entrenó desde casa y comió lo mismo que su familia, sin platos aparte."],
    ["hombre", "kevin-de-la-cruz-1053507210", "kevin-de-la-cruz", "Kevin De la Cruz", "29 años", "Pasó de 67 a 59 kg, con brazos y hombros definidos y el abdomen marcado."],
    ["mujer", "elisa-linares-1053506420", "elisa-linares", "Elisa Linares", "36 años", "Se sentía débil: con casi el mismo peso (de 53 a 54 kg) tonificó brazos, piernas y abdomen."]
  ];
  var PLAY = '<span class="caso-play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13l11-6.5z"/></svg></span>';
  function htmlCaso(c) {
    var img = "/assets/empezar/testimonios/" + c[2];
    return '<button class="caso" type="button" data-sexo="' + c[0] + '" data-carpeta="testimonios/' + c[1] + '/">' +
      '<span class="caso-marco"><img src="' + img + '-240.webp" srcset="' + img + '-240.webp 240w, ' + img + '.webp 360w" sizes="(min-width: 760px) 200px, 42vw" width="360" height="640" loading="lazy" decoding="async" alt="Antes y después de ' + c[3] + '" />' + PLAY + '</span>' +
      '<span class="caso-nombre">' + c[3] + '</span><span class="caso-meta">' + c[4] + '</span><span class="caso-texto">' + c[5] + '</span></button>';
  }
  function htmlFiltro(clave, texto) {
    return '<button class="filtro" type="button" role="tab" aria-selected="' + (clave === "todos") + '" data-filtro="' + clave + '">' + texto + '</button>';
  }
  raiz.innerHTML =
    '<div class="casos" id="casos" aria-labelledby="casos-title">' +
      '<div class="casos-head"><div>' +
        '<p class="kicker">Casos reales</p>' +
        '<h2 class="casos-titulo" id="casos-title">Personas como tú que <em>ya empezaron.</em></h2>' +
        '<p class="dek">Toca una historia para verla. Son clientes de TR4INER contando su proceso.</p>' +
      '</div><div class="flechas">' +
        '<button type="button" id="casos-antes" aria-label="Testimonios anteriores">‹</button>' +
        '<button type="button" id="casos-despues" aria-label="Más testimonios">›</button>' +
      '</div></div>' +
      '<div class="filtros" role="tablist" aria-label="Filtrar testimonios">' +
        htmlFiltro("todos", "Todos") + htmlFiltro("mujer", "Mujeres") + htmlFiltro("hombre", "Hombres") +
      '</div>' +
      '<div class="casos-fila" id="casos-fila">' + CASOS.map(htmlCaso).join("") + '</div>' +
    '</div>';

  var capas = document.createElement("div");
  capas.className = "tr4p tr4p-capas";
  capas.setAttribute("data-tema", "neu");
  capas.innerHTML =
    '<div class="visor" id="visor" role="dialog" aria-modal="true" aria-labelledby="visor-pie" hidden>' +
      '<div class="visor-caja"><div class="visor-video" id="visor-video"></div><p class="visor-pie" id="visor-pie"></p>' +
        '<a class="cta visor-cta" id="cta-visor" data-wa rel="noopener"><svg aria-hidden="true"><use href="#i-wa"/></svg>Yo también quiero empezar</a>' +
      '</div>' +
      '<button class="visor-cerrar" type="button" id="visor-cerrar" aria-label="Cerrar video">×</button>' +
    '</div>';
  document.body.appendChild(capas);
  prepararBoton(document.getElementById("cta-visor"));

  var fila = document.getElementById("casos-fila");
  var casos = fila.querySelectorAll(".caso");
  var visor = document.getElementById("visor");
  var visorVideo = document.getElementById("visor-video");
  var reproductor = null;
  var casoAbierto = null;

  // El reproductor se pide cuando la sección se acerca: así el play sale dentro del mismo
  // toque (iPhone no deja arrancar con sonido si el video se monta después de una espera).
  function cargarReproductor(alListo) {
    if (window.TR4Video) { if (alListo) alListo(); return; }
    var script = document.getElementById("tr4-video-js");
    if (!script) {
      script = document.createElement("script");
      script.id = "tr4-video-js";
      script.src = "/assets/tr4-video/tr4-video.js?v=20261013";
      document.body.appendChild(script);
    }
    if (alListo) script.addEventListener("load", alListo, { once: true });
  }
  if ("IntersectionObserver" in window) {
    var cerca = new IntersectionObserver(function (entradas) {
      if (!entradas[0].isIntersecting) return;
      cerca.disconnect();
      cargarReproductor();
    }, { rootMargin: "600px 0px" });
    cerca.observe(document.getElementById("casos"));
  } else {
    cargarReproductor();
  }

  function calidad() {
    var c = navigator.connection || {};
    if (c.saveData || /^(slow-)?2g$/.test(c.effectiveType || "")) return "play_360p.mp4";
    if (c.effectiveType === "3g") return "play_480p.mp4";
    return "play_720p.mp4";
  }

  // Si R2 rechaza el video (pedido sin el origen de la página), el mismo testimonio en Vimeo.
  function respaldoVimeo() {
    var id = casoAbierto && (/-(\d+)\/$/.exec(casoAbierto.getAttribute("data-carpeta")) || [])[1];
    if (!id || visor.hidden) return false;
    var en = Math.floor(reproductor ? reproductor.getCurrentTime() : 0);
    if (reproductor) { reproductor.destruir(); reproductor = null; }
    var marco = document.createElement("iframe");
    marco.title = "Video testimonio";
    marco.allow = "autoplay; fullscreen";
    marco.src = "https://player.vimeo.com/video/" + id + "?autoplay=1" + (en ? "#t=" + en + "s" : "");
    visorVideo.innerHTML = "";
    visorVideo.appendChild(marco);
    medir("testimonio_respaldo_vimeo", { testimonio_vimeo_id: id });
    return true;
  }

  function abrirCaso(caso) {
    if (!window.TR4Video) { cargarReproductor(function () { abrirCaso(caso); }); return; }
    casoAbierto = caso;
    var nombre = caso.querySelector(".caso-nombre").textContent;
    var pie = document.getElementById("visor-pie");
    pie.innerHTML = "<b></b> · ";
    pie.firstChild.textContent = nombre;
    pie.appendChild(document.createTextNode(caso.querySelector(".caso-meta").textContent));
    visor.hidden = false;
    document.documentElement.classList.add("tr4p-bloqueo");
    reproductor = window.TR4Video.montar(visorVideo, {
      base: R2 + caso.getAttribute("data-carpeta"),
      archivo: calidad(),
      poster: caso.querySelector("img").currentSrc || caso.querySelector("img").src,
      titulo: "Testimonio de " + nombre,
      alError: respaldoVimeo
    });
    medir("planes_testimonio_play", { testimonio: caso.getAttribute("data-carpeta").split("/")[1] });
    document.getElementById("visor-cerrar").focus({ preventScroll: true });
  }

  function cerrarCaso() {
    if (visor.hidden) return;
    if (reproductor) { reproductor.destruir(); reproductor = null; }
    visorVideo.innerHTML = "";
    visor.hidden = true;
    document.documentElement.classList.remove("tr4p-bloqueo");
    if (casoAbierto) casoAbierto.focus({ preventScroll: true });
    casoAbierto = null;
  }

  // Al ir a WhatsApp desde el visor se cierra el video: si no, sigue sonando detrás.
  document.getElementById("cta-visor").addEventListener("click", cerrarCaso);

  Array.prototype.forEach.call(casos, function (caso) {
    caso.addEventListener("click", function () { abrirCaso(caso); });
  });
  document.getElementById("visor-cerrar").addEventListener("click", cerrarCaso);
  visor.addEventListener("click", function (evento) { if (evento.target === visor) cerrarCaso(); });
  document.addEventListener("keydown", function (evento) { if (evento.key === "Escape") cerrarCaso(); });

  Array.prototype.forEach.call(raiz.querySelectorAll(".filtro"), function (boton) {
    boton.addEventListener("click", function () {
      var elegido = boton.getAttribute("data-filtro");
      Array.prototype.forEach.call(raiz.querySelectorAll(".filtro"), function (otro) {
        otro.setAttribute("aria-selected", String(otro === boton));
      });
      Array.prototype.forEach.call(casos, function (caso) {
        caso.hidden = elegido !== "todos" && caso.getAttribute("data-sexo") !== elegido;
      });
      fila.scrollLeft = 0;
      medir("planes_testimonios_filtro", { filtro: elegido });
    });
  });
  function desplazar(direccion) {
    fila.scrollBy({ left: direccion * Math.max(220, fila.clientWidth * 0.8), behavior: "smooth" });
  }
  document.getElementById("casos-antes").addEventListener("click", function () { desplazar(-1); });
  document.getElementById("casos-despues").addEventListener("click", function () { desplazar(1); });
})();
