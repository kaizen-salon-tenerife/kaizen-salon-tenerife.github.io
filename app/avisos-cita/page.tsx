"use client";
import Link from "next/link";
import {useEffect,useState} from "react";

export default function EmailPreferences() {
  const [token,setToken]=useState("");
  const [done,setDone]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{const timer=window.setTimeout(()=>setToken(window.location.hash.slice(1)),0);return()=>window.clearTimeout(timer);},[]);
  async function disable() {
    setBusy(true);setError("");
    try {
      const r=await fetch("/api/customer-emails/unsubscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});
      if(!r.ok)throw new Error("No se pudo guardar. Comprueba el enlace e inténtalo de nuevo.");
      setDone(true);window.history.replaceState(null,"","/avisos-cita");
    }catch(e){setError(e instanceof Error?e.message:"No se pudo guardar.");}finally{setBusy(false);}
  }
  return <main className="legal-page"><div className="legal-shell"><Link className="legal-back" href="/">← Volver a MB Nurme Beauty</Link><p className="eyebrow eyebrow-dark">Correos de tu reserva</p><h1>{done?"Avisos desactivados":"¿Quieres desactivar los correos?"}</h1>{done?<p role="status">No enviaremos más correos para esta reserva. Tu cita se mantiene.</p>:<><p>Dejarás de recibir la confirmación, los cambios y el recordatorio por correo de esta reserva. Tu cita se mantiene en la agenda.</p><button className="mb-button" type="button" disabled={busy||!/^[a-f0-9]{64}$/.test(token)} onClick={()=>void disable()}>{busy?"Guardando…":"Desactivar correos de esta reserva"}</button>{!token&&<p>Abre esta página desde el enlace incluido en uno de tus correos de la cita.</p>}</>}{error&&<p role="alert">{error}</p>}</div></main>;
}
