// Enlaces que mandan DIRECTO a WhatsApp, sin página (4-dic-2026, pedido del usuario: «que
// /enero27 redireccione al WhatsApp de Tr4iner, con ?video= para ver en el CRM cuántos vienen de
// ese video»). Corre en el middleware: la persona sale a wa.me en el acto y, sin hacerla
// esperar (`waitUntil`), el CRM guarda el toque con el video y las UTMs en `ClicWhatsapp`
// (`/api/genesis/clic-whatsapp`, mismo secreto interno que la Ruta). Las vistas previas de
// WhatsApp/Instagram las descarta el CRM por el user-agent.
//
// Una cookie propia (`tr4_wa_id`) junta los toques del mismo navegador: así «personas» no
// cuenta dos veces a quien abre el enlace dos veces. No hay teléfono: el mensaje lo manda la
// persona y el sheet de ManyChat no guarda el texto.
//
// La página `/enero27/index.html` sigue en el repo pero el middleware la tapa: para volver a
// ella, sacar `/enero27` de `ENLACES` y del matcher.

export const ENLACES: Record<string, { whatsapp: string; mensaje: string }> = {
  "/enero27": { whatsapp: "17439014239", mensaje: "Hola, quiero mi cupo para el 4 de enero" },
};

const COOKIE = "tr4_wa_id";
const PARAMS = ["video", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];

function leerCookie(cookie: string, nombre: string): string | null {
  const m = cookie.match(new RegExp("(?:^|;\\s*)" + nombre + "=([A-Za-z0-9-]{8,64})"));
  return m ? m[1] : null;
}

type Contexto = { waitUntil?: (p: Promise<unknown>) => void } | undefined;

export function redirigirAWhatsapp(req: Request, url: URL, pagina: string, contexto: Contexto): Response {
  const enlace = ENLACES[pagina];
  const destino = "https://wa.me/" + enlace.whatsapp + "?text=" + encodeURIComponent(enlace.mensaje);
  const cookie = req.headers.get("cookie") ?? "";
  const previo = leerCookie(cookie, COOKIE);
  const visitorId = previo ?? crypto.randomUUID();

  const res = new Response(null, { status: 302, headers: { Location: destino } });
  res.headers.set("Cache-Control", "private, no-store, max-age=0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (!previo) res.headers.append("Set-Cookie", COOKIE + "=" + visitorId + "; Path=/; Max-Age=31536000; SameSite=Lax; Secure");

  const base = String(process.env.GENESIS_CRM_API_URL || "").replace(/\/$/, "");
  const secreto = process.env.GENESIS_INTERNAL_SECRET;
  // Sólo producción: los Preview no tienen el CRM de producción y un toque de prueba ensuciaría.
  if (process.env.VERCEL_ENV === "production" && base && secreto) {
    const body: Record<string, string> = { pagina, visitorId, referrer: req.headers.get("referer") || "" };
    for (const p of PARAMS) {
      const v = url.searchParams.get(p);
      if (v) body[p] = v;
    }
    const aviso = fetch(base + "/api/genesis/clic-whatsapp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-genesis-internal-secret": secreto,
        "user-agent": req.headers.get("user-agent") || "",
        "x-genesis-client-ip": (req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for") || "").split(",")[0].trim(),
        "x-genesis-client-country": req.headers.get("x-vercel-ip-country") || "",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    }).catch((e) => console.error("[enlace-whatsapp] no se pudo avisar al CRM", e));
    if (contexto?.waitUntil) contexto.waitUntil(aviso);
  }
  return res;
}
