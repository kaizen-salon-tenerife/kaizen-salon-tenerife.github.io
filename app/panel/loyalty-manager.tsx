"use client";
import { useEffect, useRef, useState } from "react";
import LoyaltyCardView from "../components/loyalty-card";
import { staffFetch } from "@/lib/staff-fetch";
import type { StaffLoyaltyCard } from "@/lib/loyalty/types";

type Visit = { id: string; clientId: string; service: string; status: string; startsAt: string; endsAt: string };
export default function LoyaltyManager({ clientId, name, phone, appointments, appointmentId }: {
  clientId: string; name: string; phone: string; appointments: Visit[]; appointmentId?: string;
}) {
  const [data, setData] = useState<StaffLoyaltyCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [reward, setReward] = useState("");
  const [showRedeem, setShowRedeem] = useState(false);
  const requestInFlight = useRef(false);
  const visits = appointments.filter(item => item.clientId === clientId && item.status === "completed").sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  const [visitId, setVisitId] = useState(appointmentId ?? visits[0]?.id ?? "");
  useEffect(() => {
    let active = true;
    staffFetch("/api/loyalty/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId, action: "view" }) })
      .then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "No se ha podido abrir la tarjeta."); if (active) setData(result); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Comprueba la conexión."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [clientId, reload]);
  async function act(action: "invite" | "stamp" | "redeem") {
    if (requestInFlight.current) return;
    requestInFlight.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const response = await staffFetch("/api/loyalty/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId, action, confirmService: confirmed,
        ...(action !== "redeem" && visitId ? { appointmentId: visitId } : {}),
        ...(action === "redeem" ? { reward, cycle: data?.card?.cycle } : {}) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se ha podido guardar el cambio.");
      setData(result); setShowRedeem(false);
      setNotice(action === "invite" ? "Tarjeta creada con su primer sello. Ya puedes enviar la invitación." : action === "stamp" ? "Sello guardado. La clienta lo verá en su tarjeta." : "Recompensa canjeada. Comienza una nueva tarjeta de seis sellos.");
    } catch (e) { setError(e instanceof Error ? e.message : "No se ha podido guardar el cambio."); }
    finally { requestInFlight.current = false; setBusy(false); }
  }
  const card = data?.card;
  const eligible = visits.filter(visit => data?.eligibleAppointmentIds?.includes(visit.id));
  const stamped = data?.stamps?.some(stamp => stamp.appointment_id === visitId);
  const normalizedPhone = phone.replace(/\D/g, "");
  const whatsappPhone = normalizedPhone.length === 9 ? `34${normalizedPhone}` : normalizedPhone;
  const message = `Hola ${name.split(" ")[0]} 😊 Soy Nurme, de MB Nurme Beauty. ${card?.activated ? "Aquí tienes tu tarjeta de fidelidad para consultar tus sellos y recompensas." : "Te invito a tu tarjeta de fidelidad: ya tienes tu primer sello de regalo. Completa 6 sellos y disfruta de un servicio de regalo. Abre tu tarjeta y pon tu nombre y apellidos."}\n\n${data?.link ?? ""}\n\nGuarda este enlace para consultar tus sellos. ¡Gracias por confiar en mí! 💛`;
  return <section className="loyalty-manager" aria-label="Tarjeta de fidelidad">
    <div className="loyalty-manager-heading"><span className="loyalty-manager-icon" aria-hidden="true">N</span><div><h3>Tarjeta de fidelidad</h3><p>6 sellos, un servicio de regalo.</p></div></div>
    {loading && <p role="status">Consultando tarjeta…</p>}
    {error && <div className="loyalty-error" role="alert">{error}{!data && <div className="loyalty-actions"><button type="button" onClick={() => { setError(""); setLoading(true); setReload(value => value + 1); }}>Reintentar</button></div>}</div>}
    {notice && <p className="loyalty-success" role="status">{notice}</p>}
    {!loading && data && !card && <>
      <p>Invítala después de su servicio. La tarjeta incluirá el primer sello y solo tendrás que compartir el enlace.</p>
      {visits.length > 0 && <label className="field"><span>Servicio del primer sello</span><select value={visitId} onChange={event => setVisitId(event.target.value)}><option value="">Servicio realizado sin cita registrada</option>{visits.map(visit => <option key={visit.id} value={visit.id}>{visit.startsAt.slice(0,10).split("-").reverse().join("/")} · {visit.service}</option>)}</select></label>}
      <label className="loyalty-confirm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/><span>Confirmo que ya ha recibido el servicio del primer sello.</span></label>
      <button className="loyalty-primary" type="button" disabled={busy || !confirmed} onClick={() => void act("invite")}>{busy ? "Creando tarjeta…" : "Invitar a la tarjeta · incluye 1 sello"}</button>
    </>}
    {card && <>
      <LoyaltyCardView card={card} fallbackName={name}/>
      <p className="loyalty-card-status">{card.activated ? `Activada por ${card.name}` : "Invitación pendiente de abrir y completar"}</p>
      <div className="loyalty-actions">
        {data.link && whatsappPhone.length >= 9 && <a className="loyalty-whatsapp" href={`https://api.whatsapp.com/send/?phone=${encodeURIComponent(whatsappPhone)}&text=${encodeURIComponent(message)}&type=phone_number&app_absent=0`} target="_blank" rel="noopener noreferrer">{card.activated ? "Enviar tarjeta por WhatsApp" : "Enviar invitación por WhatsApp"} ↗</a>}
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(data.link!); setNotice("Enlace privado copiado. Ya puedes compartirlo con la clienta."); } catch { setNotice("Selecciona el enlace de abajo para copiarlo."); } }}>Copiar enlace</button>
        <a href={data.link} target="_blank" rel="noopener noreferrer">Ver tarjeta ↗</a>
      </div>
      <details className="loyalty-link-details"><summary>Ver enlace privado</summary><input aria-label="Enlace privado de la tarjeta" readOnly value={data.link} onFocus={event => event.currentTarget.select()}/></details>
      {card.stamps.length < 6 && <div className="loyalty-staff-action">
        <h4>Añadir sello de una cita realizada</h4>
        {!appointmentId && <label className="field"><span>Cita realizada</span><select value={visitId} onChange={event => setVisitId(event.target.value)}><option value="">Seleccionar cita</option>{visits.filter(visit => eligible.some(v => v.id === visit.id) || visit.id === visitId).map(visit => <option key={visit.id} value={visit.id}>{visit.startsAt.slice(0,10).split("-").reverse().join("/")} · {visit.service}{data.stamps?.some(stamp => stamp.appointment_id === visit.id) ? " · Ya sellada" : ""}</option>)}</select></label>}
        {stamped ? <p className="loyalty-success">Esta cita ya tiene su sello ✓</p> : <button className="loyalty-primary" type="button" disabled={busy || !eligible.some(visit => visit.id === visitId)} onClick={() => void act("stamp")}>{busy ? "Guardando sello…" : "Añadir sello a esta cita"}</button>}
        {!eligible.length && !stamped && <p>Los siguientes sellos se añaden después de finalizar una nueva cita.</p>}
      </div>}
      {card.stamps.length === 6 && <div className="loyalty-staff-action"><h4>¡Tiene un servicio de regalo disponible!</h4><p>Canjea únicamente cuando Nurme haya entregado el servicio de regalo.</p>
        {!showRedeem ? <button className="loyalty-primary" type="button" onClick={() => setShowRedeem(true)}>Canjear recompensa</button> : <><label className="field"><span>Servicio de regalo entregado</span><input value={reward} maxLength={200} onChange={event => setReward(event.target.value)} placeholder="Ej. Depilación de cejas con henna"/></label><div className="loyalty-actions"><button type="button" onClick={() => setShowRedeem(false)}>Volver</button><button type="button" className="loyalty-primary" disabled={busy || reward.trim().length < 3} onClick={() => void act("redeem")}>{busy ? "Guardando…" : "Confirmar servicio entregado y canjear"}</button></div></>}
      </div>}
      <details><summary>Historial de sellos y recompensas</summary><ul className="loyalty-history">{data.stamps?.map((stamp, index) => <li key={index}><strong>{stamp.service_name}</strong><span>{new Date(stamp.created_at).toLocaleDateString("es-ES", { timeZone: "Atlantic/Canary" })} · Tarjeta {stamp.cycle}</span></li>)}{data.redemptions?.map(item => <li key={`reward-${item.cycle}`}><strong>Regalo: {item.reward}</strong><span>{new Date(item.created_at).toLocaleDateString("es-ES", { timeZone: "Atlantic/Canary" })}</span></li>)}</ul></details>
    </>}
  </section>;
}
