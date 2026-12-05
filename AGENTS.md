# AGENTS.md — Contexto del repo (funnels TR4INER)

> Contexto compartido para agentes de IA (Codex **y** Claude Code — `CLAUDE.md` es un symlink a este archivo). Mantener conciso. El registro cronológico de cambios va en `BITACORA.md`.

## Qué es esto

Páginas **HTML estáticas** de los funnels de TR4INER (coaching fitness de Anthoni Montalván). Sin framework ni build step (salvo un par de generadores `.mjs` sueltos). Cada archivo es una página autónoma con su CSS/JS inline.

- **Deploy:** `.vercel/project.json` apunta al único proyecto canónico `tr4iner-funnels` (`prj_9Px…`). El duplicado `tr4iner-funnel-casos-estudio` (`prj_87…`) fue eliminado el 14-jul-2026. Dominio canónico futuro: `metodo.tr4iner.com`.
- **Repo git:** `github.com/gcessar/tr4iner-funnels`.
- **Dev local:** `.claude/launch.json` → `python3 -m http.server 4599`. Abrir `http://localhost:4599/index.html`.
- **CRM separado:** el análisis/dashboards viven en otro repo (`crm-ventas`, Next.js). Este repo es solo las páginas del funnel.

## Arquitectura acordada de funnels y dominio

Este repo contiene **tres funnels distintos**, aunque compartan estilos, `attribution.js` y el mismo proyecto de Vercel:

1. **Caso de Estudio:** adquisición y calificación. La landing principal registra nombre/email/sexo/rango de edad, muestra Flor, Dashiel, Andrea o Christian según sexo/edad y, debajo del video, **la tabla de planes** (Esencial US$77 / Premium con agenda) desde el 21-oct-2026. Antes seguía al Typeform y al tramo de Calendly.
2. **Biblioteca / Programa Cero:** lead magnet independiente para nutrir MQL. Vive completo bajo `/biblioteca/` (`registro → confirma → videos`). No confundir sus leads, webhook ni métricas con Caso de Estudio.
3. **Médicos / Guardias:** landing de adquisición independiente bajo `/medicos/`. Presenta el método adaptable a consulta, familia y guardias; su conversión principal abre Calendly bajo demanda. No mezcla opt-ins ni métricas con los otros funnels.

Decisión del 14-jul-2026: mantener ambos funnels en **un solo proyecto Vercel y un solo dominio**, con rutas claramente separadas. El dominio canónico futuro será `metodo.tr4iner.com` cuando termine la migración desde ClickFunnels. Mientras se prueba, todas las páginas deben funcionar igual bajo cualquier deployment de preview de Vercel.

Rutas objetivo del proyecto:

- `/` → redirección permanente a `/casos-de-estudio`.
- `/casos-de-estudio` → landing canónica de Caso de Estudio.
- `/casos-de-estudio-va` → registro exclusivo de Veronika. Captura nombre/email, fuerza `sexo=Mujer` y **reparte entre los tres casos según lo que la persona elige**: «subo de peso» → `/testimonio-flor-va`, «entreno y no veo cambios» → `/testimonio-rosita-va/video`, «bajo y lo recupero» → `/testimonio-andrea-va/video`.
- `/testimonio-flor` → página Flor (`registro-typeform-flor.html`).
- `/testimonio-flor-va` → variante Flor para tráfico VA (`registro-typeform-flor-va.html`).
- `/testimonio-dashiel` → página Dashiel (`registro-typeform-optimizado.html`).
- `/testimonio-andrea` → página Andrea (`testimonio-andrea/index.html`).
- `/testimonio-christian` → página Christian (`testimonio-christian/index.html`).
- `/testimonio-rosita-va` y `/testimonio-rosita-va/video` → funnel propio de Veronika con el caso de Rosita: prerregistro (nombre/email, `sexo=Mujer`) y VSL con la misma evaluación de Typeform.
- `/testimonio-andrea-va` y `/testimonio-andrea-va/video` → mismo patrón con el caso de Andrea, para las redes de Veronika. Vidalytics `QzmpW1qqYB8GFVaI`. Registro y `/video` con el diseño «Vino crema» (ver abajo).
- `/calendly-*` → agendamiento y confirmación del funnel Caso de Estudio.
- `/fit4` → VSL privada de FIT4CHALLENGE AN y compatibilidad temporal con la selección VA por UTMs. Desde el 3-nov-2026 con el diseño neumórfico de Caso de Estudio y los 19 testimonios de R2; como en `/empezar`, **GTM y Vidalytics se cargan con el primer toque o a los 5 s del `load`** (portada propia como LCP).
- `/fit4-va` → VSL FIT4 fija de Veronika, con canonical y marca de variante propios para el mapeo posterior.
- `/empezar` → VSL + tabla de planes (en producción desde el 21-oct-2026): **Plan Esencial** US$77/mes (Hotmart, Stripe de respaldo) y **Plan Premium**, cuya sesión se agenda en una hoja propia con los horarios de la API de Calendly (`api/empezar/*` → webhooks de n8n del chat). La reserva la hace la página sólo con `EMPEZAR_AGENDA_REAL=1`; sin esa llave, en producción el horario elegido se confirma en Calendly (nunca se simula una cita). Sin Typeform. **El pago lleva un código de clic** (`sck` en Hotmart, `client_reference_id` en Stripe) que la página guarda con las UTMs en el CRM (`/api/checkout/click`); la compra se une a ese código por n8n («Checkout directo /empezar → CRM»). Debajo, 19 testimonios de R2 (filtro mujeres/hombres). **GTM y Vidalytics se cargan con el primer toque o a los 5 s del `load`** (portada propia como LCP): no volver a ponerlos en el `<head>` sin medir.
- **Países a Fit4 (18-nov-2026):** a las IP de Venezuela, Cuba, Nicaragua, Honduras, Bolivia, India y toda África (`lib/paises-fit4.js`) `middleware.ts` las desvía de `/empezar` y `/empezar-va` a `/fit4` o `/fit4-va` (marcador VA), y en los 7 casos con planes deja la cookie `tr4_fit4_geo` para que `assets/planes/planes.js` cambie el WhatsApp por un botón a Fit4 (los textos de la página marcados con `data-fit4-geo` también cambian). El chat de la Ruta a esos países se les muestra pero no llama al agente: contesta siempre con la tarjeta de FIT4CHALLENGE (`respuestaFit4`, sin WhatsApp). En Preview se prueba con `?geo_pais=VE`. Una página con planes nueva se agrega también a `CASOS_CON_PLANES` y al `matcher` (`/enero27` NO: ahí todos van al WhatsApp, decisión del usuario del 3-dic-2026; desde el 4-dic ni siquiera usa `planes.js`).
- `/empezar-va` → página directa de Veronika, sin registro previo. **Desde el 17-nov-2026, diseño crema** (exporte «PAG TR4INER - VA»: entrenamiento, alimentación, acompañamiento, seguimiento, app, 10 alumnas, plan y preguntas) con el VSL «PAGINA VERO» en R2 (`empezar-va-2`, ex Vidalytics `R89mJZkJBpBr3LK6`) y **«Agendar sesión» abre Calendly** con el modal de `/calendly-va` (`funnel=VA`, `funnel_variant=empezar-va`, respaldo `EMPEZAR-VA-DIRECTO`/`EMPEZAR-VA`). Ya no monta la tabla de planes ni la sesión por WhatsApp. Antes: «Negro champán» con VSL `B7JmheiJ3cd63CsY` (queda en git y en el catálogo como `empezar-va`); hasta el 21-oct, el «FORM VA» (`niqtWgJp`).
- **Desde el 26-oct-2026 las 9 páginas con planes mandan todo a WhatsApp** (pedido del usuario): `data-modo="whatsapp"` en el contenedor `#planes` cambia las dos tarjetas por una **sesión de diagnóstico** (tres pasos + el número de WhatsApp, OBLIGATORIO antes de abrir el chat; país por zona horaria y largo por país, el mismo validador del pase). `data-funnel="AN|VA"` elige el WhatsApp de ManyChat (AN 17439014239, Veronika 15677024560); una página de AN con el marcador VA en las UTMs va al de Veronika. **Desde la Ruta** (`utm_medium=RUTA-TR4INER`) manda el lado en que se registró el miembro, no la página: la Ruta pasa `funnel=AN|VA` según el marcador VA en las UTMs de su registro, y en las páginas de Veronika no se rellenan las UTMs de respaldo (27-oct-2026; así un miembro de AN que abre a Rosita va al WhatsApp de Anthoni). El número, la página, las UTMs, `fbc/fbp` y el correo del registro del caso (si lo trae la URL) van por `sendBeacon` a `/api/genesis/diagnostico` (mismo dominio; el puente a `hub.tr4iner.com` con el secreto interno). **Quien llega desde la Ruta** (`utm_medium=RUTA-TR4INER`) con su sesión ve los 3 últimos dígitos de su número guardado (`/api/genesis/me` → `whatsappTerminaEn`) y lo confirma con el botón, o lo cambia; el número completo nunca llega al navegador. Mensaje: «Hola, vi el caso de {caso} y quiero mi sesión de diagnóstico». Sin la palabra «gratis» (pedido del usuario). En modo WhatsApp **el botón flotante no se muestra**. En `localhost` no se manda nada (sale en la consola). Quitar `data-modo` vuelve a los planes. El CRM lo cuenta en el panel «Planes» de Funnel AN/VA (`DiagnosticoContacto`). **Cierre de año, grupo del 4 de enero de 2027 (`/enero27`):** **desde el 5-dic-2026 ya no es una página: `middleware.ts` la redirige al WhatsApp de Anthoni** («Hola, quiero mi cupo para el 4 de enero») y avisa al CRM con `waitUntil` (`lib/enlace-whatsapp.ts` → `/api/genesis/clic-whatsapp`, tabla `ClicWhatsapp`) el `?video=`, las UTMs y una cookie `tr4_wa_id` por navegador; sólo en producción (`VERCEL_ENV`). Lo que sigue describe la página, que queda en el repo tapada por el middleware (para volver: sacar `/enero27` de `ENLACES` y del matcher). Desde el **4-dic-2026 NO pide el número** (pedido del usuario: máximo CRO en el celular). Un solo botón «Quiero mi cupo», repetido arriba, en una barra fija abajo (sólo celular, cuando el de arriba ya pasó y el final no se ve), dentro del visor de cada testimonio y al cierre: enlaces reales a `wa.me` con «Hola, quiero mi cupo para el 4 de enero» (funcionan sin JavaScript). `assets/enero27/enero27.js` los pasa al WhatsApp de Veronika con la misma regla del marcador VA de `planes.js` (copia; si cambia una, cambiar la otra) y arma los 19 testimonios con los estilos de `planes.css` (cargado sin bloquear). **La medición es el clic saliente de GA4** (medición mejorada: `linkUrl` dice el WhatsApp y `linkId` el botón: `cta-hero`, `cta-barra`, `cta-visor`, `cta-final`); por eso GTM carga apenas el navegador queda libre (≤1 s) y no a los 5 s como en las demás páginas. Ya no hay `DiagnosticoContacto` ni seguimiento por persona hasta la compra. Arriba, el video horizontal de testimonios del inicio de tr4iner.com (`wp-inicio`); abajo, 4 preguntas frecuentes cerradas.
- **Páginas con planes (desde el 21-oct-2026):** `/empezar`, los cuatro casos de Anthoni y los tres de Veronika (`/empezar-va` los tuvo del 21-oct al 17-nov; ahora agenda por Calendly). Todas montan `assets/planes/`; `/empezar` también desde el 26-oct (antes tenía una copia inline, que quedó en git). Cada una tiene un código corto (`data-slug`: `flor`, `dashiel`, `andrea`, `christian`, `florva`, `rositava`, `andreava`, `empezarva`) que encabeza el código de clic y la marca de Calendly (`flor-org-…`). El mismo listado vive en `lib/empezar-agenda.js`, en `PAGINAS_PLANES` del CRM y en el filtro del flujo n8n «Checkout directo»: **una página nueva se agrega en los cuatro**. El Premium dice «Planes desde US$400». Desde el 22-oct tienen el botón flotante de WhatsApp (`assets/whatsapp/flotante.js`, «¿Tienes alguna duda? Escríbenos»): AN al 17439014239 y Veronika al 15677024560.
- `/biblioteca/`, `/biblioteca/confirma/`, `/biblioteca/videos/` → funnel Programa Cero. **Desde el 15-oct-2026 `/biblioteca/videos/` es la Ruta Tr4iner** (módulos por días y por calendario, rutina, videos de R2, chat del equipo); su catálogo lo sirve el CRM (`genesis-preview-catalog.json`). **El chat del equipo (`lib/ruta-chat*.js`) desde el 26-oct-2026 no vende ni da precios:** califica a la persona y le agenda la sesión de diagnóstico por la API de Calendly; el servidor bloquea cualquier monto y el botón del Plan Esencial. **Desde el 3-nov-2026 (setteo firme, análisis del 2-nov: 39 agendas → 2 compras):** habla de «coach de TR4INER»; nunca presenta la sesión como «gratis» (el servidor saca la frase y las respuestas rápidas «Sesión gratis»/«Quiero empezar»); antes de los horarios hacía un filtro escrito con el servicio y su inversión (reemplazado el 6-nov, ver abajo); quien recién llega sin ver nada va primero a su Paso 1; quien pide contratar elige sesión o WhatsApp (el de Anthoni o el de Veronika según el marcador VA de las UTMs del registro, `ladoDe`). **Desde el 6-nov-2026 no dice ningún monto en ningún país** (pedido del usuario: «sin decir precios»; ya no existe `PRECIO_DESDE` y el `mercado` no llega al agente, que el 4-nov le escribió «En latam…» a una persona). **La primera vez que alguien va a ver horarios, el servidor pone el aviso fijo de la sesión** (`AVISO_SESION`: no tiene costo, 30 a 40 minutos, diagnóstico claro, es el primer paso para empezar, acompañamientos de 3 meses como mínimo y ninguno mensual, la inversión exacta en la sesión, y si deciden en pareja pueden conectarse los dos), venga por donde venga; del mensaje del agente queda una sola línea que una su caso con la sesión (`puenteDelAgente`). Queda leído en el eco (`aviso`) y en la memoria del CRM (`avisoEnHistorial`). Antes de ofrecer la sesión, el agente pregunta si quiere empezar estos días o avanzar con su Ruta; a quien no puede pagar hasta dentro de semanas no le da horarios. El servidor saca las muletillas del arranque (`sinMuletilla`: «Tiene sentido», «Perfecto», «Te entiendo»…) y le pasa al agente las preguntas que ya hizo (`preguntasHechas`) para que no las repita. **Desde la noche del 6-nov, camino comercial por persona** (`caminoPara`, calibrado con las compras de 22.792 miembros del 15-oct al 6-nov): `prioridad` (mercado alto + test de macros o 2+ lecciones: 9,8% de compra entre quienes usaron el chat), `alto_nuevo`, `calificado` (resto + avance; desde la decisión del usuario de esa noche, la sesión es sólo para EE. UU. y Europa y `calificado` también va a WhatsApp), `nutrir` (resto sin avance: el agente la lleva a sus lecciones, al test y a la rutina; sin sesión) y `whatsapp` (Cuba y Venezuela); el servidor cambia por WhatsApp los horarios que el agente pida para quien no va a sesión. En Cuba y Venezuela, por la IP de Vercel, el botón del chat no se muestra (`/api/genesis/chat/disponible`; la bisagra queda con su WhatsApp) y un mensaje que igual llegue va a WhatsApp sin pasar por el agente. El aviso dice que agendar es para quien tiene la intención de inscribirse al programa, que es pagado, y que la sesión profundiza en la metodología para decidir con información; si vuelve a preguntar por el costo, el agente lo sabe (`notaDelTurno`) y el servidor no deja repetir la misma respuesta (`MENSAJE_COSTO_OTRA_VEZ`). El agente usa lo que sabe de su caso sin recitarle datos. Todo se revisa en el CRM, GENESIS → Chats (país, camino, avance en la Ruta y si se le mostró y abrió WhatsApp). El WhatsApp se valida con el código de país (`validarWhatsapp`: sin el 0 de larga distancia, `+0…` inválido, números inventados con una respuesta en broma). `OFERTA_VIGENTE` está en `null`: el agente no menciona cupos ni descuentos hasta que alguien cargue uno real. **Lecciones (3-nov-2026):** la meta sigue siendo la sesión o el WhatsApp y la duda de una lección es la puerta (cada respuesta sobre un video termina llevando al coach). El agente ve en cada turno el índice de su Ruta (`TU RUTA`: una línea por lección de su sexo, con si la vio) y, sólo cuando pregunta por una lección o repregunta, el texto literal del audio de la versión que ve (`LECCIÓN QUE CONSULTA`); responde con eso y lleva la duda a su caso. Detección y versiones en `lib/ruta-chat-temario.js`; las transcripciones, en `api/_ruta/transcripciones.json` (dentro de `api/` porque Vercel no sirve esa carpeta como estático: `lib/` es público). Se rehacen con `scripts/transcribir-lecciones.py` (Whisper en local, reanudable) cada vez que se sube una lección a R2; las líneas del índice (`RESUMEN`) se escriben a mano. **Botón del chat, diseño B (3-nov-2026, elegido por el usuario sobre la maqueta del 2-nov):** la foto de Anthoni (`/assets/team/anthoni-montalvan.png`) sobre su círculo amarillo con aro negro, punto verde de «en línea» y un saludo simple del «Equipo de Anthoni» a los 6 s, una vez por día (`tr4_ruta_chat_saludo` en el navegador) y nunca encima de un video, formulario o recorrido; la cabecera del chat dice «Equipo de Anthoni · En línea». Los miembros de Veronika (marcador VA en las UTMs del registro, `registroEsVA` → opción `lado` del chat) ven su foto (`/assets/va/vero-chat-192.webp`, recorte de su foto de estudio en la cara, 4 KB) y «Equipo de Veronika». Lectura (3-nov): cada mensaje del equipo va en un globo, una línea = un párrafo y la pregunta del final en negrita; el prompt pide variar el arranque, el nombre (cada 3-4 mensajes) y los emojis (🙌 sólo en el saludo). `chat_abierto` lleva `origen` (`boton` · `saludo` · `bisagra`) y `diseno: 'B'`; el evento `chat_saludo` todavía no está en la lista de eventos del CRM. Pruebas: `node --test tests/*.test.cjs`. **Reserva del grupo del 4 de enero (5-dic-2026 al 4-ene-2027; adelantado del 6 al publicarse, pedido del usuario; reemplaza al banner Black, cuyo archivo se borró):** `biblioteca/reserva.js` (cargado en `videos/` y `plan/`) dibuja la barra de arriba y registra vistas y clics de los 8 puntos en `POST /api/genesis/reserva` (proxy al CRM), por la cola `window.TR4ReservaCola` o con `data-reserva-punto` en el enlace. Todo lo que se ve lo manda el CRM en `member.reserva` (`src/lib/reserva-enero.ts` del CRM: fases, aviso de las fechas de corte, textos y enlaces a `/enero27` con `utm_content` = el punto); `null` fuera de fecha o si ya compró, y si la sesión falla no se muestra nada. Puntos en la Ruta: barra, tarjeta del siguiente paso a quien terminó (`VER_CASOS`), aviso debajo de «Ver tus siguientes pasos» (sólo en las fechas de corte), llamado de las lecciones que iban a `/empezar` (el clic sigue mandando `ruta_cta_whatsapp` con `destino=/enero27`), paso bloqueado por fecha, «Sesión completada» de la rutina (`rutina.js`) y resultado del test de macros (`plan/`). En el chat: saludo propio (`opts.saludo`), el clic a WhatsApp cuenta como punto `chat` (`opts.alAbrirWhatsapp`), el WhatsApp suma «Quiero mi cupo para el 4 de enero.» después del caso y del país, y el agente tiene una oferta vigente real (`GRUPO_ENERO` en `lib/ruta-chat.js`, apagado el 5-ene). Para retirarlo después del 4-ene: quitar las dos etiquetas `<script src="/biblioteca/reserva.js">` (el CRM ya deja de mandar `member.reserva`). **Banner Black Tr4iner (15-nov-2026, promoción temporal):** `biblioteca/black-banner.js`, cargado en `biblioteca/videos/` y `biblioteca/plan/`; botón al WhatsApp `17439014239` con «Hola, quiero el descuento BLACK» o «…BLACK TR4INER» (50/50 al azar, fijo por navegador, decisión del usuario); sin precios; se oculta si `/api/genesis/me` trae `member.yaCompro`. Para retirarlo, borrar las dos etiquetas `<script>`. **Test A/B por rondas (19 al 30-nov-2026):** todo lo que se ve (texto, color negro/amarillo/rojo, diseño barra/cuenta regresiva/tarjeta flotante abajo, botón) lo manda el CRM en `member.black` junto con la ronda y la versión del miembro; las rondas, versiones y ganadores viven en el CRM (`src/lib/black-banner.ts`), este archivo sólo dibuja. `null` = no se muestra (ya compró o pasó el 30/11). El banner espera la sesión antes de dibujarse y registra una vista y un clic por persona, ronda y día en `POST /api/genesis/black` (proxy al CRM, manda `ronda`). Sin `black` en la sesión (CRM viejo) o sin sesión, muestra el texto de respaldo sin registrar. La tarjeta flotante va abajo a la izquierda (a la derecha está el botón del chat) con × que la oculta en esa visita; en la cuenta regresiva la segunda línea es «Termina en …». En celular el texto puede ir en dos renglones para que ninguna versión se corte. Resultados: CRM, GENESIS → Banners.
- `/medicos/` → landing de Guardias para médicos; CTA principal abre la asesoría de Calendly.
- `/10platospg` → **desde el 16-oct-2026, venta directa** del recetario «100 Recetas: desayunos fáciles» (US$5) con el checkout de Hotmart incrustado (Checkout Elements, oferta `bb7gui87`, producto `E100595140F`). Ya no registra leads; `/10platospg-regd`, `-h` y `-m` son del lead magnet viejo de 10 platos. No emite `Purchase`: lo manda el CRM.
- `/pase/{código}` → página del **pase de referidos** de cada cliente (`pase/index.html` por rewrite). Nombre de quien invita + botón «Escribir por WhatsApp» que **pide el WhatsApp del invitado (obligatorio)** y abre un chat con Martin con «Hola Martin, vengo de parte de {nombre y apellido}» (desde el 26-oct-2026; antes, Calendly incrustado). El número va a `hub.tr4iner.com/api/pase/contacto` por `sendBeacon` y el CRM crea el lead de Martin y cruza la compra por ese teléfono. «Continuar» es un `<a href=wa.me>` real, no un `location.href` (en iPhone abre la app directo). Sin GTM ni píxel; mide con beacons propios al CRM (`hub.tr4iner.com/api/pase/*`). `noindex`. Detalle en `docs/pases-referidos.md` del CRM.

Las versiones `clickfunnels.html`, generadores `build-clickfunnels.mjs` y archivos `*-clickfunnels*` son compatibilidad temporal. **No son las versiones canónicas ni deben incluirse al decidir rutas o validar el funnel Vercel**, salvo pedido explícito.

## Mapa de archivos

| Archivo | Función |
|---|---|
| `index-fuerza.html` | **Landing viva de Caso de Estudio** (`/casos-de-estudio`, vía rewrite): la ve todo el tráfico desde que el test de hero cerró en empate (29-sep). Titular «Mira cómo alguien como tú transformó su cuerpo». Captura nombre/email/sexo/rango de edad + UTMs y redirige al caso. Sin instrumental de variante hasta el próximo test. |
| `middleware.ts` | Split 50/50 en el edge para el test de formulario de `/medicos` (cookie `ab_med`). La ruta `/casos-de-estudio` salió del matcher al cerrar el test de hero. Rewrite (nunca redirect), cookies de 180 días, sólo tráfico pago. `package.json` existe sólo para poder importar `@vercel/edge`. |
| `index-metodo.html`, `index-salud.html`, `index.html` | Retadores y controles de tests anteriores (MET del test de hero, B y control original), **desplegados sin ruta** para poder revertir cambiando una línea. No editarlos salvo rollback. |
| `casos-de-estudio-va/index.html` | Registro de Veronika. No pregunta sexo: envía `Mujer` y UTMs VA de respaldo. **Desde el 25-sep no tiene carrusel**: los tres perfiles son la única forma de elegir caso y el perfil decide el destino (Flor va a su página de registro; Rosita y Andrea a su `/video`). Si nadie elige, sigue saliendo Flor. Diseño «Vino crema» (ver abajo). |
| `registro-typeform-optimizado.html`, `registro-typeform-flor.html` | Versiones canónicas editoriales (antes variante A) de Dashiel y Flor. |
| `testimonio-andrea/index.html`, `testimonio-christian/index.html` | Casos para el rango `mas-35`, con la misma estructura y Typeform que Flor y Dashiel. |
| `assets/casos-optin/` | Cuatro comparativas en WebP 240/480px; fila fija hasta 899px y carrusel nativo desde 900px. |
| `registro-typeform-flor-va.html` | Página Flor específica para tráfico VA; ruta pública `/testimonio-flor-va`. **Desde el 25-sep tiene copy y diseño propios** («Vino crema»), ya no el de Flor normal: lo decidió el usuario al pasar el diseño nuevo. Conserva el video VA y el formulario que aparece a los 3 s. |
| `testimonio-rosita-va/index.html`, `testimonio-rosita-va/video/index.html` | Funnel VA de Rosita: prerregistro + VSL con Typeform. Prerregistro y `/video` con el diseño «Vino crema» y CSS inline: ninguna de las dos carga ya `assets/rosita-va/rosita-theme.css`. |
| `testimonio-andrea-va/index.html`, `testimonio-andrea-va/video/index.html` | **Funnel VA de Andrea** para las redes de Veronika. Mismo recorrido que Rosita (registro → video + evaluación). Diseño «Vino crema»; CSS y JS inline en cada página. |
| `assets/andrea-va/` | Portada del VSL de Andrea en WebP 760/1280 px y el JPG de `og:image`. Salió de un fotograma del propio video. |
| `assets/casos-va/` | Las tres comparativas antes/después que usaba el carrusel de `/casos-de-estudio-va` (sin carrusel desde el 25-sep). Desde el 27-oct la de Rosita se usa en el módulo de casos de la Ruta; las otras dos se dejan por si se revierte. No son las mismas fotos que `assets/casos-optin/`. |
| `registro-typeform-optimizado-B.html`, `registro-typeform-flor-B.html` | Versiones anteriores archivadas como B; no son las rutas públicas actuales. |
| `calendly-an-optimizado.html`, `calendly-va/index.html`, `calendly-confirma/index.html` | Páginas canónicas editoriales de agendamiento y confirmación. |
| `calendly-an-optimizado-B.html`, `calendly-va/index-B.html`, `calendly-confirma/index-B.html` | Versiones visuales anteriores archivadas como B. |
| `biblioteca/` | Videoteca / recursos. `biblioteca/videos/` es la **Ruta Tr4iner** en producción desde el 15-oct-2026 (`index.html`, `rutina.js`, `assets/ruta-chat.js`); el preview del equipo (`work/ruta-hombres-preview`) se cierra con la clave del equipo en `middleware.ts`. |
| `medicos/index.html` | Landing completa de **Médicos / Guardias** (`/medicos/`), con relato de 24 horas y Calendly diferido. |
| `medicos/formulario-visible.html` | **Retador `INL`** del test de formulario: idéntico a `medicos/index.html` salvo que en el celular el formulario queda a la vista en vez de vivir en un modal. `noindex`; se sirve por rewrite bajo `/medicos`. |
| `fit4challenge-video-clickfunnels.html` | Página del challenge Fit4. |
| `fit4/index.html`, `fit4-va/index.html` | VSL FIT4 públicas de Anthoni/compatibilidad y Veronika. La ruta VA siempre carga su video y eventos propios. |
| `empezar-va/index.html` | **Página directa de Veronika** (`/empezar-va`, por directorio + `cleanUrls`). Desde el 17-nov-2026, el exporte crema de Claude Design casi tal cual (clases `s0…sd6`, bloque móvil `.vm` y de escritorio `.vd`, Inter + Lora 700 + íconos Phosphor recortados); imágenes y fuentes en `assets/empezar-va/`. VSL de R2, Calendly en modal y testimonios de R2 en visor. `noindex`. |
| `assets/vsl/` | **Reproductor de los 15 VSL** (`vsl.js` + `vsl.css`, nov-2026), en reemplazo de Vidalytics. Videos en R2 (`video.mediatr4iner.com/vsl/{nombre}--{id}/play_720p|480p|360p.mp4`, `thumbnail.jpg` y el 1080p bajado de Vidalytics como `original`); catálogo `VIDEOS` dentro de `vsl.js`. Arranca en silencio con el cartel de cada video («CLIC AQUÍ PARA ESCUCHAR»; al tocarlo vuelve al inicio con sonido), sólo botón de play y menú de velocidad, sin tiempo ni barra para adelantar, y la línea de progreso en *rapid engagement* (`ln(1+9p)/ln(10)`). Mide `vsl_sonido`, `vsl_progreso` (25/50/75/95) y `vsl_completo` en el dataLayer. Uso: `<div data-tr4vsl="flor"></div>` o `TR4VSL.montar(el, 'flor')` para los diferidos (`/empezar`, `/fit4`). Los MP4 de 1080p quedan también en `~/Documents/Ruta Tr4iner/vidalytics-originales/`. |
| `assets/planes/` | **Tabla de planes compartida** (`planes.js` + `planes.css`). Desde el 26-oct-2026, con `data-modo="whatsapp"`, la sesión de diagnóstico por WhatsApp (ver «Páginas con planes» arriba). tarjetas Esencial/Premium, hoja de agenda con los horarios de Calendly y los 19 testimonios de R2. La página pone `<… id="planes" class="tr4p" data-slug data-ruta data-tema data-testimonios>`; opcionales `data-cabecera="no"` y `data-utm-source`/`data-utm-campaign` de respaldo. Temas `neu` (Caso de Estudio), `vino` (VA) y `champan`. Misma lógica de pago y agenda que `/empezar`: un cambio ahí va en los dos lados. |
| `assets/empezar/` | Portada del VSL de `/empezar`, favicon y portadas WebP (240/360 px) de los 19 testimonios de R2. Caché `immutable` de un año (`vercel.json`): nunca reemplazar un archivo con el mismo nombre. |
| `assets/va/` | Imagen del caso y tema compartido de Veronika. Usa Montserrat 900/300; no publicar los archivos Mont DEMO. |
| `assets/medicos/` | Posters responsive del hero de Guardias; el futuro video debe conservarlos como fallback y LCP. |
| `attribution.js` | **TR4Track** canónico: captura reusable de atribución (UTMs + `?video=<id>` de YouTube), persiste el video en `localStorage` como first-touch. Nombre neutro para evitar bloqueadores. |
| `track.js` | Copia de compatibilidad antigua; no enlazar desde páginas nuevas porque algunos bloqueadores la interceptan. |
| `BITACORA.md` | Changelog del funnel (registrar cada cambio con impacto en KPIs). |

### Diseño «Vino crema» de Veronika (25-sep-2026)

Aplica a `/casos-de-estudio-va`, `/testimonio-flor-va` y a registro y `/video` de Rosita y Andrea. Los dos registros no venían en el exporte: se armaron con las mismas piezas (encabezado de las VSL, botón y campos de la landing) y conservan su ventana de registro —la portada y el botón la abren—. Salió de un exporte de **Claude Design** (HTML empaquetado con React y una plantilla `{{ }}`), que se tradujo a HTML estático: **no copiar el exporte tal cual**, porque trae un Typeform que no es el de producción (`01M3CN3A…`) y su «enviar» es una demo.

- **Lora** 400/700 self-hosteada y variable (`assets/fonts/lora-normal-latin*.woff2`, un archivo por subconjunto cubre los dos pesos). Cero pedidos a Google Fonts.
- Crema `#FDF6F0`, tinta `#000000`, **vino `#7C2D3C`** en frases destacadas, botones y filete superior de las tarjetas; gris `#6B6B6B` para rótulos.
- Avatar del pie: `assets/va/vero-avatar-92.webp` (fondo gris, 92 px para mostrarse a 46). `vero-perfil-footer.webp` sigue en uso en Calendly y otras páginas.
- **La lógica no cambió**: los scripts de captura, envío a n8n y al CRM, ruteo, video y Typeform se copiaron byte a byte de las versiones anteriores. Sólo se quitó el carrusel de la landing y la animación propia de Andrea (la reemplaza la del diseño).
- Los marcos del formulario conservan los pisos de alto de producción (560 px; 590/640 en Flor), no los 520 del diseño: con menos, Typeform tapa el botón de continuar.

Las antiguas variantes `-A` fueron promovidas a los nombres canónicos el 14-jul-2026. El sufijo `-B` identifica las páginas anteriores archivadas. Cuando se implemente el A/B test real, documentar nuevamente la asignación y no cambiar las rutas públicas.

En agendamiento, AN usa el video `calendly-an` y VA `calendly-va` (antes Vidalytics `w0UY0FRGIQo11cXX` y `2s1vpHRi_hOARyIm`). En `/calendly-confirma/`, `hasVaUtm()` reconoce `funnel=VA`, `funnel_variant` VA o cualquier valor `utm_*` con `-VA-`; en esos casos carga `calendly-confirma-va` (antes `Mb4FA69mwzRO27Er`), y en cualquier otro `calendly-confirma-an` (antes `eSFGvAyB_NIHVP9e`). No romper esta selección al cambiar diseño o rutas.

## Sistema tipográfico canónico

La Biblioteca mantiene **Fraunces** para títulos editoriales, **Instrument Sans** para lectura e interfaz y **JetBrains Mono** para etiquetas, metadatos y estados. Base recomendada: cuerpo `17px/1.55`, display Fraunces `560` con `opsz 100`, cursiva `500`, y metadata Mono `10.5px/500` con tracking amplio. No introducir otra familia o variante de URL sin una decisión visual explícita.

Caso de Estudio tiene una decisión visual propia aprobada: fuentes locales **Stack Sans Headline** para titulares, **Lexend** para lectura, botones y opciones, y **JetBrains Mono** para etiquetas. En el opt-in Mono se limita a `.lbl`. En los cuatro testimonios, `.dek` y `.cta-subtitle` comparten familia/peso/tamaño/interlineado; la etiqueta centrada lleva resaltador amarillo. Se retiraron los mastheads, títulos grandes con nombres, rayas del copy y líneas decorativas señaladas por el usuario. No restaurarlos al copiar una página antigua.

## SEO y GEO obligatorios

- Toda página nueva o rediseñada debe salir con una decisión explícita de indexación y una revisión SEO/GEO; no se deja para después del deploy.
- Las páginas indexables necesitan como mínimo título y descripción únicos, canonical, metadatos sociales, jerarquía semántica, contenido rastreable que responda la intención, entidades claras y JSON-LD pertinente.
- GEO exige respuestas directas y citables, autoría/marca identificable, datos verificables y estructura fácil de interpretar por buscadores y asistentes de IA.
- Los pasos operativos o delgados del funnel (confirmaciones, descargas y agendamiento) deben usar `noindex`; optimizar no significa indexar basura.
- Al migrar el dominio, revisar canonicals, `robots.txt`, `sitemap.xml`, redirects y ausencia de URLs de preview antes de publicar.

## Modelo de atribución (crítico)

1. El tráfico entra a `index-fuerza.html` mediante `/casos-de-estudio` con UTMs en la URL (orgánico `-AN-`: YouTube/TikTok/Face/IG; o `utm_source=MetaAds`).
2. La landing captura los UTMs (`utmData`) y el `?video=`.
3. `getCase()` y `buildRedirectUrl()` eligen un destino del mismo origen por **sexo y rango de edad**:
   - `18-25` o `26-35`: `Mujer` → `/testimonio-flor`; `Hombre` → `/testimonio-dashiel`.
   - `mas-35`: `Mujer` → `/testimonio-andrea`; `Hombre` → `/testimonio-christian`.
   - Conservan la query entrante y actualizan `first_name`, `email`, `sexo`, `rango_edad`, `video` y todos los UTMs.
4. Se mantienen dos envíos con `keepalive`: webhook n8n `casos-estudio` (Brevo/Sheet) y copia directa `TR4Track.saveOptIn()` al CRM `/api/optin`. El **Google Sheet `LEADS`** sigue siendo `1Tdf7SP70_05h1K7ZtqdH8uWVatob3KSzAXRstyqGfz0`, tab gid 783595842. No confundir este registro con la aplicación completa de Typeform que alimenta el pipeline.

Decisión del 8-sep-2026: `rango_edad` viaja en la URL, en ambos payloads del opt-in y en `data-tf-hidden` de los cuatro casos. **No se cambia el Typeform externo ni se salta su pregunta de edad**, que conserva el rechazo de menores. Los rangos de ambos formularios aún difieren; el usuario pospone su alineación y no requiere mapear edad en Brevo/Sheet. El transporte al atributo no prueba que Typeform haya declarado/publicado ese parámetro ni que lo almacene. Revisar con datos antes de modificarlo.

Desde el 21-oct-2026 los casos muestran la tabla de planes (`assets/planes/`) en vez del Typeform live `01KHA5RZHGV02HW971F4227939` (formulario `CGxeptJu`), que siguen usando sólo las páginas archivadas. Videos (en R2 con `assets/vsl/` desde nov-2026; los IDs son los de la cuenta Vidalytics `IoH8SL8U`, que quedan anotados en el `info.json` de cada carpeta): Flor `sYxbpUd09oZRWy21`, Dashiel `Vk1OyDQZVxfAOUVI`, Andrea `7cbPQZs876r6l9Ae`, Christian `5gVwwJPsJNtuN4EU`. Flor VA conserva su video y ruta independientes. Las rutas VA de Veronika llevan los suyos: Rosita `RymSJVDkKpFH17Z7` y Andrea VA `QzmpW1qqYB8GFVaI`; hasta el 21-oct montaban el mismo formulario `CGxeptJu` con el SDK (`tf.createWidget`). Los cuatro testimonios mantienen `noindex, nofollow` y canonical propio.

### Regla de navegación y atribución

- Durante previews, redirects y CTAs deben construirse con `window.location.origin` o rutas relativas; nunca hardcodear el dominio de producción. Así el recorrido permanece dentro del mismo deployment de Vercel.
- En producción, el mismo código resolverá automáticamente sobre `https://metodo.tr4iner.com`.
- **Cada salto entre páginas debe reenviar todos los parámetros de atribución presentes**, no una lista parcial: cualquier `utm_*`, `video`, `fbclid`, `gclid`, `fbc_id`, `h_ad_id` y futuros identificadores equivalentes.
- También se preservan los datos funcionales necesarios (`first_name`, `name`, `email`, `sexo`, `rango_edad` y parámetros de Calendly). El email debe llegar con `@` literal cuando el siguiente sistema lo necesite.
- Antes de publicar, probar la cadena completa con UTMs sintéticas y verificar la URL en cada salto.
- **Hay UNA sola definición de «tráfico VA» y vale para todo el repo:** `utm_campaign` igual a `TR4INER-VA` o `CASOS-VA`, o `funnel=VA`, o `funnel_variant` con `VA` como token, o **cualquier `utm_*` con `VA` delimitado por `-` o `_`** (marcador anclado `/(^|[-_])VA($|[-_])/i`, que no se dispara con `NAVA-2026` ni `VARIANTE-A`). La aplican `/redirectfit4`, `/fit4`, `/fit4challenge-b`, `/gracias-fit4-challenge`, `404.html`, las dos salidas del Typeform (`/redirectionutmstr4iner` y `/redirectionutmstr4iner2`) y `/calendly-confirma/` —esta última **dos veces**: el `hasVaUtm()` del video y el script del `<head>` que marca `va-context` para la tipografía; si divergen, sale el video de Veronika con la tipografía de Anthoni—. Al agregar una superficie nueva, copiar el mismo marcador; no inventar una variante.
- **Typeform sólo reenvía las cinco UTMs a su salida**: `funnel` y `funnel_variant` no llegan al puente. Por eso los enlaces de Veronika **tienen que llevar `VA` como token en alguna UTM** (`utm_campaign=TR4INER-VA`, `utm_source=YOUTUBE-VA-descripcion`, …). Una campaña tipo `VERONIKA-2026`, sin el marcador, cae del lado de AN. Las landings VA rellenan `CASOS-VA` cuando el enlace llega sin campaña.
- **La Ruta marca su cruce a los casos y a `/empezar` con `utm_medium=RUTA-TR4INER`** (`urlCaso()` en `biblioteca/videos/index.html`; desde el 23-oct el llamado debajo del video, que antes abría WhatsApp, lleva a `/empezar`). Los cuatro testimonios son los del funnel Caso de Estudio, y el medium es la única marca que Typeform deja llegar al CRM, a Calendly y a AGENDAS sin pisar la campaña ni el source del miembro. No usar ese medium en otra superficie. El CRM tiene que tratarlo como cruce (`isGenesisRelay`, junto con el `GENESIS` de los anuncios); al 15-oct todavía sólo reconoce `GENESIS`.

### Incidente resuelto — bug de UTMs (13-jul-2026)
`buildRedirectUrl()` **no reenviaba los UTMs** a las páginas flor/dashiel (solo nombre/email/sexo). Del 11 al 13-jul los leads del sheet `LEADS` quedaron sin UTMs. **Ya corregido** (el loop de `utmData` en `buildRedirectUrl`). Regularización de los datos históricos (Clarity + GA4): ver detalle en `BITACORA.md`. Al tocar la lógica de redirect, **verificar siempre que los UTMs sigan viajando a testimonio-flor/dashiel**.

## A/B testing de la landing

**Test de HERO** (`ce_hero_202609`, ventana 11→20-sep): **CERRADO el 29-sep: empate, se queda
`RES`.** Opt-in 20,7% contra 19,9% (MET −4,1%, p = 0,37); el intervalo descarta que MET mejore
más de un 5%. Detalle en las entradas del 29-sep de `BITACORA.md`. El reparto se apagó ese
mismo día: todo el tráfico ve RES, y se quitaron el evento de exposición y el `variant` del
opt-in para que la cookie vieja no marque registros.

| Brazo | Archivo | Promesa |
|---|---|---|
| `RES` (control) | `index-fuerza.html` | el RESULTADO: «Mira cómo alguien como tú transformó su cuerpo.» |
| `MET` (retador) | `index-metodo.html` | el MÉTODO: «Mira qué hizo, mes a mes, alguien que empezó como tú.» |

Usó la cookie `ab_hero` y el evento `ce_hero_exposure_res|met`: no reusarlos. El cierre se
estiró una vez, el 16-sep, por volumen. **Mientras corre cualquier test: no tocar campañas de
Meta, ni las páginas del funnel, ni el KPI declarado.**

**Protocolo vigente desde el 10-sep — decisión en 7 días, tres niveles:**

| Rol | Métrica | Umbral | Cuándo |
|---|---|---|---|
| **Decide** | opt-in rate | p < 0,05 | D+7 |
| **Guardarraíl** | Typeform / exposiciones | no cae más de 20% | D+7 |
| **Decide si grita** | agendas por 1.000 exposiciones | un brazo dobla al otro | D+7 |
| **Ratificación** | venta por exposición del ganador | si cae, se revierte | D+90 post-publicación |

A D+7 hay 3.010 exposiciones por brazo: el opt-in detecta un 14% relativo y el Typeform un
26%. Las **agendas (14 casos/brazo) sólo deciden si un brazo dobla al otro**: con dos
versiones idénticas, que cualquiera de los dos brazos saque un 30% más aparece por azar la
mitad de las veces, y que doble al otro, el 9% (corregido el 29-sep: el 4,7% que figuraba era
de un brazo concreto). Las **ventas (8 casos) no alcanzan ni así** — la venta por exposición es
0,259% y detectar un 30% pediría 179 días. Por eso las ventas ratifican
después de publicar en vez de decidir durante el test.

**Dentro de un test no se usa first ni last touch:** la asignación al brazo es aleatoria en la
landing y rige intención de tratar. Last-touch sacaría gente del experimento y rompería la
aleatorización.

Corolario de Fase 0: como sólo se detectan efectos ≥14%, **un cambio que no pueda mover tanto
no se testea** — se publica directo o se propone algo más grande.

Criterio completo en la entrada del 10-sep de `BITACORA.md`; método en lenguaje llano en
[`docs/protocolo-ab.md`](docs/protocolo-ab.md).

**Al 24-sep-2026 CORRE además el test de FORMULARIO en `/medicos`** (`med_form_202609`), sólo
tráfico pago y en el mismo `middleware.ts` (Vercel admite uno solo por proyecto):

| Brazo | Archivo | En el celular |
|---|---|---|
| `MOD` (control) | `medicos/index.html` | el formulario vive en un modal que abre el play falso |
| `INL` (retador) | `medicos/formulario-visible.html` | el formulario está a la vista, debajo de la foto |

Cookie `ab_med`, evento `med_form_exposure_mod|inl`. Es independiente del test de hero: cada
uno lee sólo su cookie. **Mientras corre: tocar SIEMPRE las dos páginas de médicos** (son
idénticas salvo el bloque «Brazo INL» del CSS y `setupInlineRegistration` del JS). Los
retadores de hook de la campaña MEDICOS sí se pueden apagar a las 72 h: el reparto es por
visitante y los dos brazos ven la misma mezcla. Criterio en `BITACORA.md`, entrada del 24-sep.

**Test de PRECIO del Premium en `/empezar`** (`emp_precio_202610`): **CERRADO el 22-oct-2026
sin haberse encendido.** El usuario eligió `VIS`: el Premium dice «Planes desde US$400» en las
nueve páginas con planes. Se quitaron el reparto de `middleware.ts` y el código del brazo de
`/empezar`; la cookie `ab_emp` y las etiquetas `OCU`/`VIS` no se reusan.

`index-salud.html` (B) e `index.html` (control original) quedan desplegados **sin ruta**:
revertir es cambiar una línea, no restaurar archivos.

Los dos tests anteriores se cortaron por decisión de negocio antes de alcanzar significancia.
Ver `BITACORA.md` (11, 15, 17 y 22-ago) y
[`docs/ab-casos-de-estudio.md`](docs/ab-casos-de-estudio.md) para la mecánica del split, y
[`docs/protocolo-ab.md`](docs/protocolo-ab.md) para el método en lenguaje llano.

Lo que hay que respetar al montar el próximo (definir etiquetas nuevas para las versiones que se comparen):

- **Rewrite, no redirect.** Con redirect se pierden las UTMs, aparece un salto extra y Meta
  ve una redirección que le ensucia el tracking.
- **Etiqueta de variante nueva, no sólo cookie nueva.** El test 2 estrenó cookie (`ab_ce` →
  `ab_copy`) pero reusó el nombre «B», y eso volvió **ilegible el día del cruce**: los
  opt-ins del 17-ago previos al deploy llevan `variant=B` del test viejo. Incluyendo el 17
  ganaba B; excluyéndolo ganaba C. Para C vs D: cookie nueva **y** etiquetas nuevas.
- **Aislar una variable.** El test 1 comparó paquetes enteros (estructura + formulario +
  peso + copy) y su resultado no se puede adjudicar a ninguna parte. El test 2 sí aisló el
  titular: los dos archivos diferían en 15 bytes.
- **El KPI que decide NO es el CPL ni el volumen de registros**, y el opt-in por sí solo
  tampoco alcanzó: en el test 2 quedó empatado mientras toda la diferencia aparecía abajo
  (agendas por 1.000 exposiciones, 10,06 contra 15,33). Declarar el KPI antes de ver datos,
  y **no cambiarlo después** — ya se hizo una vez, en D+3 del test 1.
- **Denominador:** usuarios/sesiones que contienen el evento de exposición, nunca `eventCount`.

**Para leer un test, la fuente es el CRM, no el sheet.** `/api/optin` guarda `variant` como
columna de la tabla `OptIn` (Neon); el sheet `LEADS` **no tiene esa columna** y nunca sirve.
El teléfono, que la landing no pide, sale del `hidden` de Typeform y es el único puente hacia
las agendas de WhatsApp — sin él se subcuenta más de la mitad. Script de lectura:
`crm-ventas/scripts/ab-copy-variant-embudo.ts`.

## Videos en Cloudflare R2 (regla del usuario, 13-oct-2026)

Todo video que se suba a R2 (`video.mediatr4iner.com`) y se muestre en **cualquier** proyecto de TR4INER: **ningún usuario lo puede descargar ni hacer clic derecho sobre él.**

- Sin `controls` del navegador (traen «Descargar» y «Guardar video como»). El reproductor de referencia es `.lv` / `nativePlayer()` de `biblioteca/videos/index.html`: el diseño de los videos de la rutina (play negro con triángulo y anillo amarillos, barra amarilla) y **la única opción de menú es la velocidad**.
- Siempre `controlslist="nodownload noremoteplayback"`, `disablepictureinpicture`, `disableremoteplayback`, y `preventDefault()` en `contextmenu` y `dragstart`.
- Eso saca toda forma visible de descargar, pero la URL del MP4 se puede copiar desde las herramientas del navegador. La regla WAF del dominio y la decisión sobre URLs firmadas están en `BITACORA.md`.
- Se sube con `crm-ventas/scripts/subir-videos-r2.mjs`, en carpetas legibles (`--prefijo`, `--nombre`), nunca arrastrando archivos al panel de Cloudflare.

## Convenciones

- **Comentarios:** el **porqué**, en español rioplatense.
- **Commits:** convencional (`feat(scope):`, `fix(scope):`, `docs`, `chore`).
- **No crear archivos `.md`/README** salvo que el usuario lo pida (excepción: entradas en `BITACORA.md`).
- **Al cambiar algo con impacto en conversión/atribución:** dejar entrada en `BITACORA.md` (hay TEMPLATE al final del archivo).
- **`data-tf-hidden` va CRUDO — nunca `encodeURIComponent`.** Typeform no decodifica lo que lee
  de ese atributo: guarda el texto tal cual y recién lo encodea al armar la URL de su iframe.
  Encodear del lado nuestro dejaba la campaña guardada como `%5BTR4INER%5D%20%5BCE%5D…` dentro
  del Typeform, y ese literal seguía viaje al redirect, a **Calendly**, al sheet AGENDAS y al
  `custom_data` del CAPI de Meta — donde ya no hay forma de arreglarlo. Lo único que rompe el
  formato del atributo es la coma (es el separador) y se escapa con `\,`. Helpers en
  `attribution.js`: `hiddenFieldValue()` y `decodeUtmValue()`. Ver la entrada del 2026-08-30.

## Método de trabajo Codex + Claude Code

### Reglas duras (23-jul-2026)

- **`main` es la Production Branch de Vercel: cada push a `main` publica.** Ningún agente trabaja directamente sobre `main`.
- **Rama por tarea, no por agente:** `work/<tarea>` (ej. `work/biblioteca-home`). Codex y Claude se turnan sobre la *misma* rama. Una rama por agente es lo que produjo las 9 ramas huérfanas de julio, donde ya no se sabía cuál era producción.
- **Turnos estrictos.** Ambos agentes pueden apuntar al mismo working tree; dos escrituras simultáneas corrompen el estado. Para paralelismo real, uno de los dos usa su propio `git worktree`.
- **Nunca cerrar sesión con commits importantes solo en local.** GitHub sincroniza el código, `BITACORA.md` sincroniza el contexto, los chats no sincronizan nada. Push al terminar cada turno, siempre.
- **Prohibido promover un Preview a Producción sin integrar `main` en el mismo movimiento.** Deja Vercel por delante de GitHub y el repo deja de describir lo publicado.
- **Borrado de ramas/worktrees:** solo tras verificar con Git que están absorbidas (`git branch --merged main`). Nunca por inferencia.

### Ciclo de una tarea

1. Abrir turno: `git fetch --prune`, revisar `git status`, últimos commits y la entrada más reciente de `BITACORA.md`.
2. Trabajar en `work/<tarea>` con commits pequeños y reversibles.
3. Cerrar turno: entrada en `BITACORA.md` + `git push`.
4. GitHub genera el Preview de la rama. **El usuario aprueba.**
5. Integrar en `main` → el push publica Producción.
6. Confirmar Vercel `Ready` + ID del deployment. Recién entonces borrar la rama.

### Fuentes oficiales

| Elemento | Fuente |
|---|---|
| Código publicado | `main` en GitHub |
| Trabajo en curso | rama `work/*` subida a GitHub |
| Instrucciones compartidas | `AGENTS.md` (`CLAUDE.md` es symlink) |
| Historial funcional | `BITACORA.md` |
| Estado de publicación | Vercel + ID del deployment |
| Chats de agentes | **no son fuente oficial** |

### Higiene general

- No desplegar desde un working tree sucio. Primero rama descriptiva, verificación y commits lógicos; después Preview y recién entonces producción.
- Un commit debe representar una responsabilidad reversible. No mezclar páginas del funnel, scripts offline, backups n8n y cambios del CRM en el mismo commit.
- Antes de continuar trabajo de otro agente: leer `git status`, los últimos commits, `AGENTS.md` y la entrada más reciente de `BITACORA.md`. No rehacer lo ya validado.
- El handoff se registra con rama + commit + pendientes en `BITACORA.md`. `CLAUDE.md` es symlink de este archivo para evitar dos contextos divergentes.
- Integración CRM activa al 15-jul-2026: repo hermano `crm-ventas`, rama `codex/biblioteca-pipeline-hardening`, commit `d28172e`. Falta staging Vercel/Neon y deploy; no tocar el workflow nuevo de n8n porque lo revisa el usuario.
