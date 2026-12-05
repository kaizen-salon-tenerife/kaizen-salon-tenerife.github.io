import Link from "next/link";
import LoyaltyCardView from "../../components/loyalty-card";
import type { LoyaltyCard } from "@/lib/loyalty/types";
import AnimatedExample from "./animated-example";
export const metadata = { title: "Ejemplo de tarjeta | MB Nurme Beauty", robots: { index: false, follow: false } };
export default function LoyaltyExample() {
  const card: LoyaltyCard = { id: "ejemplo-0001", name: "María Ejemplo", activated: true, cycle: 1, createdAt: "2026-12-05", rewardsRedeemed: 0, stamps: [{ position: 1, date: "2026-12-05", kind: "welcome" }] };
  return <main className="loyalty-page"><div className="loyalty-shell"><Link className="mb-text-link" href="/">← MB Nurme Beauty</Link><p className="mb-eyebrow">Vista de ejemplo · Sin datos reales</p><h1>Tu fidelidad tiene premio.</h1><AnimatedExample/><section className="loyalty-info"><h2>Tu primer sello, incluido</h2><p>Nurme te invita después del servicio. Abres el enlace, añades tu nombre y apellidos y tu tarjeta queda lista. Los siguientes sellos los añade el centro desde las citas realizadas.</p><p>Este es un ejemplo visual: no crea una tarjeta ni acumula sellos reales.</p></section><LoyaltyCardView card={{ ...card, stamps: Array.from({ length: 6 }, (_, index) => ({ position: index + 1, date: "2026-12-05", kind: index === 0 ? "welcome" : "appointment" })) }}/></div></main>;
}
