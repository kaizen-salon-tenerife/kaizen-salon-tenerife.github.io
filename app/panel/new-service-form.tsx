"use client";
import { useEffect, useRef, useState } from "react";
import { formatServiceDuration } from "@/lib/service-definitions";
import { staffFetch } from "@/lib/staff-fetch";
import type { mapService } from "@/lib/service-catalog";

export default function NewServiceForm({ categories, onCreated, onCancel }: {
  categories: string[]; onCreated: (service: ReturnType<typeof mapService>) => void; onCancel: () => void;
}) {
  const [requestId] = useState(() => crypto.randomUUID());
  const [category, setCategory] = useState(categories[0] ?? "__new");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const inFlight = useRef(false);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    formRef.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus();
    const dialog = formRef.current?.closest('[role="dialog"]');
    function trap(event: Event) {
      const key = event as KeyboardEvent;
      if (key.key !== "Tab" || !dialog) return;
      const controls = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')].filter(el => el.getClientRects().length > 0);
      const first = controls[0], last = controls.at(-1);
      if (key.shiftKey && document.activeElement === first) { key.preventDefault(); last?.focus(); }
      if (!key.shiftKey && document.activeElement === last) { key.preventDefault(); first?.focus(); }
    }
    dialog?.addEventListener("keydown", trap);
    return () => { dialog?.removeEventListener("keydown", trap); previous?.focus(); };
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (inFlight.current) return;
    inFlight.current = true; setSaving(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await staffFetch("/api/services", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId, name: form.get("name"), category: category === "__new" ? form.get("newCategory") : category, priceLabel: form.get("priceLabel"), durationMinutes: Number(form.get("durationMinutes")), isActive: form.get("isActive") === "true" }) });
      const result = await response.json();
      if (!response.ok || !result.service) throw new Error(result.error || "No se ha podido crear el servicio.");
      onCreated(result.service);
    } catch (e) { setError(e instanceof Error ? e.message : "Comprueba la conexión e inténtalo de nuevo."); }
    finally { inFlight.current = false; setSaving(false); }
  }
  return <form ref={formRef} className="new-service-form" onSubmit={submit} onKeyDown={event => { if (event.key === "Escape" && !saving) onCancel(); }}>
    <p className="new-service-intro">Añádelo al catálogo de Nurme. Si está disponible, las clientas podrán elegirlo al reservar.</p>
    <label className="field"><span>Nombre del servicio</span><input name="name" minLength={2} maxLength={120} required disabled={saving} placeholder="Ej. Masaje facial relajante" autoComplete="off"/></label>
    <label className="field"><span>Categoría</span><select value={category} onChange={event => setCategory(event.target.value)} disabled={saving}>{categories.map(item => <option key={item} value={item}>{item}</option>)}<option value="__new">＋ Crear otra categoría</option></select></label>
    {category === "__new" && <label className="field"><span>Nombre de la nueva categoría</span><input name="newCategory" minLength={2} maxLength={80} required disabled={saving} placeholder="Ej. Masajes"/></label>}
    <div className="field-grid"><label className="field"><span>Precio mostrado</span><input name="priceLabel" maxLength={40} required disabled={saving} placeholder="Ej. 25 € o Desde 30 €"/><small>También puedes poner «A consultar».</small></label><label className="field"><span>Duración</span><select name="durationMinutes" defaultValue="30" disabled={saving}>{Array.from({ length: 32 }, (_, index) => (index + 1) * 15).map(minutes => <option value={minutes} key={minutes}>{formatServiceDuration(minutes)}</option>)}</select></label></div>
    <label className="field"><span>Disponibilidad para reservas</span><select name="isActive" defaultValue="true" disabled={saving}><option value="true">Disponible · Se puede reservar</option><option value="false">No disponible · Oculto a las clientas</option></select><small>Los servicios ocultos se conservan en el panel para activarlos cuando quieras.</small></label>
    {error && <p className="modal-form-error" role="alert">{error}</p>}
    <footer><button type="button" disabled={saving} onClick={onCancel}>Cancelar</button><button type="submit" disabled={saving}>{saving ? "Guardando servicio…" : "Guardar nuevo servicio"}</button></footer>
  </form>;
}
