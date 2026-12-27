# Estudio virtual de uñas

Ruta pública `/disena-tus-unas`, acceso destacado en navegación de escritorio y móvil, acceso en la portada y bloque introductorio propio.

Una única mano genérica ilustrada con SVG original y color fijo. Solo cambian las uñas. No usa cámara, fotografías de clientas, IA generativa, modelos externos ni servicios nuevos. No es realidad aumentada ni una representación fotográfica del resultado final.

Opciones: tradicional, semipermanente, Softgel y acrílico; formas almendrada, ovalada, cuadrada, bailarina y stiletto; largos S/M/L/XL; 20 tonos y selector de color; acabados brillo, mate, perlado y purpurina; 9 decoraciones. Se pueden editar todas las uñas o una sola. El selector de técnica registra la intención: no calcula precios ni confirma disponibilidad de materiales. Nurme confirma la viabilidad de la idea.

Cuatro fotografías existentes y ya publicadas en la galería del centro sirven como referencias reales. Cada botón carga una interpretación manual de tonos, forma y detalles, identificada como orientativa. Otras seis combinaciones originales ofrecen puntos de partida sin hacerse pasar por trabajos reales.

## Guardado, exportación y reserva

- Deshacer/rehacer conserva hasta 30 estados en memoria.
- «Guardar diseño» guarda únicamente las opciones en localStorage (`mb-nail-design-v1`). Se recuperan al entrar sin un enlace compartido. Un enlace compartido tiene prioridad, pero no sobrescribe el guardado hasta que la clienta pulse guardar.
- El parámetro `d` es un formato versionado compacto validado contra listas de opciones y colores hexadecimales. No contiene datos personales. Los parámetros inválidos se descartan con un aviso.
- Compartir usa la hoja nativa o copia el enlace; si no está disponible, muestra un campo para copiarlo manualmente.
- Exportar crea localmente un PNG de 1200×1540 a partir del SVG, sin recursos externos. Se elimina el contorno de selección del dedo.
- WhatsApp prepara un texto y el enlace; nunca envía mensajes automáticamente.
- Reservar abre el flujo existente e incorpora una descripción breve y un enlace completo en las notas, respetando el límite de 400 caracteres. La clienta sigue eligiendo servicios y horario en el catálogo real.

## Comprobaciones

`npm run typecheck`, `npm run lint`, `npm run build`, `node --test tests/*.test.mjs`.

QA de escritorio y móvil: editar toda la mano y un dedo, tipos/forma/XL, cargar foto de referencia, guardar/recargar, enlace compartido, descarga real PNG y entrada desde el menú móvil. Los datos del formulario de reserva no se envían durante las pruebas visuales. La documentación de privacidad describe el almacenamiento local y la transferencia opcional a notas/WhatsApp.


## Revisión fotográfica (demo local, pendiente de aprobación)

La versión ilustrada se retiró de los accesos de la portada y del menú tras la revisión del usuario. La sustitución permanece sin publicar.

La mano de aspecto fotográfico y la textura de esmalte se generaron con el generador de imágenes integrado. No representan a una clienta ni son fotografías de trabajos realizados por Nurme. La misma mano se conserva para todos los diseños; únicamente se modifican las uñas. Las fotografías del apartado de trabajos reales siguen siendo las del catálogo existente.

Activos finales: `public/brand/nail-studio/hand-photo-v2.webp` y `public/brand/nail-studio/lacquer-material-v2.webp`. Las imágenes externas al SVG se incorporan como datos al exportarlo para que la descarga funcione sin recursos remotos.

Prompt de mano: fotografía editorial de una sola mano izquierda adulta, vista cenital, cinco dedos separados y uñas naturales muy cortas, piel y cutículas realistas, luz suave de estudio y fondo marfil; sin joyas ni texto.
Prompt de material: macro fotográfico de una única uña ovalada con esmalte blanco neutro, volumen convexo, textura fina y reflejo vertical de una luz de estudio; sin mano ni texto.

Validar visualmente con el usuario antes de volver a incorporar los accesos a la portada.


La revisión fotográfica fue aprobada para publicación por el usuario. Se restauran los accesos de portada y menú móvil, se elimina la etiqueta de demo y se habilita la indexación de la página.
