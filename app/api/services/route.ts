import {
  mapService,
  type SupabaseService,
} from "@/lib/service-catalog";
import { supabaseRequest } from "@/lib/supabase";
import { canEditService } from "@/lib/service-access";
import { formatServiceDuration } from "@/lib/service-definitions";
import { getCurrentStaffAccessToken, getCurrentStaffUser, hasValidOrigin } from "@/lib/staff-auth";

export async function GET() {
  const rows = await supabaseRequest<SupabaseService[]>(
    "/rest/v1/services?is_active=eq.true&select=*&order=sort_order.asc",
  );
  return Response.json({ services: rows.map(mapService) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) return Response.json({ error: "Solicitud no válida." }, { status: 403 });
  const [user, accessToken] = await Promise.all([getCurrentStaffUser(), getCurrentStaffAccessToken()]);
  if (!user || !accessToken) return Response.json({ error: "Sesión no válida." }, { status: 401 });
  if (!canEditService(user, "nurme")) return Response.json({ error: "Tu cuenta no tiene permiso para crear servicios." }, { status: 403 });
  const payload = await request.json().catch(() => null);
  const text = (value: unknown) => typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  const requestId = text(payload?.requestId);
  const name = text(payload?.name);
  const category = text(payload?.category);
  const priceLabel = text(payload?.priceLabel);
  const durationMinutes = payload?.durationMinutes;
  const isActive = payload?.isActive;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) return Response.json({ error: "Vuelve a abrir el formulario para crear el servicio." }, { status: 400 });
  if (name.length < 2 || name.length > 120 || category.length < 2 || category.length > 80 || priceLabel.length < 1 || priceLabel.length > 40) return Response.json({ error: "Revisa el nombre, la categoría y el precio del servicio." }, { status: 400 });
  if (typeof durationMinutes !== "number" || !Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 480 || durationMinutes % 15 !== 0 || typeof isActive !== "boolean") return Response.json({ error: "Selecciona una duración en bloques de 15 minutos e indica si está disponible." }, { status: 400 });
  const id = `custom-${requestId.toLowerCase()}`;
  const path = `/rest/v1/services?id=eq.${encodeURIComponent(id)}&select=*`;
  const matches = (service: SupabaseService) => service.name === name && service.category === category && service.price_label === priceLabel && service.duration_minutes === durationMinutes && service.is_active === isActive && service.professional_key === "nurme";
  const result = (service: SupabaseService) => matches(service)
    ? Response.json({ service: mapService(service) }, { status: 201 })
    : Response.json({ error: "Esta solicitud ya guardó un servicio con otros datos. Cierra el formulario y revisa el catálogo antes de crear otro." }, { status: 409 });
  try {
    const existing = await supabaseRequest<SupabaseService[]>(path, { accessToken });
    if (existing[0]) return result(existing[0]);
    const last = await supabaseRequest<Array<{ sort_order: number }>>("/rest/v1/services?professional_key=eq.nurme&select=sort_order&order=sort_order.desc&limit=1", { accessToken });
    const rows = await supabaseRequest<SupabaseService[]>("/rest/v1/services?on_conflict=id&select=*", {
      method: "POST", accessToken,
      headers: { "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ id, name, category, price_label: priceLabel, duration_minutes: durationMinutes, duration_label: `${formatServiceDuration(durationMinutes)} aprox.`, is_active: isActive, professional_key: "nurme", sort_order: Math.min(Number(last[0]?.sort_order ?? 0) + 10, 2147483647) }),
    });
    // The same form ID makes a network retry or a double click harmless.
    const saved = rows[0] ?? (await supabaseRequest<SupabaseService[]>(path, { accessToken }))[0];
    if (!saved) throw new Error("Missing saved service");
    return result(saved);
  } catch {
    return Response.json({ error: "No se ha podido crear el servicio. Tus datos siguen en el formulario; vuelve a intentarlo." }, { status: 500 });
  }
}
