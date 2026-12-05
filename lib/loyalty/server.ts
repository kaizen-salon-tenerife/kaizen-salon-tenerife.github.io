import { db, operator, seal, unseal, type CalendarConfig } from "../google-calendar/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;
type CardRow = { id: string; client_id: string; token_hash: string; token_ciphertext: string; cycle: number; created_at: string };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store, private", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" } });
export async function loyaltyTokenHash(token: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))), b => b.toString(16).padStart(2, "0")).join("");
}
function newToken() { return Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join(""); }
async function payload(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Error("Solicitud no válida.");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Solicitud no válida.");
  const chunks: Uint8Array[] = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    size += value.length; if (size > 4096) { await reader.cancel(); throw new Error("Solicitud demasiado grande."); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const value = JSON.parse(new TextDecoder().decode(bytes));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Solicitud no válida.");
  return value as Record<string, unknown>;
}
async function staffCard(env: CalendarConfig, clientId: string, origin: string) {
  const card = (await db<CardRow[]>(env, `loyalty_cards?client_id=eq.${clientId}&select=*`))[0];
  if (!card) return { card: null };
  const [view, stamps, redemptions, visits] = await Promise.all([
    db(env, "rpc/loyalty_customer_card", "POST", { p_token_hash: card.token_hash }),
    db<Array<{ appointment_id: string | null; cycle: number; created_at: string; service_name: string }>>(env, `loyalty_stamps?card_id=eq.${card.id}&select=appointment_id,cycle,created_at,service_name&order=created_at.desc`),
    db(env, `loyalty_redemptions?card_id=eq.${card.id}&select=cycle,reward,created_at&order=created_at.desc`),
    db<Array<{id:string;completed_at:string|null;ends_at:string}>>(env, `appointments?client_id=eq.${clientId}&status=eq.completed&select=id,completed_at,ends_at`),
  ]);
  const token = await unseal(card.token_ciphertext, env);
  return { card: view, stamps, redemptions, eligibleAppointmentIds: visits.filter(visit => new Date(visit.completed_at ?? visit.ends_at).getTime() >= new Date(card.created_at).getTime() && !stamps.some(stamp => stamp.appointment_id === visit.id)).map(visit => visit.id), link: `${origin}/mi-tarjeta#t=${token}` };
}
export async function loyaltyRoute(request: Request, env: CalendarConfig): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (request.headers.get("origin") !== url.origin) return json({ error: "Solicitud no válida." }, 403);
  if (!env.SUPABASE_SECRET_KEY) return json({ error: "Las tarjetas no están disponibles en este momento." }, 503);
  try {
    const input = await payload(request);
    if (url.pathname === "/api/loyalty/card") {
      if (typeof input.token !== "string" || !TOKEN.test(input.token)) return json({ error: "El enlace de la tarjeta no es válido. Pídele a Nurme que te lo reenvíe." }, 404);
      const activate = input.action === "activate";
      const firstName = typeof input.firstName === "string" ? input.firstName.trim().replace(/\s+/g, " ") : "";
      const lastName = typeof input.lastName === "string" ? input.lastName.trim().replace(/\s+/g, " ") : "";
      if (activate && (firstName.length < 2 || firstName.length > 60 || lastName.length < 2 || lastName.length > 100)) return json({ error: "Escribe tu nombre y apellidos completos." }, 400);
      const card = await db(env, "rpc/loyalty_customer_card", "POST", {
        p_token_hash: await loyaltyTokenHash(input.token), ...(activate ? { p_first_name: firstName, p_last_name: lastName } : {}),
      });
      return card ? json({ card }) : json({ error: "No encontramos esta tarjeta. Pídele a Nurme un nuevo enlace." }, 404);
    }
    if (url.pathname !== "/api/loyalty/staff") return json({ error: "No encontrado." }, 404);
    const staff = await operator(request, env);
    if (!staff) return json({ error: "Sesión no válida." }, 401);
    if (typeof input.clientId !== "string" || !UUID.test(input.clientId)) return json({ error: "Clienta no válida." }, 400);
    const action = input.action;
    if (!["view", "invite", "stamp", "redeem"].includes(String(action))) return json({ error: "Acción no válida." }, 400);
    const clientId = input.clientId;
    const existing = (await db<CardRow[]>(env, `loyalty_cards?client_id=eq.${clientId}&select=*`))[0];
    if (action === "view") return json(await staffCard(env, clientId, url.origin));
    if (action === "invite" && existing) return json(await staffCard(env, clientId, url.origin));
    if (action === "invite" && input.confirmService !== true) return json({ error: "Confirma que ya se ha realizado el servicio del primer sello." }, 400);
    if ((action === "stamp" || input.appointmentId) && (typeof input.appointmentId !== "string" || !UUID.test(input.appointmentId))) return json({ error: "Selecciona una cita realizada." }, 400);
    if (action === "redeem" && (typeof input.reward !== "string" || input.reward.trim().length < 3 || input.reward.trim().length > 200 || !Number.isInteger(input.cycle))) return json({ error: "Indica el servicio de regalo que se ha entregado." }, 400);
    const token = action === "invite" ? newToken() : null;
    // Staff identity comes from the verified session, never from browser input.
    const response = await fetch("https://gwndpaeebjtoowuzkywz.supabase.co/rest/v1/rpc/loyalty_staff_action", {
      method: "POST", headers: { apikey: env.SUPABASE_SECRET_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_client_id: clientId, p_staff_id: staff.id, p_action: action,
        ...(token ? { p_token_hash: await loyaltyTokenHash(token), p_token_ciphertext: await seal(token, env) } : {}),
        p_appointment_id: input.appointmentId ?? null, p_reward: input.reward ?? null, p_cycle: input.cycle ?? null }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      const result = await response.json() as { message?: string };
      const message = result.message ?? "";
      const known = ["Solo se pueden sellar", "El primer sello requiere", "Elige una cita", "Canjea primero", "La tarjeta todavía", "La tarjeta ha cambiado", "Invita primero", "La clienta está bloqueada", "Clienta no encontrada"];
      return json({ error: known.some(prefix => message.startsWith(prefix)) ? message : "No se ha podido guardar el cambio. Vuelve a abrir la tarjeta e inténtalo de nuevo." }, 409);
    }
    return json(await staffCard(env, clientId, url.origin));
  } catch {
    // Never log a private link, customer payload, token, or service credentials.
    return json({ error: "No se ha podido abrir la tarjeta. Inténtalo de nuevo." }, 503);
  }
}
