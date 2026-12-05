import Image from "next/image";
import type { LoyaltyCard } from "@/lib/loyalty/types";
import type { LoyaltyAnimation } from "@/lib/loyalty/animation";

export function NurmeSeal() {
  return <svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.5"/><circle cx="50" cy="50" r="41" stroke="currentColor" strokeWidth=".6"/><path d="M22 43C15 65 34 85 50 83M78 43C85 65 66 85 50 83M24 54l-7-5m9 15-8-2m16 12-8 1m50-21 7-5m-9 15 8-2m-16 12 8 1" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><text x="50" y="64" textAnchor="middle" fill="currentColor" fontFamily="Georgia,serif" fontStyle="italic" fontSize="49">N</text></svg>;
}
export default function LoyaltyCardView({ card, fallbackName = "Tu tarjeta personal", animation }: { card: LoyaltyCard; fallbackName?: string; animation?: LoyaltyAnimation | null }) {
  const ready = card.stamps.length === 6;
  return <article className={`nurme-loyalty-card ${ready ? "reward-ready" : ""}`} aria-label={`Tarjeta de fidelidad: ${card.stamps.length} de 6 sellos`}>
    <header><Image src="/brand/logo/mb-nurme-beauty-original.png" alt="" width={60} height={60} unoptimized/><span>MB Nurme Beauty<small>UN MOMENTO PARA TI</small></span></header>
    <p className="loyalty-card-kicker">{ready ? "Tu recompensa te espera" : "Tarjeta de fidelidad"}</p>
    <h2>{card.name || fallbackName}</h2>
    <div className="loyalty-stamp-grid">{Array.from({ length: 6 }, (_, index) => {
      const stamp = card.stamps.find(item => item.position === index + 1);
      const animate = Boolean(stamp && animation?.positions.includes(index + 1));
      return <div key={animate ? `${index}-${animation!.key}` : index} className={`loyalty-stamp ${stamp ? "is-stamped" : ""} ${animate ? "is-new-stamp" : ""}`} style={animate ? { animationDelay: `${animation!.positions.indexOf(index + 1) * 160 + (animation!.kind === "welcome" ? 400 : 100)}ms` } : undefined} aria-label={`Sello ${index + 1}${stamp ? ": conseguido" : ": pendiente"}`}>
        {stamp ? <NurmeSeal/> : <span>{index + 1}</span>}
      </div>;
    })}</div>
    <p className="loyalty-progress">{card.stamps.length} <span>de</span> 6 sellos</p>
    <p className="loyalty-promise">{ready ? "¡Tienes un servicio de regalo disponible!" : "Completa 6 sellos y disfruta de un servicio de regalo."}</p>
    <footer><span>NB-{card.id.slice(0, 8).toUpperCase()}</span><span>{ready ? "Canje con Nurme" : "Gracias por volver"}</span></footer>
  </article>;
}
