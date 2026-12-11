# Correos opcionales para reservas web

La casilla del paso «Tus datos» está desmarcada por defecto. Aceptarla exige un correo válido. La elección se guarda por reserva, no se hereda de la ficha de clienta ni se utiliza para publicidad.

- Confirmación al confirmar la reserva, con plantilla HTML y alternativa de texto.
- Recordatorio a las 24 horas anteriores al inicio, convertido desde `Atlantic/Canary`. El cron existente de cinco minutos procesa los trabajos vencidos; el envío puede retrasarse unos minutos o por una incidencia de Gmail.
- Con menos de 24 horas de antelación se genera solo confirmación.
- Cambios de horario, duración o servicio sustituyen los avisos pendientes. Cancelar retira el recordatorio y genera el correo de cancelación. Completar la cita o reasignarla a otra clienta retira los pendientes para no revelar datos ajenos.
- Desactivación mediante enlace privado con token aleatorio. Abrir el enlace no modifica datos: requiere pulsar el botón de desactivación. El token viaja en el fragmento de URL y el POST, nunca se incluye en el enlace de gestión de la cita.

## Envío y seguimiento

Se utiliza el permiso `gmail.send` ya autorizado por Nurme y su credencial cifrada. No se contrata ningún servicio nuevo. Los límites de Gmail se comparten con los avisos al centro. La aceptación de Gmail no prueba la llegada a la bandeja de entrada ni la notificación del dispositivo.

Panel → Avisos de reservas → **Correos a las clientas** muestra los últimos 30 trabajos: programado, aceptado, omitido, fallido o incierto. «Probar correo para clientas» envía la plantilla con datos ficticios únicamente a Nurme y no crea reservas.

Cada envío tiene un destinatario individual, nunca CC/BCC. Las tablas de suscripciones y trabajos tienen RLS sin acceso para `anon`/`authenticated`. Solo el servidor puede leer las direcciones, tokens y colas. El RPC público de reserva es intencionadamente `SECURITY DEFINER`: llama al flujo de reserva existente y registra la elección en la misma transacción; no permite consultar la cola ni cambiar el destinatario con un reintento. Los avisos del asesor sobre RLS sin políticas y este RPC público son decisiones revisadas, no concesiones de lectura pública.

Los trabajos usan bloqueo `SKIP LOCKED`, revisión de reserva, identificador de reclamación y arrendamiento. El servidor comprueba la revisión y la desactivación de nuevo tras refrescar el token de Google. Ante rechazo explícito transitorio se reintenta; ante una respuesta ambigua después de comenzar el envío se marca «Resultado sin confirmar», sin reenvío automático para evitar duplicados. Existe una pequeña ventana inevitable entre la última comprobación y la aceptación del proveedor si se cambia/cancela simultáneamente.

## Validación

- `npm run typecheck`, `npm run lint`, `npm run build`, `node --test tests/*.test.mjs`.
- `tests/customer-emails.sql`: transacción con rollback: consentimiento, normalización, reintentos, identidad, programación, cambios, cancelación, reclamaciones, resultado ambiguo, desactivación, reserva con menos de 24h, reasignación y horario estacional. No envía mensajes ni deja datos.
- `node tests/customer-email-preview.mjs --port 4190`: catálogo y reservas ficticios sin conexiones externas; vista de plantillas en `/__email/confirmed`, `/__email/reminder`, `/__email/modified`, `/__email/cancelled`.

Las reservas anteriores a la funcionalidad no se suscriben retroactivamente. Las citas creadas desde el panel no se suscriben sin la elección de la clienta.
