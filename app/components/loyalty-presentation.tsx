import type { ReactNode } from "react";
import type { LoyaltyAnimation } from "@/lib/loyalty/animation";
import { NurmeSeal } from "./loyalty-card";

export default function LoyaltyPresentation({ animation, onDismiss, children }: {
  animation: LoyaltyAnimation | null; onDismiss: () => void; children: ReactNode;
}) {
  return <div className={`loyalty-presentation ${animation?.kind === "welcome" ? "is-welcoming" : ""}`}>
    {animation && <section key={animation.key} className={`loyalty-celebration ${animation.reward ? "is-reward" : ""}`} aria-label={animation.kind === "welcome" ? "Presentación de tu tarjeta" : "Nuevo sello"}>
      <div className="loyalty-celebration-sparkles" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} style={{ "--particle": index } as React.CSSProperties}/>)}</div>
      <div className="loyalty-celebration-seal" aria-hidden="true"><NurmeSeal/></div>
      <div className="loyalty-celebration-copy" role="status" aria-live="polite" aria-atomic="true">
        <span>{animation.kind === "welcome" ? "Un detalle de Nurme para ti" : "Tu fidelidad cuenta"}</span>
        <h2>{animation.kind === "welcome" ? "Bienvenida a tu tarjeta." : animation.reward ? "¡Has completado tu tarjeta!" : animation.positions.length > 1 ? "¡Tienes nuevos sellos!" : "¡Un sello más para ti!"}</h2>
        <p>{animation.kind === "welcome" ? "Cada visita te acerca a un nuevo detalle de Nurme." : animation.reward ? "Tus seis sellos ya están aquí. Tu servicio de regalo te espera." : "Nurme ha sellado tu tarjeta. Ya estás más cerca de tu regalo."}</p>
      </div>
      <button type="button" className="loyalty-celebration-close" onClick={onDismiss}>{animation.kind === "welcome" ? "Continuar" : "¡Qué bien!"} <span aria-hidden="true">→</span></button>
    </section>}
    <div className="loyalty-presentation-content">{children}</div>
  </div>;
}
