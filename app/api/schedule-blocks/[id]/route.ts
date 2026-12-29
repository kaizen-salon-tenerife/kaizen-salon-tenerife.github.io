import {
  getCurrentStaffAccessToken,
  getCurrentStaffUser,
  hasValidOrigin,
} from "@/lib/staff-auth";
import { validDay } from "@/lib/schedule-rules";
import { supabaseRequest } from "@/lib/supabase";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasValidOrigin(request)) {
    return Response.json({ error: "Solicitud no válida." }, { status: 403 });
  }
  const [user, accessToken] = await Promise.all([
    getCurrentStaffUser(),
    getCurrentStaffAccessToken(),
  ]);
  if (!user || !accessToken) {
    return Response.json({ error: "Sesión no válida." }, { status: 401 });
  }
  const { id } = await context.params;
  const search = new URL(request.url).searchParams;
  const scope = search.get("scope") ?? "single";
  if (!["day", "series", "single"].includes(scope) || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    return Response.json({ error: "Bloqueo no válido." }, { status: 400 });
  }
  if (scope === "day") {
    const day = search.get("date") ?? "";
    if (!validDay(day)) return Response.json({ error: "Fecha no válida." }, { status: 400 });
    const changed = await supabaseRequest<boolean>("/rest/v1/rpc/skip_schedule_date", {
      accessToken, method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p_id: id, p_day: day }),
    });
    if (!changed) return Response.json({ error: "No hay un bloqueo disponible ese día." }, { status: 404 });
    return Response.json({ ok: true });
  }
  const params = new URLSearchParams({ id: `eq.${id}`, select: "id" });
  if (user.role !== "owner") params.set("professional_key", `eq.${user.id}`);
  const deleted = await supabaseRequest<Array<{ id: string }>>(
    `/rest/v1/${scope === "series" ? "schedule_rules" : "schedule_blocks"}?${params}`,
    {
      method: "DELETE",
      accessToken,
      headers: { Prefer: "return=representation" },
    },
  );
  if (!deleted.length) {
    return Response.json({ error: "No tienes acceso a ese bloqueo." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
