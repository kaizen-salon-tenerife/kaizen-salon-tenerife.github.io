# Estudio virtual de uñas

Ruta pública `/disena-tus-unas`, acceso destacado en navegación de escritorio y móvil, acceso en la portada y bloque introductorio propio.

La mano virtual de aspecto fotográfico permanece fija y solo cambian las uñas. Se renderiza en el dispositivo sin emplear la cámara, subir fotos ni solicitar generación de imágenes en tiempo real.

Opciones: tradicional, semipermanente, Softgel y acrílico; formas almendrada, ovalada, cuadrada, bailarina y stiletto; largos S/M/L/XL; 30 tonos y selector de color; acabados brillo, mate, perlado y purpurina; 9 decoraciones. Se pueden editar todas las uñas o una sola. El selector de técnica registra la intención: no calcula precios ni confirma disponibilidad de materiales. Nurme confirma la viabilidad de la idea.

Cuatro fotografías existentes y ya publicadas en la galería del centro sirven como referencias reales. Cada botón carga una interpretación manual de tonos, forma y detalles, identificada como orientativa. Otras seis combinaciones originales ofrecen puntos de partida sin hacerse pasar por trabajos reales.

## Guardado, exportación y reserva

- Deshacer/rehacer conserva hasta 30 estados en memoria.
- «Guardar diseño» guarda únicamente las opciones en localStorage (`mb-nail-design-v1`). Se recuperan al entrar sin un enlace compartido. Un enlace compartido tiene prioridad, pero no sobrescribe el guardado hasta que la clienta pulse guardar.
- El parámetro `d` es un formato versionado compacto validado contra listas de opciones y colores hexadecimales. No contiene datos personales. Los parámetros inválidos se descartan con un aviso.
- Compartir usa la hoja nativa o copia el enlace; si no está disponible, muestra un campo para copiarlo manualmente.
- Exportar crea localmente un PNG de 1200×1690 a partir del SVG, sin recursos externos. Se elimina el contorno de selección del dedo.
- WhatsApp prepara un texto y el enlace; nunca envía mensajes automáticamente.
- Reservar abre el flujo existente e incorpora una descripción breve y un enlace completo en las notas, respetando el límite de 400 caracteres. La clienta sigue eligiendo servicios y horario en el catálogo real.

## Comprobaciones

`npm run typecheck`, `npm run lint`, `npm run build`, `node --test tests/*.test.mjs`.

QA de escritorio y móvil: editar toda la mano y un dedo, tipos/forma/XL, cargar foto de referencia, guardar/recargar, enlace compartido, descarga real PNG y entrada desde el menú móvil. Los datos del formulario de reserva no se envían durante las pruebas visuales. La documentación de privacidad describe el almacenamiento local y la transferencia opcional a notas/WhatsApp.


## Material de la manicura

La base y las muestras de reflejos son imágenes generadas con la herramienta integrada. Se guardan en `public/brand/nail-studio/hand-photo-v2.webp` y `public/brand/nail-studio/gel-reflections.webp`. El segundo archivo reúne cinco recortes de una sola manicura, ordenados desde el pulgar hasta el meñique, en celdas de 100 × 170. El canal rojo permite separar los reflejos neutros del esmalte verde. Las coordenadas de las cutículas y el ángulo de cada dedo pertenecen a la imagen base de 1086 × 1448. Al cambiar esta imagen hay que recalibrarlos.

La vista de detalle amplía el dedo elegido (corazón por defecto). La descarga siempre restaura el encuadre completo y omite la marca de selección.

Instrucción de generación de la referencia de esmalte:

Use case: precise-object-edit. Edit the image of the hand. Keep the exact existing photograph, skin, finger anatomy, pose, cropping, wrist and background. Change ONLY the five nails. A luxurious professional manicure, long ballerina (coffin) gel extensions all painted in identical solid deep glossy emerald forest green lacquer. Stylish long, slightly tapered ends with squared-off tips with finely softened corners. Anatomically accurate, especially the thumb on the LEFT which should be narrower and seen from an oblique angle. The polish must follow the exact curved cuticle of each finger, delicate sidewalls, realistic apex and translucent rounded edge, immaculate salon finish with clear bright studio window reflections unique to each nail. True macro beauty photography. No decorations, no glitter, no rings. The total length of a nail from root to tip should be about twice the visible length of its natural nail. Maintain exact original photo scale and framing. No text.
