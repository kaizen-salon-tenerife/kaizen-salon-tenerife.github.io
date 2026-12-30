import { db, token, unseal, SALON_EMAIL, senderAddress, type CalendarConfig } from "../google-calendar/server";
import { validCustomerEmail } from "../customer-email";

const ORIGIN = "https://mb-beauty.leonforge.workers.dev";
type Snapshot = { name: string; reference: string; services: string; startsAt: string; endsAt: string };
type Kind = "confirmed" | "reminder" | "modified" | "cancelled";
type Job = { id: string; booking_id: string; revision: number; kind: Kind; snapshot: Snapshot; claim_id: string; attempts: number };
type Subscription = { email: string; unsubscribe_token: string; disabled_at: string | null; revision: number };
const escape = (v: string) => v.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]!);
const b64 = (v: string) => btoa(String.fromCharCode(...new TextEncoder().encode(v)));

export function customerEmailContent(kind: Kind, a: Snapshot, unsubscribeToken: string) {
  const titles = { confirmed: "Tu cita está confirmada", reminder: "Te recordamos tu cita", modified: "Tu cita se ha modificado", cancelled: "Tu cita ha sido cancelada" };
  const messages = {
    confirmed: "Gracias por reservar en MB Nurme Beauty. Estos son los detalles de tu cita:",
    reminder: "Tu cita en MB Nurme Beauty se acerca. Te esperamos con ilusión:",
    modified: "Hemos actualizado tu reserva. Guarda los nuevos detalles de tu cita:",
    cancelled: "Tu cita ha sido cancelada y el horario ha quedado libre. Estos eran sus detalles:",
  };
  // Database timestamps are Canary wall-clock values; no UTC/browser conversion.
  const date = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(a.startsAt.slice(0,10) + "T12:00:00Z"));
  const fields = [["Nombre", a.name], ["Referencia", a.reference], ["Servicios", a.services], ["Fecha", date], ["Hora de Canarias", a.startsAt.slice(11,16) + "–" + a.endsAt.slice(11,16) + " h"], ["Dirección", "C. María Luisa, 5, 38108 La Laguna, Taco, Santa Cruz de Tenerife, España."]];
  const title = titles[kind];
  const color = kind === "cancelled" ? "#9d3037" : kind === "modified" ? "#32724f" : "#342c25";
  const manageUrl = ORIGIN + "/mi-cita";
  const unsubscribeUrl = ORIGIN + "/avisos-cita#" + unsubscribeToken;
  const footer = "Puedes cambiar o cancelar tu cita hasta 6 horas antes con tu referencia y el teléfono usado al reservar. Si necesitas ayuda, contacta con Nurme en el +34 652 43 00 72.";
  const text = `${title} · MB Nurme Beauty\n\nHola, ${a.name}. ${messages[kind]}\n\n${fields.map(([k,v])=>`${k}: ${v}`).join("\n")}\n\nGestionar mi cita: ${manageUrl}\n\n${footer}\n\nGracias por confiar en MB Nurme Beauty.\n\nDesactivar los correos de esta reserva: ${unsubscribeUrl}`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:24px 12px;background:#f7f3eb;color:#28231f;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #e6d8c7;border-radius:16px"><tr><td style="padding:28px 24px;background:${color};color:#fff;border-radius:16px 16px 0 0"><p style="margin:0 0 12px;font-size:13px;letter-spacing:1px">MB NURME BEAUTY</p><h1 style="margin:0;font-size:26px;font-weight:normal">${title}</h1></td></tr><tr><td style="padding:24px"><p style="margin:0 0 24px;line-height:1.6">Hola, ${escape(a.name)}.<br>${messages[kind]}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${fields.map(([k,v])=>`<tr><td style="padding:12px 0;border-bottom:1px solid #eee6dc"><div style="font-size:12px;color:#786552;margin-bottom:6px">${k}</div><div style="font-size:17px;line-height:1.5;overflow-wrap:anywhere">${escape(v)}</div></td></tr>`).join("")}</table><p style="margin:28px 0"><a href="${manageUrl}" style="display:inline-block;padding:16px 24px;background:${color};border-radius:8px;color:#fff;text-decoration:none;font-weight:bold">${kind === "cancelled" ? "Consultar mi reserva" : "Cambiar o cancelar mi cita"}</a></p><p style="font-size:14px;line-height:1.7">${footer}</p><p style="line-height:1.6">Gracias por confiar en MB Nurme Beauty.</p></td></tr><tr><td style="padding:18px 24px;border-top:1px solid #eee6dc;font-size:12px;line-height:1.6;color:#786552">Has solicitado avisos por correo para esta reserva. No son mensajes publicitarios.<br><a href="${unsubscribeUrl}" style="color:#74604e">Desactivar los correos de esta reserva</a></td></tr></table></td></tr></table></body></html>`;
  return { title: title + " · MB Nurme Beauty", text, html };
}

export function customerEmailRaw(email: string, kind: Kind, snapshot: Snapshot, unsubscribeToken: string, id: string, from=SALON_EMAIL) {
  if (!validCustomerEmail(email) || !/^[a-f0-9]{64}$/.test(unsubscribeToken) || !/^[a-f0-9-]{36}$/i.test(id)) throw new Error("Invalid customer email envelope");
  const content = customerEmailContent(kind, snapshot, unsubscribeToken);
  const boundary = "mb-customer-" + crypto.randomUUID();
  const encoded = (v: string) => b64(v).match(/.{1,76}/g)!.join("\r\n");
  return b64([
    `From: MB Nurme Beauty <${from}>`, `To: ${email}`, `Reply-To: ${from}`,
    `Subject: =?UTF-8?B?${b64(content.title)}?=`, `Message-ID: <mb-customer-${id}@mb-beauty.leonforge.workers.dev>`,
    "MIME-Version: 1.0", `Content-Type: multipart/alternative; boundary="${boundary}"`, "",
    `--${boundary}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", encoded(content.text),
    `--${boundary}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", encoded(content.html), `--${boundary}--`, "",
  ].join("\r\n")).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
}

export async function deliverCustomerEmails(env: CalendarConfig) {
  if (!env.SUPABASE_SECRET_KEY) return;
  const jobs = await db<Job[]>(env, "rpc/claim_customer_email_jobs", "POST", {});
  if (!jobs.length) return;
  const settings = (await db<Array<{email_address?:string; email_enabled: boolean; email_refresh_token: string | null}>>(env,"owner_alert_settings?id=eq.nurme&select=email_address,email_enabled,email_refresh_token"))[0];
  // Small, bounded batch. Each message has its own recipient; never CC/BCC clients.
  await Promise.allSettled(jobs.map(async job => {
    let started = false;
    const finish = (status: string, error: string | null = null) => db(env, `customer_email_jobs?id=eq.${job.id}&claim_id=eq.${job.claim_id}`, "PATCH", {
      status, last_error: error, lease_until: "1970-01-01T00:00:00Z", sent_at: status === "sent" ? new Date().toISOString() : null,
      next_attempt_at: new Date(Date.now() + Math.min(3600, 60 * 2 ** job.attempts) * 1000).toISOString(),
    });
    try {
      const s = (await db<Subscription[]>(env, `customer_email_subscriptions?booking_id=eq.${job.booking_id}&select=email,unsubscribe_token,disabled_at,revision`))[0];
      if (!s || s.disabled_at || s.revision !== job.revision) { await finish("skipped", "Aviso desactivado o sustituido por un cambio."); return; }
      if (!settings?.email_enabled || !settings.email_refresh_token) { await finish("pending", "Conecta Gmail de Nurme."); return; }
      const raw = customerEmailRaw(s.email,job.kind,job.snapshot,s.unsubscribe_token,job.id,senderAddress(settings.email_address));
      const access = await token(env, {grant_type:"refresh_token",refresh_token:await unseal(settings.email_refresh_token,env)});
      // Recheck after token refresh, immediately before sending.
      const current = (await db<Subscription[]>(env, `customer_email_subscriptions?booking_id=eq.${job.booking_id}&select=disabled_at,revision`))[0];
      if (!current || current.disabled_at || current.revision !== job.revision) { await finish("skipped", "Aviso sustituido o desactivado."); return; }
      started = true;
      const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {method:"POST",headers:{Authorization:"Bearer " + access.access_token,"Content-Type":"application/json"},body:JSON.stringify({raw}),signal:AbortSignal.timeout(8000)});
      if (response.ok) { await finish("sent"); return; }
      started = false;
      const permanent = response.status === 400;
      await finish(permanent || job.attempts >= 8 ? "failed" : "pending", permanent ? "Gmail rechazó la dirección o el mensaje." : "Gmail no aceptó el envío. Se reintentará.");
    } catch {
      await finish(started ? "uncertain" : job.attempts >= 8 ? "failed" : "pending", started ? "Gmail no confirmó el resultado. No se reenvía para evitar duplicados." : "No se pudo conectar con Gmail. Se reintentará.");
    }
  }));
}

export async function customerEmailUnsubscribe(request: Request, env: CalendarConfig) {
  const json = (v: unknown, status=200) => Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
  if (request.method !== "POST") return json({error:"Método no permitido."},405);
  if (new URL(request.url).origin !== ORIGIN || request.headers.get("origin") !== ORIGIN) return json({error:"Solicitud no válida."},403);
  const body = await request.json().catch(()=>null) as {token?:unknown} | null;
  if (typeof body?.token !== "string" || !/^[a-f0-9]{64}$/.test(body.token)) return json({error:"El enlace no es válido."},400);
  try { await db(env,"rpc/disable_customer_email","POST",{p_token:body.token}); return json({ok:true}); }
  catch { return json({error:"No se pudo guardar. Inténtalo de nuevo."},503); }
}
