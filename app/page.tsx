/* eslint-disable @next/next/no-img-element -- pre-sized responsive WebP assets served directly by Cloudflare */
import Link from "next/link";
import MobileNavigation from "./components/mobile-navigation";
import TestimonialCarousel from "./components/testimonial-carousel";
import HomeMotion from "./components/home-motion";
import WorkGalleryCarousel from "./components/work-gallery-carousel";
import SalonGallery from "./components/salon-gallery";
import NailStudioTeaser from "./components/nail-studio-teaser";
import "./nail-studio-home.css";

const services = [
  { number: "01", title: "Manicura y uñas", description: "Manicura tradicional, semipermanente, Softgel y acrílico. Un cuidado pensado para tu estilo.", image: "manicure", alt: "Imagen corporativa de manicura", tags: "MANICURA · SOFTGEL · ACRÍLICO" },
  { number: "02", title: "Cuidado facial", description: "Higiene facial profunda, limpieza con tratamiento y radiofrecuencia. Descubre las opciones de cuidado facial.", image: "facial", alt: "Imagen corporativa de cuidado facial", tags: "HIGIENE · LIMPIEZA · CUIDADO" },
  { number: "03", title: "Pedicura", description: "Cuidado de tus pies con pedicura tradicional o semipermanente.", image: "pedicure", alt: "Imagen corporativa de pedicura con esmalte rosa sobre una toalla marfil", tags: "TRADICIONAL · SEMIPERMANENTE" },
  { number: "04", title: "Lash & Brows", description: "Cejas y pestañas: depilación, extensiones, lifting con tinte, laminación y henna.", image: "lash-brows", alt: "Imagen corporativa de una mujer con cejas cuidadas y pestañas naturales", tags: "CEJAS · PESTAÑAS · LIFTING" },
];

export default function Home() {
  return (
    <main className="mb-home" id="inicio">
      <HomeMotion />
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="mb-header"><div className="shell mb-header-inner">
        <Link className="mb-brand" href="/" aria-label="MB Nurme Beauty, inicio">

          <img src="/brand/logo/mb-nurme-beauty-mark.webp" alt="" width="60" height="60" />
          <span><strong>MB Nurme Beauty</strong><small>Estética · Tenerife</small></span>
        </Link>
        <nav className="mb-desktop-nav" aria-label="Navegación principal"><Link className="mb-nail-nav" href="/disena-tus-unas">Diseña tus uñas ✦</Link><a href="#servicios">Servicios</a><a href="#nurme">Sobre Nurme</a><a href="#centro">El centro</a><a href="#contacto">Contacto</a><Link href="/mi-cita">Mi cita</Link></nav>
        <Link className="mb-button mb-header-book" href="/reservar" aria-label="Reservar cita"><span className="mb-book-full">Reservar cita</span><span className="mb-book-mobile" aria-hidden="true">Reservar</span><span className="mb-book-arrow" aria-hidden="true">↗</span></Link><MobileNavigation />
      </div></header>
      <section className="shell mb-hero" id="contenido">
        <div className="mb-hero-copy"><p className="mb-eyebrow">Tu espacio de belleza en La Laguna</p><h1>Belleza, cuidado<br />y <em>dedicación.</em></h1><p className="mb-lead">Tratamientos de estética y uñas con atención personalizada en La Laguna, Tenerife.</p><div className="mb-actions"><Link className="mb-button" href="/reservar">Reservar cita <span aria-hidden="true">↗</span></Link><a className="mb-text-link" href="#servicios">Descubrir servicios <span aria-hidden="true">↓</span></a></div><Link className="mb-text-link mb-manage-home" href="/mi-cita">Cambiar o cancelar mi cita ↗</Link><Link className="mb-nail-hero-link" href="/disena-tus-unas">✦ Diseña tus uñas <span>Prueba el estudio virtual ↗</span></Link><a className="mb-instagram-link" href="https://www.instagram.com/nurmebeauty17/" target="_blank" rel="noopener noreferrer" aria-label="Ver el Instagram de MB Nurme Beauty, @nurmebeauty17 (se abre en una pestaña nueva)"><span className="mb-instagram-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg></span><span><strong>Síguenos en Instagram</strong><small>@nurmebeauty17</small></span><span className="mb-instagram-arrow" aria-hidden="true">↗</span></a><div className="mb-hero-signature"><span aria-hidden="true">N</span><p><strong>El cuidado empieza contigo.</strong><small>Nurme Martín · Profesional y propietaria</small></p></div></div>
        <figure className="mb-hero-art"><img src="/brand/logo/mb-nurme-beauty-hero-960.webp" srcSet="/brand/logo/mb-nurme-beauty-hero-480.webp 480w, /brand/logo/mb-nurme-beauty-hero-960.webp 960w" sizes="(max-width: 760px) 90vw, 45vw" alt="Emblema circular MB Nurme Beauty Estética sobre fondo marfil" width="960" height="960" fetchPriority="high" /><figcaption>ATENCIÓN PERSONALIZADA, CITA A CITA</figcaption></figure>
      </section>
      <NailStudioTeaser />
      <div className="mb-values"><div className="shell"><span>Atención personalizada</span><span>Cuidado y detalle</span><span>Tu momento para ti</span></div></div>
      <section className="shell mb-section" id="servicios">
        <div className="mb-section-heading"><div><p className="mb-eyebrow">La belleza está en los detalles</p><h2>Cuidado a tu medida.</h2></div><p>Elige tu momento. Consulta los servicios, precios y tiempos disponibles antes de reservar.</p></div>
        <div className="mb-service-grid">{services.map((service) => (
          <article className={`mb-service-card ${service.image ? "" : "mb-service-simple"}`} key={service.number}>
            {service.image && <figure><div className="mb-service-image"><img src={`/brand/services/mb-beauty-${service.image}-960.webp`} srcSet={`/brand/services/mb-beauty-${service.image}-480.webp 480w, /brand/services/mb-beauty-${service.image}-960.webp 960w`} sizes="(max-width: 760px) 90vw, 45vw" alt={service.alt} width="960" height="960" loading="lazy" /></div><figcaption>Imagen corporativa · No representa un trabajo real</figcaption></figure>}
            <div className="mb-service-copy"><span className="mb-service-number">{service.number}</span><p className="mb-eyebrow">{service.tags}</p><h3>{service.title}</h3><p>{service.description}</p><Link className="mb-text-link" href="/reservar">Ver servicios <span aria-hidden="true">↗</span></Link></div>
          </article>
        ))}</div>
      </section>
      <section className="mb-about" id="nurme"><div className="shell mb-about-grid"><figure className="mb-about-portrait"><div className="mb-portrait-frame"><img src="/brand/about/nurme-martin-portrait.png" alt="Nurme Martín, propietaria y profesional de MB Nurme Beauty" width="1122" height="1402" loading="lazy" /></div><figcaption>Nurme Martín · MB Nurme Beauty</figcaption></figure><div className="mb-about-copy"><p className="mb-eyebrow">La persona detrás de MB Nurme Beauty</p><h2>Hola, soy Nurme.</h2><p>MB Nurme Beauty es mi espacio de estética y cuidado personal. Como esteticista, te acompaño en la elección de tus servicios de uñas, faciales, cejas y pestañas.</p><p>Un trato cercano, atención personalizada y dedicación en cada cita.</p><a className="mb-text-link" href="https://www.instagram.com/nurmebeauty17/" target="_blank" rel="noreferrer">Conoce MB Nurme Beauty en Instagram <span aria-hidden="true">↗</span></a></div></div></section>
      <SalonGallery />
      <section className="shell mb-section mb-community"><WorkGalleryCarousel /><TestimonialCarousel /></section>
      <section className="mb-contact" id="contacto"><div className="shell mb-contact-grid"><div><p className="mb-eyebrow">Nos vemos en tu próxima cita</p><h2>Dedícate un momento.</h2><p>MB Nurme Beauty · La Laguna, Tenerife</p><div className="mb-actions"><Link className="mb-button mb-button-light" href="/reservar">Reservar cita ↗</Link><a className="mb-contact-link" href="https://wa.me/34652430072?text=Hola%20MB%20Nurme%20Beauty%2C%20quisiera%20informaci%C3%B3n%20sobre%20una%20cita." target="_blank" rel="noreferrer">Hablar por WhatsApp ↗</a></div></div><div className="mb-contact-details"><div><small>Contacto</small><a href="tel:+34652430072">+34 652 43 00 72</a></div><div><small>📍 Dirección</small><p>C. María Luisa, 5<br />38108 La Laguna, Taco, Santa Cruz de Tenerife, España</p><a className="mb-contact-link" href="https://www.google.com/maps/search/?api=1&query=C.%20Mar%C3%ADa%20Luisa%2C%205%2C%2038108%20La%20Laguna%2C%20Taco%2C%20Santa%20Cruz%20de%20Tenerife%2C%20Espa%C3%B1a" target="_blank" rel="noopener noreferrer">Cómo llegar ↗</a></div><div><small>Horario actual de reservas</small><p>Lunes a viernes · 09:00–19:00<br />Sábados y domingos · Cerrado</p></div></div></div></section>
      <footer className="mb-footer"><div className="shell mb-footer-grid"><div><strong>MB Nurme Beauty</strong><p>Estética y cuidado personalizado.<br />La Laguna, Tenerife.</p></div><nav aria-label="Enlaces del pie"><a href="https://www.instagram.com/nurmebeauty17/" target="_blank" rel="noreferrer">Instagram ↗</a><a href="#contacto">Contacto</a><Link href="/mi-cita">Cambiar o cancelar cita</Link><Link href="/privacidad">Privacidad</Link><Link href="/panel">Acceso privado al panel ↗</Link></nav></div><div className="shell mb-footer-bottom">© {new Date().getFullYear()} MB Nurme Beauty · Cuidamos de ti, cita a cita.</div></footer>
    </main>
  );
}
