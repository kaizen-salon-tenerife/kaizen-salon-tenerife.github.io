import {
  getCurrentStaffAccessToken,
  getCurrentStaffUser,
  hasValidOrigin,
} from "@/lib/staff-auth";
import { isQuarterHour } from "@/lib/appointment-access";
import { ruleBlock, validDay, type RuleRecord } from "@/lib/schedule-rules";
import { isValidLocalDateTime, isWithinOpeningHours } from "@/lib/schedule";
import { supabaseRequest } from "@/lib/supabase";

type BlockRow = {
  id: string; professional_key: string | null; title: string;
  starts_at: string; ends_at: string; is_all_day: boolean;
};

export async function POST(request: Request) {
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
  const payload = (await request.json().catch(() => null)) as {
    mode?: string; weekdays?: number[];
    professionalId?: string; title?: string; startDate?: string; endDate?: string;
    startTime?: string; endTime?: string; allDay?: boolean; scope?: "professional" | "center";
  } | null;
  const centerWide = user.role === "owner" && payload?.scope === "center";
  const professionalKey = centerWide
    ? null
    : user.role === "owner" ? payload?.professionalId ?? "" : user.id;
  const title = typeof payload?.title === "string" ? payload.title.trim().slice(0, 80) : "";
  const startDate = payload?.startDate ?? "";
  const allDay = payload?.allDay === true;
  const mode = allDay ? "single" : payload?.mode ?? "single";
  const endDate = allDay || mode !== "single" ? payload?.endDate || null : startDate;
  const start = payload?.startTime ?? "";
  const end = payload?.endTime ?? "";
  if (!title || !validDay(startDate) || (endDate && (!validDay(endDate) || endDate < startDate))
    || !["single", "weekly", "range"].includes(mode) || (mode === "range" && !endDate)
    || (!allDay && (centerWide || !isQuarterHour(start) || !isQuarterHour(end) || end <= start))) {
    return Response.json({ error: "Revisa el motivo, las fechas y las horas del bloqueo." }, { status: 400 });
  }

  if (mode !== "single") {
    const weekdays = mode === "range" ? [1, 2, 3, 4, 5]
      : Array.isArray(payload?.weekdays) ? [...new Set(payload.weekdays)] : [];
    const first = new Date(startDate).getUTCDay();
    const span = endDate ? (Date.parse(endDate) - Date.parse(startDate)) / 86400000 : Infinity;
    if (professionalKey !== "nurme" || start < "09:00" || end > "19:00"
      || weekdays.some(day => !Number.isInteger(day) || day < 1 || day > 5)
      || !weekdays.some(day => (day - first + 7) % 7 <= span)) {
      return Response.json({ error: "Elige al menos un día laborable dentro de las fechas y un horario entre las 09:00 y las 19:00." }, { status: 400 });
    }
    try {
      const [row] = await supabaseRequest<RuleRecord[]>(
        "/rest/v1/schedule_rules?select=id,professional_key,title,first_day,last_day,weekdays,from_time,to_time,excluded_dates",
        {
          method: "POST", accessToken,
          headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({
            professional_key: professionalKey, title, first_day: startDate, last_day: endDate,
            weekdays, from_time: start, to_time: end,
          }),
        },
      );
      return Response.json({ block: ruleBlock(row, "Nurme") }, { status: 201 });
    } catch {
      return Response.json({ error: "No se ha podido guardar el bloqueo repetido." }, { status: 500 });
    }
  }
  const startsAt = allDay
    ? `${startDate}T00:00:00`
    : `${startDate}T${payload?.startTime ?? ""}:00`;
  const endsAt = allDay
    ? `${addOneDay(endDate || startDate)}T00:00:00`
    : `${endDate}T${payload?.endTime ?? ""}:00`;

  if (
    (!professionalKey && !centerWide) || !title || (centerWide && !allDay) ||
    !isValidLocalDateTime(startsAt) || !isValidLocalDateTime(endsAt) ||
    endsAt <= startsAt || (!allDay && !isWithinOpeningHours(startsAt, endsAt))
  ) {
    return Response.json({
      error: allDay
        ? "Revisa las fechas del bloqueo."
        : "El bloqueo debe estar dentro del horario de MB Nurme Beauty.",
    }, { status: 400 });
  }

  const appointmentParams = new URLSearchParams({
    select: "id",
    status: "in.(pending,confirmed)",
    starts_at: `lt.${endsAt}`,
    ends_at: `gt.${startsAt}`,
  });
  if (professionalKey) appointmentParams.set("professional_key", `eq.${professionalKey}`);
  const blockParams = new URLSearchParams({
    select: "id",
    starts_at: `lt.${endsAt}`,
    ends_at: `gt.${startsAt}`,
  });
  blockParams.set(
    "or",
    centerWide
      ? "(professional_key.is.null)"
      : `(professional_key.eq.${professionalKey},professional_key.is.null)`,
  );

  const [appointmentOverlap, blockOverlap] = await Promise.all([
    supabaseRequest<Array<{ id: string }>>(`/rest/v1/appointments?${appointmentParams}`, { accessToken }),
    supabaseRequest<Array<{ id: string }>>(`/rest/v1/schedule_blocks?${blockParams}`, { accessToken }),
  ]);
  if (appointmentOverlap.length) {
    return Response.json({
      error: centerWide
        ? "Hay citas en ese día. Reprográmalas o cancélalas antes de cerrar el centro."
        : "Ya existe una cita en ese periodo. Modifícala o cancélala antes.",
    }, { status: 409 });
  }
  if (blockOverlap.length) {
    return Response.json({ error: "Ese periodo ya está bloqueado." }, { status: 409 });
  }

  try {
    const rows = await supabaseRequest<BlockRow[]>("/rest/v1/schedule_blocks?select=*", {
      method: "POST",
      accessToken,
      headers: { "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({
        professional_key: professionalKey,
        title,
        starts_at: startsAt,
        ends_at: endsAt,
        is_all_day: allDay,
        created_by: user.authId,
      }),
    });
    const block = rows[0];
    return Response.json({
      block: {
        id: block.id,
        professionalId: block.professional_key,
        professional: block.professional_key ? "Nurme" : "Todo el centro",
        title: block.title,
        startsAt: block.starts_at,
        endsAt: block.ends_at,
        isAllDay: block.is_all_day,
      },
    }, { status: 201 });
  } catch {
    return Response.json({ error: "No se ha podido bloquear ese horario." }, { status: 500 });
  }
}
function addOneDay(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
