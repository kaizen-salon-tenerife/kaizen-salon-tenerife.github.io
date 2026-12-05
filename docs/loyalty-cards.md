# Tarjetas de fidelidad

## Uso del centro

1. Panel → Clientes → abrir ficha o historial.
2. Confirmar que el servicio ya se realizó. Si existe una cita realizada, elegirla para asociar el primer sello.
3. Pulsar **Invitar a la tarjeta · incluye 1 sello**.
4. Pulsar **Enviar invitación por WhatsApp**, revisar el mensaje y enviarlo. También se puede copiar el enlace. Crear la tarjeta no envía mensajes automáticamente.
5. La clienta abre el enlace y añade nombre y apellidos. Solo personaliza la tarjeta; no modifica su ficha administrativa.
6. Después de finalizar una nueva cita, abrir la cita realizada o la ficha de la clienta, seleccionar la cita y pulsar **Añadir sello**.
7. Con seis sellos, **Canjear recompensa**, indicar el servicio de regalo entregado y confirmar. Comienza el siguiente ciclo, conservando el historial.

El centro decide qué citas incluye en la promoción. El servicio de regalo se acuerda con Nurme. No se asigna automáticamente a todos los servicios ni se fija una recompensa concreta sin autorización. Un sello por cita, no por cada servicio dentro de esa cita. Reenviar la invitación conserva el mismo enlace y no suma sellos.

## Acceso de la clienta

El enlace privado usa un token aleatorio de 256 bits en el fragmento (`/mi-tarjeta#t=…`). El fragmento no viaja en las peticiones de navegación ni se usa como parámetro de consulta. La API recibe el token mediante POST y lo busca por SHA-256. El original se conserva cifrado en el servidor para poder reenviar la invitación. No publicar estos enlaces en redes ni herramientas de analítica.

La clienta puede conservar el mensaje, añadir la página a favoritos o guardar el acceso en su navegador personal mediante el botón explícito. Quitar el acceso del dispositivo no elimina los sellos. La tarjeta consulta el servidor al abrirse, al volver a primer plano y cada 20 segundos mientras es visible. No hay Wallet, nuevas suscripciones ni un proveedor adicional.

La primera apertura en cada navegador muestra una presentación animada. Cada sello nuevo se celebra una vez, también si se recibió mientras la página estaba cerrada. Se guarda únicamente el identificador de tarjeta, ciclo y claves de sellos ya vistos en `nurme-loyalty-seen:<id>`; esto no guarda el enlace privado ni permite acceder a la tarjeta. Con almacenamiento bloqueado se usa memoria temporal de la pestaña. Las animaciones respetan `prefers-reduced-motion`; la presentación se puede cerrar sin bloquear el formulario ni la tarjeta.

## Seguridad y persistencia

Las tablas tienen RLS, sin permisos para `anon` ni `authenticated`. Las funciones son `SECURITY INVOKER`, ejecutables solo por `service_role`. El Worker verifica el usuario y el perfil activo (Nurme o administración) antes de operar. Ninguna clave de servicio llega al navegador.

La consulta pública solo devuelve nombre de tarjeta, identificador, ciclo, progreso, fechas de los sellos y número de recompensas; no devuelve teléfonos, correos, citas, tratamientos ni notas internas. Activar la tarjeta no suscribe a publicidad. El enlace funciona como credencial privada de lectura y activación; no concede permiso para sellar ni canjear.

Invitar, sellar y canjear usan bloqueos de fila y restricciones únicas en Postgres. Las invitaciones repetidas no suman otro primer sello, una cita no suma dos veces y un reintento de canje incluye el ciclo esperado para no afectar una tarjeta posterior.

## Verificación y publicación

- `npm run lint`, `npm run typecheck`, `npm run build`, `node --test tests/*.test.mjs`.
- `tests/loyalty.sql` usa fixtures transaccionales y termina en ROLLBACK; prueba invitación repetida, activación, aislamiento de la ficha, seis sellos, rechazo del séptimo, citas canceladas/pendientes/de otra clienta y canje repetido.
- `node tests/loyalty-preview.mjs --port 4184` sirve una prueba interactiva local con red de Supabase simulada. Solo contiene datos ficticios y no usa credenciales reales.
- `/mi-tarjeta/ejemplo` muestra tarjetas de demostración sin datos ni sellos reales.
- La migración `20261205131837_loyalty_cards.sql` es aditiva y compatible con el Worker anterior; aplicar antes de publicar este Worker. Usa las claves de servidor ya configuradas para Supabase y cifrado, sin nuevos secretos.
