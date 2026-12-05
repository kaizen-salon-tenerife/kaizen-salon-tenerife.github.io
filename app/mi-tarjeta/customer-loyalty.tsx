"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import LoyaltyCardView from "../components/loyalty-card";
import type { LoyaltyCard } from "@/lib/loyalty/types";

export default function CustomerLoyalty() {
  const [token, setToken] = useState("");
  const [card, setCard] = useState<LoyaltyCard | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);
  const [remembered, setRemembered] = useState(false);
  const mounted = useRef(true);
  const sequence = useRef(0);
  const activating = useRef(false);
  const refresh = useCallback(async (privateToken: string, names?: { firstName: string; lastName: string }) => {
    if (activating.current && !names) return;
    const requestId = ++sequence.current;
    if (names) activating.current = true;
    try {
      const response = await fetch("/api/loyalty/card", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: privateToken, ...(names ? { action: "activate", ...names } : {}) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se ha podido actualizar tu tarjeta.");
      if (mounted.current && requestId === sequence.current) { setCard(result.card); setError(""); }
    } catch (e) {
      if (mounted.current && requestId === sequence.current) setError(e instanceof Error ? e.message : "Comprueba tu conexión e inténtalo de nuevo.");
    } finally { if (names) activating.current = false; if (mounted.current && requestId === sequence.current) setLoaded(true); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    const readLink = () => {
      let stored = "";
      try { stored = localStorage.getItem("nurme-loyalty-card") ?? ""; } catch { /* Optional device storage may be unavailable. */ }
      const value = new URLSearchParams(location.hash.slice(1)).get("t") ?? stored;
      setRemembered(value === stored && Boolean(stored));
      setToken(value); setCard(null); setLoaded(false);
      if (/^[0-9a-f]{64}$/.test(value)) void refresh(value);
      else { setError("Abre el enlace privado que te ha enviado Nurme para ver tu tarjeta."); setLoaded(true); }
    };
    readLink(); window.addEventListener("hashchange", readLink);
    return () => { mounted.current = false; window.removeEventListener("hashchange", readLink); };
  }, [refresh]);
  useEffect(() => {
    if (!/^[0-9a-f]{64}$/.test(token)) return;
    const update = () => { if (document.visibilityState === "visible") void refresh(token); };
    const timer = window.setInterval(update, 20000);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, [token, refresh]);
  async function activate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return; setBusy(true);
    const form = new FormData(event.currentTarget);
    await refresh(token, { firstName: String(form.get("firstName") ?? ""), lastName: String(form.get("lastName") ?? "") });
    setBusy(false);
  }
  return <>
    {!loaded && <p role="status">Abriendo tu tarjeta…</p>}
    {error && <div className="loyalty-error" role="alert">{error}{/^[0-9a-f]{64}$/.test(token) && <div className="loyalty-actions"><button type="button" onClick={() => void refresh(token)}>Reintentar</button></div>}</div>}
    {card && !card.activated && <section className="loyalty-welcome"><span className="loyalty-gift" aria-hidden="true">♡</span><h2>Tu primer sello es un regalo.</h2><p>Nurme te invita a tu tarjeta de fidelidad. Pon tu nombre y apellidos para hacerla tuya. Tu primer sello ya está guardado.</p>
      <form onSubmit={activate}><label>Nombre<input name="firstName" autoComplete="given-name" minLength={2} maxLength={60} required/></label><label>Apellidos<input name="lastName" autoComplete="family-name" minLength={2} maxLength={100} required/></label><p className="loyalty-fine-print">Usaremos estos datos para identificar tu tarjeta. No cambiaremos tu ficha ni te suscribiremos a publicidad. <Link href="/privacidad">Privacidad</Link></p><button className="loyalty-primary" type="submit" disabled={busy}>{busy ? "Guardando…" : `Activar mi tarjeta con ${card.stamps.length} sello${card.stamps.length === 1 ? "" : "s"}`}</button></form></section>}
    {card?.activated && <>
      <LoyaltyCardView card={card}/>
      <section className="loyalty-info"><h2>{card.stamps.length === 6 ? "Un regalo para tu próxima visita" : "Nos encanta cuidarte"}</h2><p>{card.stamps.length === 6 ? "Habla con Nurme para elegir el servicio de regalo de tu recompensa. Ella registrará el canje en el centro." : `Te ${6 - card.stamps.length === 1 ? "falta 1 sello" : `faltan ${6 - card.stamps.length} sellos`} para tu recompensa. Nurme añadirá cada sello después del servicio.`}</p><p>Los sellos quedan guardados aunque cierres esta página. Si Nurme acaba de sellar, aparecerá automáticamente al actualizarse la tarjeta.</p>
        <div className="loyalty-actions"><button type="button" onClick={() => void refresh(token)}>Actualizar tarjeta</button><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setSaved(true); } catch { setError("Guarda este enlace en los favoritos de tu navegador o conserva el mensaje de Nurme."); } }}>{saved ? "Enlace copiado ✓" : "Copiar mi enlace"}</button></div>
        <button type="button" className="loyalty-primary" onClick={() => { try { if (remembered) { localStorage.removeItem("nurme-loyalty-card"); setRemembered(false); } else { localStorage.setItem("nurme-loyalty-card", token); setRemembered(true); } } catch { setError("No se puede guardar el acceso en este dispositivo. Conserva el enlace de Nurme."); } }}>{remembered ? "Quitar acceso guardado de este dispositivo" : "Guardar acceso en este dispositivo"}</button>
        <details><summary>Cómo guardar mi tarjeta en el móvil</summary><p>Pulsa «Guardar acceso en este dispositivo» solo en tu móvil personal. Conserva también el mensaje de Nurme o añade esta página a favoritos. Así podrás volver a abrir tu tarjeta sin perder tus sellos. Quitar el acceso del móvil no elimina los sellos del centro.</p></details>
        <p className="loyalty-fine-print">Tu enlace es privado: quien lo tenga podrá ver tu tarjeta. Los sellos solo los añade el centro. Un sello por cita realizada que Nurme incluya en la promoción. El servicio de regalo se acuerda con Nurme; las citas canceladas no suman. {card.rewardsRedeemed > 0 && `Ya has disfrutado de ${card.rewardsRedeemed} recompensa${card.rewardsRedeemed === 1 ? "" : "s"}.`}</p>
      </section>
    </>}
  </>;
}
