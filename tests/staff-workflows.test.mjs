import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, writeFile } from "node:fs/promises";

// All Supabase requests are intercepted in this process. No real credentials,
// authentication, database writes or changes to production accounts occur.
const profile = { id: "fixture-user", email: "fixture@example.invalid", display_name: "Nurme Martín", role: "professional", professional_key: "nurme", is_active: true, must_change_password: false };
const service = { id: "manicure-tradicional", name: "Manicura tradicional", category: "Manicura y uñas", duration_minutes: 30, duration_label: "30 min aprox.", price_label: "20 €", professional_key: "nurme", is_active: true, sort_order: 20 };
const appointment = { id: "fixture-appointment", client_id: "fixture-client", professional_key: "nurme", service_name: "Manicura tradicional", starts_at: "2099-10-08T10:00:00", ends_at: "2099-10-08T10:30:00", status: "confirmed", notes: "", status_reason: "", completed_at: null, booking_request_id: null };
const client = { id: "fixture-client", name: "Clienta de prueba", phone: "", email: "", notes: "", primary_professional_key: "nurme", is_test: true, is_blocked: false, block_reason: "", blocked_at: null };
let conflict = false;
let blockedTime = false;
const ruleId = "abcd1234-1111-4111-8111-111111111111";
let hiddenAppointment = false;
const calls = [];
const createdServices = [];
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  assert.ok(url.hostname.endsWith(".supabase.co"), "Unexpected external request blocked");
  calls.push({ path: url.pathname, params: url.searchParams, method: options.method ?? "GET", payload: options.body ? JSON.parse(options.body) : null, headers: options.headers });
  if (url.pathname === "/auth/v1/token") return Response.json({ access_token: "fixture-access", refresh_token: "fixture-refresh", expires_in: 3600, user: { id: profile.id } });
  // Deliberately misleading metadata must never determine authorization.
  if (url.pathname === "/auth/v1/user") return Response.json({ id: profile.id, email: profile.email, user_metadata: { role: "owner" } });
  if (url.pathname === "/auth/v1/logout") return Response.json({});
  if (url.pathname === "/rest/v1/staff_profiles") return Response.json(url.searchParams.get("is_active") === "eq.true" && !profile.is_active ? [] : [profile]);
  if (url.pathname === "/rest/v1/services") {
    if (options.method === "POST") {
      const body = JSON.parse(options.body);
      if (createdServices.some(item => item.id === body.id)) return Response.json([]);
      const saved = { ...body, created_at: "2026-12-11T12:00:00Z", updated_at: "2026-12-11T12:00:00Z" };
      createdServices.push(saved); return Response.json([saved]);
    }
    if (options.method === "PATCH") return Response.json([{...service,...JSON.parse(options.body)}]);
    let rows = [service, ...createdServices];
    const id = url.searchParams.get("id");
    if (id?.startsWith("eq.")) rows = rows.filter(item => item.id === id.slice(3));
    if (url.searchParams.get("is_active") === "eq.true") rows = rows.filter(item => item.is_active);
    if (url.searchParams.get("select") === "sort_order") rows = rows.sort((a,b) => b.sort_order-a.sort_order).slice(0,1);
    return Response.json(rows);
  }
  if (url.pathname === "/rest/v1/clients") return Response.json([client]);
  if (url.pathname === "/rest/v1/appointments") {
    if (options.method === "POST" || options.method === "PATCH") return Response.json([appointment]);
    if (url.searchParams.get("select") === "id") return Response.json(conflict ? [{ id: "busy" }] : []);
    if (hiddenAppointment) return Response.json([]);
    return Response.json([appointment]);
  }
  if (url.pathname === "/rest/v1/client_professionals") return Response.json([]);
  if (url.pathname === "/rest/v1/rpc/booking_busy_intervals") return Response.json([]);
  if (url.pathname === "/rest/v1/rpc/create_public_booking_with_email") return Response.json({ ok: true, reference: "fixture-booking", appointmentCount: 1 });
  if (url.pathname === "/rest/v1/rpc/schedule_intervals") return Response.json(blockedTime ? [{ professional_key: "nurme" }] : []);
  if (url.pathname === "/rest/v1/rpc/skip_schedule_date") return Response.json(true);
  if (url.pathname === "/rest/v1/schedule_rules") {
    if (options.method === "POST") return Response.json([{ ...JSON.parse(options.body), id: ruleId, excluded_dates: [] }]);
    if (options.method === "DELETE") return Response.json([{ id: ruleId }]);
    return Response.json([]);
  }
  if (["schedule_blocks", "booking_requests", "treatment_records", "payments", "whatsapp_notifications"].some((table) => url.pathname === `/rest/v1/${table}`)) return Response.json([]);
  throw new Error(`Unmocked request blocked: ${url.pathname}`);
};
// Vinext captures fetch when its module initializes; install mocks first.
const { default: worker } = await import("../dist/server/index.js");
const env = { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
function request(path, method = "GET", payload, cookie = "mb_beauty_access_token=fixture-access; mb_beauty_refresh_token=fixture-refresh") {
  return worker.fetch(new Request(`http://localhost${path}`, { method, headers: { origin: "http://localhost", cookie, "Content-Type": "application/json" }, ...(payload ? { body: JSON.stringify(payload) } : {}) }), env, ctx);
}
const booking = { clientId: client.id, professionalId: "sarai", serviceName: service.name, date: "2099-10-08", time: "10:00", duration: 30, notes: "" };

test("schedule rules use inclusive dates, optional end and individual day exceptions", async () => {
  const block = { title: "Almuerzo", startDate: "2027-01-01", startTime: "13:30", endTime: "14:30", professionalId: "nurme" };
  const path = "/api/schedule-blocks";
  const weekly = { ...block, mode: "weekly", weekdays: [1, 3, 5] };
  const result = await request(path, "POST", weekly);
  assert.equal(result.status, 201);
  const { rule } = (await result.json()).block;
  assert.equal(rule.last_day, null);
  assert.deepEqual(rule.weekdays, [1, 3, 5]);
  const range = await request(path, "POST", { ...block, mode: "range", endDate: "2027-01-08" });
  assert.equal(range.status, 201);
  const saved = (await range.json()).block.rule;
  assert.equal(saved.last_day, "2027-01-08");
  assert.deepEqual(saved.weekdays, [1, 2, 3, 4, 5]);
  assert.equal((await request(path + "/" + ruleId + "?scope=day&date=2027-01-07", "DELETE")).status, 200);
  assert.deepEqual(calls.at(-1).payload, { p_id: ruleId, p_day: "2027-01-07" });
  assert.equal((await request(path + "/" + ruleId + "?scope=series", "DELETE")).status, 200);
  assert.equal(calls.at(-1).path, "/rest/v1/schedule_rules");
  for (const change of [{ mode: "range" }, { weekdays: [] }, { weekdays: [6] }, { startDate: "2027-02-31" },
    { startTime: "13:38" }, { endTime: "13:30" }, { endDate: "2026-12-31" }, { startDate: "2027-01-02", endDate: "2027-01-03" }]) {
    assert.equal((await request(path, "POST", { ...weekly, ...change })).status, 400);
  }
});

test("lunch prevents new staff bookings and moves but preserves an existing appointment", async () => {
  blockedTime = true;
  try {
    assert.equal((await request("/api/appointments", "POST", booking)).status, 409);
    assert.deepEqual(calls.findLast(c => c.path.endsWith("schedule_intervals")).payload, { p_day: booking.date });
    const path = "/api/appointments/" + appointment.id;
    assert.equal((await request(path, "PATCH", { ...booking, time: "10:15" })).status, 409);
    assert.equal((await request(path, "PATCH", { ...booking, notes: "Sin cambio horario" })).status, 200);
  } finally { blockedTime = false; }
});

test("web email notifications require explicit consent and validate recipient before booking",async()=>{
  const payload={requestId:"11111111-1111-4111-8111-111111111111",serviceIds:[service.id],preferredProfessional:"nurme",startsAt:"2099-10-08T10:00:00",name:"Clienta de prueba",phone:"600000001",privacyAccepted:true,emailConsent:true,email:"  ANA+reserva@example.com  "};
  const r=await request("/api/booking-requests","POST",payload);assert.equal(r.status,201);
  const call=calls.findLast(c=>c.path.endsWith('/create_public_booking_with_email'));
  assert.equal(call.payload.p_email_consent,true);assert.equal(call.payload.p_email,'ana+reserva@example.com');
  const before=calls.length;
  assert.equal((await request("/api/booking-requests","POST",{...payload,email:"bad@"})).status,400);
  assert.equal(calls.length,before);
  assert.equal((await request("/api/booking-requests","POST",{...payload,emailConsent:false,email:"bad@"})).status,201);
  assert.equal(calls.findLast(c=>c.path.endsWith('/create_public_booking_with_email')).payload.p_email,'');
});

test("login and refresh retain protected session cookies (mock Supabase)", async () => {
  for (const path of ["/api/auth/login", "/api/auth/refresh"]) {
    const response = await request(path, "POST", { email: profile.email, password: "fixture-only" });
    assert.equal(response.status, 200);
    const cookies = response.headers.get("set-cookie");
    assert.match(cookies, /mb_beauty_access_token=fixture-access/);
    assert.match(cookies, /HttpOnly/);
    assert.match(cookies, /SameSite=Strict/);
  }
});

test("persisted session renders Nurme's agenda and responsibility labels", async () => {
  for (let i = 0; i < 2; i++) {
    const response = await request("/panel");
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /MB Nurme Beauty/);
    assert.match(html, /Propietaria/);
    assert.match(html, /Manuel · Administrador/);
    assert.doesNotMatch(html, /superadministrador|migración de acceso/);
    assert.match(html, /Agenda/);
    assert.doesNotMatch(html, /logo-kaizen|Kaizen/);
    if (i === 0) { await mkdir("outputs", { recursive: true }); await writeFile("outputs/panel-preview.html", html); }
  }
});

test("Manuel's administrative panel retains historical staff workflows", async () => {
  const original = { ...profile };
  Object.assign(profile, { professional_key: "adminleon", role: "admin", display_name: "Manuel" });
  try {
    const response = await request("/panel");
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Clientes|Clientas/);
    assert.match(html, /Agenda/);
    assert.match(html, /Citas pendientes/);
    assert.match(html, /Servicios/);
    assert.match(html, /Administrador/);
    await mkdir("outputs", { recursive: true });
    await writeFile("outputs/admin-preview.html", html);
  } finally { Object.assign(profile, original); }
});

test("Nurme's owner profile unlocks management and inactive staff cannot access the panel", async () => {
  const original = { ...profile };
  try {
    profile.role = "owner";
    const response = await request("/panel");
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Resumen/);
    assert.match(html, /Equipo/);
    assert.match(html, /Propietaria/);
    assert.doesNotMatch(html, /superadministrador|migración de acceso/);
    Object.assign(profile, { professional_key: "sarai", is_active: false });
    const denied = await request("/panel");
    assert.equal(denied.status, 307);
    assert.match(denied.headers.get("location"), /panel\/acceso/);
    assert.equal((await request("/api/services/manicure-tradicional", "PATCH", { priceLabel: "25 €", durationMinutes: 30, isActive: true })).status, 403);
  } finally { Object.assign(profile, original); }
});

test("first-access session still redirects to required password change", async () => {
  profile.must_change_password = true;
  try {
    const response = await request("/panel");
    assert.equal(response.status, 307);
    assert.match(response.headers.get("location"), /cambiar-clave/);
  } finally { profile.must_change_password = false; }
});

test("appointment creation preserves staff-profile authorization, ignoring editable metadata", async () => {
  calls.length = 0;
  const response = await request("/api/appointments", "POST", booking);
  assert.equal(response.status, 201);
  const write = calls.find((call) => call.path === "/rest/v1/appointments" && call.method === "POST");
  assert.equal(write.payload.professional_key, "nurme");
  assert.equal(write.headers.Authorization, "Bearer fixture-access");
});

test("overlapping appointments are rejected before a database write", async () => {
  calls.length = 0; conflict = true;
  try {
    const response = await request("/api/appointments", "POST", booking);
    assert.equal(response.status, 409);
    assert.ok(!calls.some((call) => call.path === "/rest/v1/appointments" && call.method === "POST"));
  } finally { conflict = false; }
});

test("panel appointments preserve multiple service names and quarter-hour durations", async () => {
  const names = ["Manicura tradicional", "Pedicura", "Higiene facial", "Tratamiento personalizado ".repeat(10)].join(" + ");
  for (const duration of [75, 105]) {
    calls.length = 0;
    assert.equal((await request("/api/appointments", "POST", { ...booking, serviceName: names, duration })).status, 201);
    const write = calls.find((call) => call.path === "/rest/v1/appointments" && call.method === "POST");
    assert.equal(write.payload.service_name, names.trim());
    assert.equal(write.payload.ends_at, duration === 75 ? "2099-10-08T11:15:00" : "2099-10-08T11:45:00");
  }
});

test("appointment editing continues to use authenticated user's professional key", async () => {
  calls.length = 0;
  const response = await request("/api/appointments/fixture-appointment", "PATCH", { ...booking, notes: "Edición simulada" });
  assert.equal(response.status, 200);
  const write = calls.find((call) => call.path === "/rest/v1/appointments" && call.method === "PATCH");
  assert.equal(write.payload.professional_key, "nurme");
});

test("appointments hidden by RLS cannot be edited", async () => {
  hiddenAppointment = true;
  try { assert.equal((await request("/api/appointments/hidden", "PATCH", booking)).status, 404); }
  finally { hiddenAppointment = false; }
});

test("cancellation requires a reason and preserves the appointment history", async () => {
  calls.length = 0;
  assert.equal((await request("/api/appointments/fixture-appointment", "PATCH", { status: "cancelled", statusReason: "" })).status, 400);
  assert.ok(!calls.some((call) => call.path === "/rest/v1/appointments" && call.method === "PATCH"));
  assert.equal((await request("/api/appointments/fixture-appointment", "PATCH", { status: "cancelled", statusReason: "La clienta solicitó cancelar" })).status, 200);
  const write = calls.find((call) => call.path === "/rest/v1/appointments" && call.method === "PATCH");
  assert.equal(write.payload.status, "cancelled");
  assert.equal(write.payload.status_reason, "La clienta solicitó cancelar");
  assert.equal(write.payload.hold_expires_at, null);
  assert.ok(!calls.some((call) => call.method === "DELETE"));
});

test("cancelled appointments disappear from the agenda time grid", async () => {
  const previousStatus = appointment.status;
  try {
    appointment.status = "confirmed";
    // Bring the fixture into the displayed week without changing stored data.
    const today = new Date();
    today.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const originalStart = appointment.starts_at, originalEnd = appointment.ends_at;
    try {
      appointment.starts_at = `${date}T10:00:00`;
      appointment.ends_at = `${date}T10:30:00`;
      assert.match(await (await request("/panel")).text(), /class="calendar-event calendar-appointment/);
      appointment.status = "cancelled";
      assert.doesNotMatch(await (await request("/panel")).text(), /class="calendar-event calendar-appointment/);
    } finally { appointment.starts_at = originalStart; appointment.ends_at = originalEnd; }
  } finally { appointment.status = previousStatus; }
});

test("public reservation retains availability check and existing RPC payload", async () => {
  const availability = await request("/api/availability?date=2099-10-08&services=manicure-tradicional&professional=nurme");
  assert.equal(availability.status, 200);
  const { slots } = await availability.json();
  assert.ok(slots.length > 0);
  const response = await request("/api/booking-requests", "POST", { requestId: "00000000-0000-4000-8000-000000000001", serviceIds: [service.id], preferredProfessional: "nurme", startsAt: slots[0].startsAt, name: "Prueba local", phone: "600000000", privacyAccepted: true, waitlist: false }, "");
  assert.equal(response.status, 201);
  assert.equal((await response.json()).reference, "fixture-booking");
});

test("Saturday is closed publicly and only Nurme can create or reschedule exceptions", async () => {
  const original = { ...profile };
  const saturday = { ...booking, professionalId: "nurme", date: "2099-10-10" };
  try {
    const availability = await request("/api/availability?date=2099-10-10&services=manicure-tradicional&professional=nurme");
    assert.equal(availability.status, 200);
    const result = await availability.json();
    assert.deepEqual(result.slots, []);
    assert.equal(result.reason, "closed");
    assert.match(result.message, /sábados/);
    calls.length = 0;
    const publicBooking = await request("/api/booking-requests", "POST", { requestId: "00000000-0000-4000-8000-000000000001", serviceIds: [service.id], preferredProfessional: "nurme", startsAt: "2099-10-10T10:00:00", name: "Prueba", phone: "600000000", privacyAccepted: true });
    assert.equal(publicBooking.status, 409);
    assert.ok(!calls.some(call => call.path === "/rest/v1/rpc/create_public_booking_with_email"));
    profile.role = "owner";
    assert.equal((await request("/api/appointments", "POST", saturday)).status, 201);
    assert.equal((await request("/api/appointments/fixture-appointment", "PATCH", saturday)).status, 200);
    Object.assign(profile, { professional_key: "adminleon", role: "admin" });
    calls.length = 0;
    assert.equal((await request("/api/appointments", "POST", saturday)).status, 400);
    assert.equal((await request("/api/appointments/fixture-appointment", "PATCH", saturday)).status, 400);
    assert.ok(!calls.some(call => call.path === "/rest/v1/appointments" && ["POST", "PATCH"].includes(call.method)));
    Object.assign(profile, { professional_key: "nurme", role: "owner" });
    assert.equal((await request("/api/appointments", "POST", { ...saturday, date: "2099-10-11" })).status, 400);
  } finally { Object.assign(profile, original); }
});

test("public and staff booking use 09:00–19:00 and require the whole treatment to fit", async () => {
  const response = await request("/api/availability?date=2099-10-08&services=manicure-tradicional&professional=nurme");
  const { slots } = await response.json();
  assert.equal(slots[0].startsAt, "2099-10-08T09:00:00");
  assert.equal(slots.at(-1).startsAt, "2099-10-08T18:30:00");
  for (const time of ["09:00", "18:30"]) {
    assert.equal((await request("/api/appointments", "POST", { ...booking, time })).status, 201);
    assert.equal((await request("/api/appointments/fixture-appointment", "PATCH", { ...booking, time })).status, 200);
    assert.equal((await request("/api/booking-requests", "POST", { requestId: "00000000-0000-4000-8000-000000000001", serviceIds: [service.id], preferredProfessional: "nurme", startsAt: `2099-10-08T${time}:00`, name: "Prueba", phone: "600000000", privacyAccepted: true })).status, 201);
  }
  assert.equal((await request("/api/appointments", "POST", { ...booking, time: "18:45", duration: 15 })).status, 201);
  for (const time of ["08:45", "18:45", "19:00"]) {
    assert.equal((await request("/api/appointments", "POST", { ...booking, time })).status, 400);
    assert.equal((await request("/api/appointments/fixture-appointment", "PATCH", { ...booking, time })).status, 400);
    calls.length = 0;
    assert.equal((await request("/api/booking-requests", "POST", { requestId: "00000000-0000-4000-8000-000000000001", serviceIds: [service.id], preferredProfessional: "nurme", startsAt: `2099-10-08T${time}:00`, name: "Prueba", phone: "600000000", privacyAccepted: true })).status, 409);
    assert.ok(!calls.some(call => call.path === "/rest/v1/rpc/create_public_booking_with_email"));
  }
});

test("logout calls Auth and clears persistent session cookies", async () => {
  calls.length = 0;
  const response = await request("/api/auth/logout", "POST");
  assert.equal(response.status, 200);
  assert.ok(calls.some((call) => call.path === "/auth/v1/logout"));
  assert.match(response.headers.get("set-cookie"), /Max-Age=0/);
});

test("Nurme can save her service prices and durations with her professional account", async () => {
  calls.length = 0;
  const response = await request(`/api/services/${service.id}`, "PATCH", { durationMinutes: 45, priceLabel: "23 €", isActive: true });
  assert.equal(response.status, 200);
  const write = calls.find(call => call.path === "/rest/v1/services" && call.method === "PATCH");
  assert.equal(write.payload.price_label, "23 €");
  assert.equal(write.payload.duration_minutes, 45);
  assert.equal(write.headers.Authorization, "Bearer fixture-access");
});

test("service editing rejects other professionals and Nurme editing another catalog", async () => {
  const originalProfile = { ...profile };
  const originalKey = service.professional_key;
  const payload = { durationMinutes: 30, priceLabel: "20 €", isActive: true };
  try {
    profile.professional_key = "yeroha";
    calls.length = 0;
    assert.equal((await request(`/api/services/${service.id}`, "PATCH", payload)).status, 403);
    assert.ok(!calls.some(call => call.method === "PATCH"));
    Object.assign(profile, originalProfile);
    service.professional_key = "yeroha";
    calls.length = 0;
    assert.equal((await request(`/api/services/${service.id}`, "PATCH", payload)).status, 403);
    assert.ok(!calls.some(call => call.method === "PATCH"));
  } finally {
    Object.assign(profile, originalProfile);
    service.professional_key = originalKey;
  }
});

test("service rename validates the name, retains catalog identity and does not change appointment history",async()=>{
  calls.length=0;
  const payload={name:"  Manicura   personalizada  ",durationMinutes:30,priceLabel:"20 €",isActive:true};
  const response=await request(`/api/services/${service.id}`,"PATCH",payload);
  assert.equal(response.status,200);
  const renamed=(await response.json()).service;
  assert.equal(renamed.name,"Manicura personalizada");assert.equal(renamed.id,service.id);
  const writes=calls.filter(c=>c.method==="PATCH");assert.equal(writes.length,1);assert.equal(writes[0].path,"/rest/v1/services");assert.equal(writes[0].payload.name,"Manicura personalizada");
  for(const name of [""," ","A","x".repeat(121),null,123]){
    calls.length=0;assert.equal((await request(`/api/services/${service.id}`,"PATCH",{...payload,name})).status,400);
    assert.ok(!calls.some(c=>c.method==="PATCH"));
  }
  calls.length=0;
  const oldPayload={durationMinutes:payload.durationMinutes,priceLabel:payload.priceLabel,isActive:payload.isActive};
  assert.equal((await request(`/api/services/${service.id}`,"PATCH",oldPayload)).status,200);
  assert.ok(!Object.hasOwn(calls.find(c=>c.method==="PATCH").payload,'name'));
});

const newService = { requestId: "00000000-0000-4000-8000-000000000101", name: "Masaje facial de prueba", category: "Categoría nueva", priceLabel: "Desde 25 €", durationMinutes: 45, isActive: false, professionalKey: "sarai" };
test("Nurme creates a hidden service with a new category and a quarter-hour duration", async () => {
  calls.length = 0;
  const response = await request("/api/services", "POST", newService);
  assert.equal(response.status, 201);
  const saved = (await response.json()).service;
  assert.equal(saved.name, newService.name); assert.equal(saved.category, newService.category);
  assert.equal(saved.durationMinutes,45); assert.equal(saved.isActive,false); assert.equal(saved.professionalKey,"nurme");
  const write = calls.find(call => call.path === "/rest/v1/services" && call.method === "POST");
  assert.equal(write.headers.Authorization,"Bearer fixture-access");
  assert.equal(write.payload.duration_label,"45 min aprox.");
  assert.match(write.headers.Prefer,/ignore-duplicates/);
  const publicCatalog = await request("/api/services");
  assert.ok(!(await publicCatalog.json()).services.some(item => item.id === saved.id));
});
test("retrying a service creation is idempotent and cannot overwrite a saved service", async () => {
  calls.length = 0;
  assert.equal((await request("/api/services","POST",newService)).status,201);
  assert.ok(!calls.some(call => call.path === "/rest/v1/services" && call.method === "POST"));
  assert.equal((await request("/api/services","POST",{...newService,name:"Cambio posterior"})).status,409);
});
test("administration can create available services that appear in the public catalog", async () => {
  const original = {...profile};
  try {
    Object.assign(profile,{professional_key:"adminleon",role:"admin"});
    const response = await request("/api/services","POST",{...newService,requestId:"00000000-0000-4000-8000-000000000102",name:"Servicio disponible",isActive:true});
    assert.equal(response.status,201);
    const id = (await response.json()).service.id;
    assert.ok((await (await request("/api/services")).json()).services.some(item => item.id === id));
  } finally {Object.assign(profile,original);}
});
test("service creation rejects missing sessions, unauthorized staff, invalid fields and cross-origin requests", async () => {
  assert.equal((await request("/api/services","POST",newService,"")).status,401);
  const original = {...profile};
  try { profile.professional_key="yeroha"; calls.length=0; assert.equal((await request("/api/services","POST",newService)).status,403); assert.ok(!calls.some(call=>call.method==="POST")); }
  finally {Object.assign(profile,original);}
  for (const change of [{name:""},{name:123},{name:"x".repeat(121)},{category:""},{category:"x".repeat(81)},{priceLabel:""},{priceLabel:"x".repeat(41)},{durationMinutes:20},{durationMinutes:0},{durationMinutes:495},{durationMinutes:"45"},{isActive:"false"},{requestId:"invalid"}]) {
    calls.length=0; assert.equal((await request("/api/services","POST",{...newService,...change})).status,400);
    assert.ok(!calls.some(call=>call.path==="/rest/v1/services"&&call.method==="POST"));
  }
  const response=await worker.fetch(new Request("http://localhost/api/services",{method:"POST",headers:{origin:"https://invalid.example",cookie:"mb_beauty_access_token=fixture-access","Content-Type":"application/json"},body:JSON.stringify(newService)}),env,ctx);
  assert.equal(response.status,403);
});
