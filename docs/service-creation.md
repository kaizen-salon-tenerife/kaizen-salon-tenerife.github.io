# Crear servicios desde el panel

En Servicios, **Nuevo servicio** abre un formulario para indicar nombre, categoría existente o nueva, precio mostrado, duración de 15 minutos a 8 horas en pasos de 15 minutos y disponibilidad. El botón dorado queda fijo sobre la navegación inferior en móvil. El formulario enfoca el primer campo, conserva los datos en caso de error y limita el foco al diálogo.

Al guardar se muestra un aviso y el servicio aparece inmediatamente en su categoría, sin abandonar Servicios. Todos los nuevos servicios se asignan a Nurme. Los ocultos se conservan en el panel y no aparecen en la reserva pública. Las categorías nuevas también se muestran en las reservas de clientas.

`POST /api/services` exige sesión activa y el mismo permiso que la edición del catálogo. Usa el token de la sesión y RLS, sin claves de servicio. Un UUID por formulario y la clave primaria del servicio evitan duplicados por reintentos; un reintento con otros datos no sobrescribe el servicio guardado. La migración aditiva `20261211113518_nurme_create_services.sql` permite a Nurme crear exclusivamente servicios de su catálogo, incluso con un perfil profesional; administración mantiene su política existente.

Verificación: typecheck, lint, build y pruebas Node; `tests/service-creation.sql` verifica los permisos y termina en ROLLBACK. `node tests/service-creation-preview.mjs --port 4186` sirve una prueba interactiva local con datos ficticios y sin peticiones reales a Supabase. Abrir mediante `http://localhost:4186/panel` para mantener el mismo origen que el servidor de QA.
