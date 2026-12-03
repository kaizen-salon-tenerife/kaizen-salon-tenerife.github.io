import { buildPushPayload, type PushSubscription } from "@block65/webcrypto-web-push";
import { db, operator, seal, unseal, token, type CalendarConfig } from "../google-calendar/server";

const ORIGIN = "https://mb-beauty.leonforge.workers.dev";
const EMAIL = "nurmemartinbenitez@gmail.com";
type Settings = { email_enabled:boolean; email_refresh_token:string|null; vapid_public_key:string|null; vapid_private_key:string|null; calendar_configured_at:string|null; calendar_manual_verified_at:string|null; calendar_error:string|null };
type Device = { id:string; user_id:string; active:boolean; subscription:PushSubscription };
type Job = { id:string; alert_id:string; channel:"email"|"push"; target:string; attempts:number; claim_id:string };
type Appointment = { id:string; status:string; starts_at:string; service_name:string; client:{name:string}|null };
type AlertKind = "confirmed"|"cancelled"|"modified";
type AlertContent = { title:string; body:string; url:string; tag:string; kind?:AlertKind; details?:{name:string;services:string;date:string;time:string} };
function base64(bytes:Uint8Array) { return btoa(String.fromCharCode(...bytes)); }
function url64(bytes:Uint8Array) { return base64(bytes).replaceAll("+","-").replaceAll("/","_").replaceAll("=",""); }
const json = (data:unknown,status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});

export function validSubscription(value:unknown): value is PushSubscription {
  if (!value || typeof value!=="object") return false;
  const s=value as PushSubscription;
  try {
    const url=new URL(s.endpoint);
    // Never fetch an arbitrary endpoint supplied by a browser (SSRF).
    if (url.protocol!=="https:" || url.port || url.username || url.password || url.hash) return false;
    if (!(url.hostname==="web.push.apple.com" || url.hostname.endsWith(".push.apple.com") || url.hostname==="fcm.googleapis.com" || url.hostname==="updates.push.services.mozilla.com" || url.hostname.endsWith(".notify.windows.com"))) return false;
    return s.endpoint.length<2048 && /^[A-Za-z0-9_-]{87}=?$/.test(s.keys?.p256dh??"") && /^[A-Za-z0-9_-]{22}={0,2}$/.test(s.keys?.auth??"");
  } catch { return false; }
}
async function settings(env:CalendarConfig) { return (await db<Settings[]>(env,"owner_alert_settings?id=eq.nurme&select=*"))[0]; }
async function ensureKeys(env:CalendarConfig) {
  let s=await settings(env);
  if (!s.vapid_public_key) {
    const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
    const pub=url64(new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey)));
    const priv=await crypto.subtle.exportKey("jwk",pair.privateKey);
    await db(env,"owner_alert_settings?id=eq.nurme&vapid_public_key=is.null","PATCH",{vapid_public_key:pub,vapid_private_key:await seal(priv.d!,env)});
    s=await settings(env);
  }
  return s;
}
export function alertContent(a:Appointment,kind:AlertKind="confirmed"):AlertContent {
  const name=(a.client?.name?.trim() || "Clienta").slice(0,100);
  const date=a.starts_at.slice(0,10).split("-").reverse().join("/");
  const title={confirmed:"Nueva cita",cancelled:"Cita cancelada",modified:"Cita modificada"}[kind];
  return { kind,title:title+" · MB Nurme Beauty", body:`${kind!=="confirmed"?title+": ":""}${name} · ${a.service_name.slice(0,180)} · ${date} a las ${a.starts_at.slice(11,16)}`, url:`${ORIGIN}/panel?cita=${encodeURIComponent(a.id)}`, tag:`booking-${kind}-${a.id}`, details:{name,services:a.service_name,date,time:a.starts_at.slice(11,16)} };
}
function escapeHtml(value:string) {
  return value.replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]!);
}
export function emailRaw(content:ReturnType<typeof alertContent>, id:string) {
  const subject=base64(new TextEncoder().encode(content.title));
  const cancelled=content.kind==="cancelled";
  const modified=content.kind==="modified";
  const theme=cancelled?{header:"#a62d32",tint:"#fff1f1",brand:"#ffe1e1",state:"Cancelada",heading:"Cita cancelada"}
    :modified?{header:"#196b45",tint:"#edf8f1",brand:"#d8f5e4",state:"Modificada",heading:"Cita modificada"}
    :{header:"#28231f",tint:"#f7f3eb",brand:"#d6b675",state:"Confirmada",heading:"Nueva cita confirmada"};
  const introduction=cancelled?"Hola, Nurme. Se ha cancelado esta cita y el horario ha quedado libre. Estos son los detalles:"
    :modified?"Hola, Nurme. Se ha modificado esta cita. Estos son los datos actualizados:"
    :"Hola, Nurme. Una clienta ha reservado una cita desde la web. Estos son los detalles:";
  const fields=content.details ? [["Clienta",content.details.name],["Servicios",content.details.services],["Fecha",content.details.date],["Hora (Canarias)",content.details.time+" h"],["Estado",theme.state]] : [];
  const text=`${content.title}\n\n${fields.length?fields.map(([label,value])=>`${label}: ${value}`).join("\n"):content.body}\n\nVer cita en el panel:\n${content.url}\n\nAviso automático de la agenda de MB Nurme Beauty.`;
  // Inline styles and a table layout also work in mail clients without modern CSS.
  const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:24px 12px;background:${theme.tint};color:#28231f;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6d8c7;border-radius:16px"><tr><td style="padding:28px 24px;background:${theme.header};border-radius:16px 16px 0 0;color:#ffffff"><p style="margin:0 0 12px;color:${theme.brand};font-size:13px;letter-spacing:1px">MB NURME BEAUTY</p><h1 style="margin:0;font-size:26px;font-weight:normal">${content.details?theme.heading:escapeHtml(content.title)}</h1></td></tr><tr><td style="padding:24px"><p style="margin:0 0 24px;line-height:1.6">${content.details?introduction:escapeHtml(content.body)}</p>${fields.length?`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${fields.map(([label,value])=>`<tr><td style="padding:12px 0;border-bottom:1px solid #eee6dc"><div style="font-size:12px;color:#786552;margin-bottom:6px">${escapeHtml(label)}</div><div style="font-size:17px;line-height:1.5;overflow-wrap:anywhere">${label==="Estado"?`<span style="display:inline-block;padding:6px 10px;border-radius:6px;background:${theme.tint};color:${theme.header};font-weight:bold">${escapeHtml(value)}</span>`:escapeHtml(value)}</div></td></tr>`).join("")}</table>`:""}<p style="margin:28px 0"><a href="${escapeHtml(content.url)}" style="display:inline-block;padding:15px 22px;background:${content.kind==="confirmed"||!content.kind?"#74604e":theme.header};border-radius:8px;color:#ffffff;text-decoration:none;font-weight:bold">${content.details?(cancelled?"Ver cita cancelada":"Ver o modificar cita"):"Abrir el panel"}</a></p><p style="margin:0;font-size:13px;line-height:1.6;color:#786552">${content.details?(cancelled?"La cancelación está guardada. Google Calendar se actualizará automáticamente; si hay un fallo de conexión, se reintentará.":modified?"Los cambios están guardados en tu agenda. Google Calendar se actualizará automáticamente; si hay un fallo de conexión, se reintentará.":"La cita ya está guardada en tu agenda. Puedes consultar sus detalles y gestionar cualquier cambio desde el panel."):"Este aviso permite comprobar la presentación y la recepción del correo."}</p></td></tr><tr><td style="padding:18px 24px;border-top:1px solid #eee6dc;font-size:12px;line-height:1.6;color:#786552">Aviso automático de MB Nurme Beauty.<br>Si el botón no se abre, copia este enlace:<br><a href="${escapeHtml(content.url)}" style="color:#74604e;overflow-wrap:anywhere">${escapeHtml(content.url)}</a></td></tr></table></td></tr></table></body></html>`;
  const boundary="mb-alternative-"+crypto.randomUUID();
  const encoded=(value:string)=>base64(new TextEncoder().encode(value)).match(/.{1,76}/g)!.join("\r\n");
  return url64(new TextEncoder().encode([
    `From: MB Nurme Beauty <${EMAIL}>`,`To: ${EMAIL}`,`Subject: =?UTF-8?B?${subject}?=`,
    `Message-ID: <mb-alert-${id}@mb-beauty.leonforge.workers.dev>`,"MIME-Version: 1.0",`Content-Type: multipart/alternative; boundary="${boundary}"`,"",
    `--${boundary}`,"Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",encoded(text),
    `--${boundary}`,"Content-Type: text/html; charset=UTF-8","Content-Transfer-Encoding: base64","",encoded(html),`--${boundary}--`,"",
  ].join("\r\n")));
}
async function push(env:CalendarConfig,s:Settings,d:Device,content:ReturnType<typeof alertContent>) {
  if (!validSubscription(d.subscription) || !s.vapid_private_key || !s.vapid_public_key) throw new Error("Push no configurado");
  const payload=await buildPushPayload({data:JSON.stringify(content),options:{ttl:3600}},d.subscription,{subject:`mailto:${EMAIL}`,publicKey:s.vapid_public_key,privateKey:await unseal(s.vapid_private_key,env)});
  return fetch(d.subscription.endpoint,{...payload,redirect:"error",signal:AbortSignal.timeout(8000)});
}
export async function deliverOwnerAlerts(env:CalendarConfig) {
  if (!env.SUPABASE_SECRET_KEY) return;
  const s=await settings(env);
  const jobs=await db<Job[]>(env,"rpc/claim_owner_alert_deliveries","POST",{});
  if (!jobs.length) return;
  await Promise.allSettled(jobs.map(async job=>{
    const finish=async (status:string,error:string|null=null) => db(env,`owner_alert_deliveries?id=eq.${job.id}&claim_id=eq.${job.claim_id}`,"PATCH",{
      status,last_error:error,lease_until:"1970-01-01T00:00:00Z",sent_at:status==="sent"?new Date().toISOString():null,
      next_attempt_at:new Date(Date.now()+Math.min(3600,60*2**job.attempts)*1000).toISOString(),
    });
    let emailStarted=false;
    try {
      const alert=(await db<Array<{kind:AlertKind;snapshot:Appointment|null;appointment:Appointment}>>(env,`owner_booking_alerts?id=eq.${job.alert_id}&select=kind,snapshot,appointment:appointments(id,status,starts_at,service_name,client:clients(name))`))[0];
      const cancelled=alert?.kind==="cancelled";
      const historical=cancelled||alert?.kind==="modified";
      if (!alert || (!cancelled && alert.appointment?.status!=="confirmed") || (historical && !alert.snapshot)) { await finish("skipped","La cita ya no corresponde a este aviso."); return; }
      const content=alertContent(historical?alert.snapshot!:alert.appointment,alert.kind);
      let response:Response;
      if (job.channel==="email") {
        if (!s.email_enabled || !s.email_refresh_token) { await finish("pending","Conecta Gmail para enviar el aviso."); return; }
        const tokens=await token(env,{grant_type:"refresh_token",refresh_token:await unseal(s.email_refresh_token,env)});
        emailStarted=true;
        response=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:"Bearer "+tokens.access_token,"Content-Type":"application/json"},body:JSON.stringify({raw:emailRaw(content,job.id)}),signal:AbortSignal.timeout(8000)});
      } else {
        const d=(await db<Device[]>(env,`owner_push_subscriptions?id=eq.${job.target}&active=eq.true&select=*`))[0];
        if (!d) { await finish("skipped","Dispositivo desactivado."); return; }
        const profile=(await db<Array<{is_active:boolean;must_change_password:boolean;role:string;professional_key:string}>>(env,`staff_profiles?id=eq.${d.user_id}&select=is_active,must_change_password,role,professional_key`))[0];
        if (!profile?.is_active || profile.must_change_password || (profile.professional_key!=="nurme" && profile.role!=="admin")) { await finish("skipped","El dispositivo ya no tiene acceso."); return; }
        response=await push(env,s,d,content);
        if ([404,410].includes(response.status)) {
          await db(env,`owner_push_subscriptions?id=eq.${d.id}`,"PATCH",{active:false});
          await finish("failed","Permiso del dispositivo caducado. Activa de nuevo las notificaciones."); return;
        }
      }
      if (response.ok) { await finish("sent"); return; }
      // The response rejected this attempt; transient failures can be retried safely.
      emailStarted=false;
      if ([400,403].includes(response.status)) { await finish("failed",job.channel==="email"?"Gmail rechazó el envío. Revisa la API y vuelve a conectar Gmail.":"El dispositivo rechazó el aviso. Actívalo de nuevo."); return; }
      await finish(job.attempts>=8?"failed":"pending","El servicio no aceptó el aviso. Se reintentará.");
    } catch {
      await finish(emailStarted?"uncertain":job.attempts>=8?"failed":"pending",emailStarted?"Gmail no confirmó el resultado. Comprueba el correo antes de reenviar para evitar duplicados.":"Envío pendiente; se reintentará automáticamente.");
    }
  }));
}

export async function ownerAlertRoute(request:Request,env:CalendarConfig):Promise<Response> {
  const url=new URL(request.url);
  if (url.origin!==ORIGIN) return json({error:"Usa la web oficial."},403);
  try {
    const user=await operator(request,env);
    if (!user) return json({error:"Inicia sesión como Nurme o administrador."},401);
    if (request.method!=="GET" && request.headers.get("origin")!==ORIGIN) return json({error:"Solicitud no válida."},403);
    if (request.method==="GET" && url.pathname.endsWith("/status")) {
      const s=await settings(env);
      const devices=await db<Array<{id:string;last_test_at:string|null}>>(env,`owner_push_subscriptions?user_id=eq.${user.id}&active=eq.true&select=id,last_test_at`);
      const alerts=await db<unknown[]>(env,"owner_booking_alerts?select=id,kind,snapshot,created_at,seen_at,appointment:appointments(id,service_name,starts_at,status,client:clients(name)),deliveries:owner_alert_deliveries(id,channel,status,last_error,sent_at)&order=created_at.desc&limit=30");
      const calendar=(await db<Array<{last_synced_at:string|null;last_error:string|null;calendar_id:string|null}>>(env,"google_calendar_connection?id=eq.nurme&select=calendar_id,last_synced_at,last_error"))[0];
      return json({emailConnected:!!s.email_refresh_token,emailEnabled:s.email_enabled,email:EMAIL,devices,alerts,calendarConfiguredAt:s.calendar_configured_at,calendarManualVerifiedAt:s.calendar_manual_verified_at,calendarError:s.calendar_error,calendarLastSync:calendar?.last_synced_at,calendarSyncError:calendar?.last_error});
    }
    if (request.method!=="POST") return json({error:"Método no permitido."},405);
    if (url.pathname.endsWith("/setup")) { const s=await ensureKeys(env); return json({publicKey:s.vapid_public_key}); }
    const body=await request.json().catch(()=>null) as {subscription?:unknown;endpoint?:string;id?:string;enabled?:boolean}|null;
    if (url.pathname.endsWith("/subscribe")) {
      if (!validSubscription(body?.subscription)) return json({error:"Suscripción no válida."},400);
      const sub=body.subscription;
      const old=(await db<Array<{id:string;user_id:string}>>(env,"owner_push_subscriptions?endpoint=eq."+encodeURIComponent(sub.endpoint)+"&select=id,user_id"))[0];
      if (old && old.user_id!==user.id) return json({error:"Desactiva el aviso con la cuenta que lo registró antes de cambiar de cuenta."},409);
      const values={user_id:user.id,endpoint:sub.endpoint,subscription:sub,active:true};
      if (old) await db(env,`owner_push_subscriptions?id=eq.${old.id}`,"PATCH",values);
      else await db(env,"owner_push_subscriptions","POST",values);
      return json({ok:true});
    }
    if (url.pathname.endsWith("/unsubscribe")) {
      await db(env,`owner_push_subscriptions?user_id=eq.${user.id}&endpoint=eq.${encodeURIComponent(body?.endpoint??"")}`,"PATCH",{active:false});return json({ok:true});
    }
    if (url.pathname.endsWith("/seen") && /^[0-9a-f-]{36}$/.test(body?.id??"")) {
      await db(env,`owner_booking_alerts?id=eq.${body!.id}`,"PATCH",{seen_at:new Date().toISOString()});return json({ok:true});
    }
    if (url.pathname.endsWith("/test-email")) {
      const s=await settings(env);
      if (!s.email_enabled || !s.email_refresh_token) return json({error:"Conecta primero Gmail de Nurme."},400);
      const tokens=await token(env,{grant_type:"refresh_token",refresh_token:await unseal(s.email_refresh_token,env)});
      const content={title:"Prueba de avisos · MB Nurme Beauty",body:"Este es un aviso de prueba. No se ha creado ninguna cita. Los correos de nuevas reservas llegarán a esta cuenta.",url:ORIGIN+"/panel/avisos",tag:"mb-email-test"};
      let response:Response;
      try {
        response=await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send",{method:"POST",headers:{Authorization:"Bearer "+tokens.access_token,"Content-Type":"application/json"},body:JSON.stringify({raw:emailRaw(content,crypto.randomUUID())}),signal:AbortSignal.timeout(8000)});
      } catch { return json({error:"Gmail no confirmó la prueba. Comprueba el correo antes de volver a enviarla."},502); }
      if (!response.ok) return json({error:"Gmail rechazó la prueba. Revisa la conexión y que Gmail API esté habilitada."},502);
      return json({ok:true,message:"Gmail aceptó el correo de prueba. Comprueba la bandeja de entrada y los avisos de Gmail en el iPhone."});
    }
    if (url.pathname.endsWith("/test-push")) {
      const d=(await db<Device[]>(env,`owner_push_subscriptions?user_id=eq.${user.id}&active=eq.true&endpoint=eq.${encodeURIComponent(body?.endpoint??"")}&select=*`))[0];
      if (!d) return json({error:"Activa antes este dispositivo."},400);
      const s=await settings(env);
      const response=await push(env,s,d,{title:"Prueba · MB Nurme Beauty",body:"Los avisos de nuevas reservas llegarán aquí. Toca para abrir el panel.",url:ORIGIN+"/panel/avisos",tag:"mb-test"});
      if (!response.ok) return json({error:"El servicio no aceptó la prueba. Reactiva las notificaciones."},502);
      await db(env,`owner_push_subscriptions?id=eq.${d.id}`,"PATCH",{last_test_at:new Date().toISOString()});
      return json({ok:true,message:"Prueba aceptada por el servicio. Comprueba que aparece en el dispositivo."});
    }
    if (url.pathname.endsWith("/retry") && /^[0-9a-f-]{36}$/.test(body?.id??"")) {
      await db(env,`owner_alert_deliveries?id=eq.${body!.id}&status=in.(failed,uncertain)`,"PATCH",{status:"pending",attempts:0,next_attempt_at:new Date().toISOString(),lease_until:"1970-01-01T00:00:00Z",last_error:null});
      return json({ok:true});
    }
    return json({error:"Ruta no encontrada."},404);
  } catch { return json({error:"No se pudo completar la operación. Vuelve a intentarlo."},502); }
}
