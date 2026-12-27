import Link from "next/link";

export const metadata = {
  title: "Privacidad | MB Nurme Beauty",
  description: "Información sobre el uso de datos personales en MB Nurme Beauty.",
};

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <div className="legal-shell">
        <Link className="legal-back" href="/">← Volver a MB Nurme Beauty</Link>
        <p className="eyebrow eyebrow-dark">Información clara y sencilla</p>
        <h1>Aviso de privacidad</h1>
        <p className="legal-intro">
          MB Nurme Beauty utiliza únicamente los datos necesarios para organizar las citas,
          prestar los tratamientos y mantener un historial profesional seguro.
        </p>

        <section>
          <h2>Responsable</h2>
          <p>
            Nurme Martín · MB Nurme Beauty.<br />
            Contacto: <a href="tel:+34652430072">+34 652 43 00 72</a> o
            <a href="https://wa.me/34652430072"> WhatsApp</a>.
          </p>
        </section>

        <section>
          <h2>Datos y finalidad</h2>
          <p>
            Podemos tratar tu nombre, teléfono, citas, servicios, observaciones
            necesarias, fichas de tratamiento y datos de cobro para gestionar tu
            reserva, atenderte y mantener la continuidad del servicio.
          </p>
        </section>

        <section>
          <h2>Gestionar una reserva online</h2>
          <p>Para consultar, cambiar o cancelar una cita, comprobamos el código de reserva y el teléfono usado al reservar. La consulta muestra únicamente los datos de esa cita, sin fichas ni notas internas. No compartas tu código y teléfono con otras personas.</p>
          <p>La sesión de gestión dura 30 minutos y no se guarda en el almacenamiento del navegador. Limitamos los intentos mediante un identificador derivado de la dirección de conexión, sin guardarla en claro, para proteger las reservas frente a consultas automáticas.</p>
        </section>

        <section>
          <h2>Avisos opcionales por correo de tu cita</h2>
          <p>Si marcas la opción al reservar y facilitas tu correo, guardamos tu dirección y tu elección para esa reserva. Enviamos mediante Gmail de Nurme una confirmación con nombre, referencia, servicios, fecha, hora de Canarias y dirección del centro, y un recordatorio unas 24 horas antes. Si reservas con menos de 24 horas, enviamos solo la confirmación. Los cambios y cancelaciones actualizan los avisos pendientes y pueden generar un correo con los nuevos datos.</p>
          <p>Esta elección es opcional, no es una suscripción a publicidad y no afecta a tu reserva. Puedes desactivar los correos de esa reserva desde el enlace privado incluido en los mensajes, sin cancelar la cita. No compartas ese enlace. Los registros de envío permiten detectar incidencias; la aceptación de Gmail no garantiza que el mensaje aparezca en la bandeja de entrada.</p>
        </section>
        <section>
          <h2>Diseña tus uñas</h2>
          <p>El estudio virtual utiliza una mano genérica y no solicita ni analiza fotografías de tus manos. La simulación se realiza en tu navegador. Si pulsas «Guardar diseño», se guardan las opciones elegidas en el almacenamiento local de ese navegador. Puedes sustituirlas guardando otro diseño o eliminarlas borrando los datos del sitio en tu navegador.</p>
          <p>El enlace para compartir contiene las opciones del diseño, sin tu nombre ni teléfono. Si eliges consultar la idea por WhatsApp, verás el mensaje preparado y decidirás si lo envías. Si reservas con esa idea, sus detalles y enlace se añaden a las notas de tu cita para que Nurme pueda consultarlos.</p>
        </section>
        <section>
          <h2>Tarjeta de fidelidad</h2>
          <p>La tarjeta es opcional. Al activarla, guardamos el nombre y apellidos que indiques, los sellos, las citas asociadas y las recompensas canjeadas para gestionar el programa de fidelidad. El primer sello se entrega al invitarte después de un servicio. Solo el centro puede añadir sellos y registrar canjes.</p>
          <p>La tarjeta se consulta mediante un enlace privado: quien tenga ese enlace podrá ver el nombre y el progreso de la tarjeta, pero no tu teléfono, citas, fichas ni notas internas. No lo compartas con otras personas. Activar la tarjeta no te suscribe a publicidad. Puedes solicitar a Nurme que elimine tu tarjeta.</p>
          <p>Si eliges «Guardar acceso en este dispositivo», guardamos el acceso privado en el almacenamiento local de ese navegador. Puedes quitarlo desde la tarjeta. Esto no elimina los sellos guardados en el centro.</p>
          <p>Para no repetir la presentación y las animaciones de sellos ya vistos, el navegador también recuerda el identificador de la tarjeta y qué sellos ha mostrado. Esa información visual no guarda el enlace privado ni permite abrir tu tarjeta.</p>
        </section>
        <section>
          <h2>Fotografías</h2>
          <p>
            Las fotografías de antes y después son opcionales. Se guardan de forma
            privada únicamente si lo autorizas. No se publicarán en redes sociales
            ni se utilizarán con fines promocionales sin una autorización expresa
            y separada.
          </p>
        </section>

        <section>
          <h2>Base, acceso y conservación</h2>
          <p>
            Los datos de la cita se tratan para gestionar el servicio solicitado;
            las fotografías, mediante tu consentimiento. Solo accederá el personal
            autorizado de MB Nurme Beauty y los proveedores técnicos imprescindibles. No se
            venderán tus datos y se conservarán únicamente durante el tiempo
            necesario para estas finalidades y las obligaciones aplicables.
          </p>
        </section>

        <section>
          <h2>Agenda en Google Calendar</h2>
          <p>
            Cuando la profesional conecta su cuenta de Google, la web envía el
            nombre de la clienta, el servicio, la fecha, la duración y las notas
            de la cita a un calendario privado
            de MB Nurme Beauty. Esta conexión permite consultar la agenda en el móvil.
            No se envían teléfonos, fichas ni fotografías de las
            clientas. La profesional puede desconectar la sincronización desde
            el panel; las citas ya enviadas permanecen en su calendario de Google.
          </p>
        </section>

        <section>
          <h2>Avisos de nuevas reservas</h2>
          <p>
            Al confirmarse una reserva web, se guarda un aviso privado para Nurme y
            administración. Si activan estos canales, el aviso incluye el nombre,
            servicio, fecha y hora de la cita por correo y por notificación en sus
            dispositivos. Para ello se utilizan Gmail y los servicios de
            notificaciones del navegador o dispositivo. No se incluyen teléfonos,
            notas de tratamiento ni fotografías en estos avisos.
          </p>
          <p>
            La conexión opcional con Gmail solicita permiso de envío y de
            identificación de la cuenta de la profesional; no permite leer su
            bandeja de entrada. Los permisos de notificación pueden desactivarse
            desde el panel o los ajustes del dispositivo.
          </p>
        </section>

        <section>
          <h2>Tus derechos</h2>
          <p>
            Puedes solicitar acceso, corrección o eliminación de tus datos, limitar
            su uso, o retirar una autorización de fotografías contactando con
            MB Nurme Beauty. También puedes presentar una reclamación ante la Agencia
            Española de Protección de Datos.
          </p>
        </section>

        <p className="legal-version">Versión del aviso: 11 de diciembre de 2026.</p>
      </div>
    </main>
  );
}
