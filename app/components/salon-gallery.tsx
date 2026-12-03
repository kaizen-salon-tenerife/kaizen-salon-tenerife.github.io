"use client";

/* eslint-disable @next/next/no-img-element -- locally optimized images from the owner's Instagram post */
import { useRef, useState } from "react";

const photos = [
  { title: "Nuestro espacio", alt: "Vista del espacio de MB Nurme Beauty, con mesa de manicura y camilla" },
  { title: "Zona de manicura", alt: "Mesa de manicura con lámpara, reposamanos y material de uñas" },
  { title: "Zona de tratamientos", alt: "Camilla y lámpara de la zona de tratamientos de cejas, pestañas y cuidado facial" },
  { title: "Un momento para ti", alt: "Ambiente del centro, con luz cálida, plantas y zonas de manicura y tratamientos" },
];

export default function SalonGallery() {
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | null>(null);
  const previousOverflow = useRef("");
  const move = (step: number) => setActive((current) => (current + step + photos.length) % photos.length);
  const close = () => dialog.current?.close();

  return (
    <section className="shell mb-section mb-salon" id="centro" aria-labelledby="centro-title">
      <div className="mb-section-heading">
        <div><p className="mb-eyebrow">Conoce el centro</p><h2 id="centro-title">Tu rincón de belleza.</h2></div>
        <p>Un espacio acogedor para dedicarte tiempo. Descubre la zona de manicura y el espacio de tratamientos antes de tu visita.</p>
      </div>
      <div className="mb-salon-grid">{photos.map((photo, index) => (
        <button className="mb-salon-photo" type="button" key={photo.title} aria-label={`Ampliar imagen: ${photo.title}`} aria-haspopup="dialog" onClick={() => {
          setActive(index);
          previousOverflow.current = document.body.style.overflow;
          dialog.current?.showModal();
          document.body.style.overflow = "hidden";
        }}>
          <span className="mb-salon-image"><img src={`/brand/centro/salon-${index + 1}-480.webp`} srcSet={`/brand/centro/salon-${index + 1}-480.webp 480w, /brand/centro/salon-${index + 1}-1122.webp 1122w`} sizes="(max-width: 600px) 80vw, (max-width: 900px) 44vw, 280px" alt={photo.alt} width="1122" height="1397" loading="lazy" /></span>
          <span className="mb-salon-caption"><span><small>0{index + 1}</small>{photo.title}</span><span className="mb-salon-expand" aria-hidden="true">↗</span></span>
        </button>
      ))}</div>
      <div className="mb-salon-footer"><p>Toca una imagen para verla en grande.</p><a className="mb-text-link" href="https://www.instagram.com/p/DegyYYSjQ9V/" target="_blank" rel="noopener noreferrer">Ver la publicación en Instagram <span aria-hidden="true">↗</span></a></div>
      <dialog className="mb-salon-dialog" ref={dialog} aria-label="Imágenes del centro" onClose={() => { document.body.style.overflow = previousOverflow.current; }} onClick={(event) => { if (event.target === event.currentTarget) close(); }} onKeyDown={(event) => {
        if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
        if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
      }}>
        <div className="mb-salon-viewer">
          <div className="mb-salon-toolbar"><span>MB Nurme Beauty · El centro</span><button type="button" autoFocus onClick={close} aria-label="Cerrar imágenes del centro">Cerrar <span aria-hidden="true">×</span></button></div>
          <figure onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={(event) => {
            if (touchStart.current !== null) {
              const distance = touchStart.current - event.changedTouches[0].clientX;
              if (Math.abs(distance) > 50) move(distance > 0 ? 1 : -1);
            }
            touchStart.current = null;
          }}>
            <img src={`/brand/centro/salon-${active + 1}-1122.webp`} alt={photos[active].alt} width="1122" height="1397" />
            <figcaption aria-live="polite" aria-atomic="true">{active + 1} / {photos.length} · {photos[active].title}</figcaption>
          </figure>
          <div className="mb-salon-controls"><button type="button" onClick={() => move(-1)} aria-label="Imagen anterior del centro">← Anterior</button><button type="button" onClick={() => move(1)} aria-label="Imagen siguiente del centro">Siguiente →</button></div>
        </div>
      </dialog>
    </section>
  );
}
