"use client";
import { useState } from "react";
import LoyaltyCardView from "../../components/loyalty-card";
import LoyaltyPresentation from "../../components/loyalty-presentation";
import type { LoyaltyAnimation } from "@/lib/loyalty/animation";
import type { LoyaltyCard } from "@/lib/loyalty/types";

export default function AnimatedExample() {
  const [count, setCount] = useState(1);
  const [animation, setAnimation] = useState<LoyaltyAnimation | null>(null);
  const [sequence, setSequence] = useState(0);
  const card: LoyaltyCard = { id: "ejemplo-0001", name: "María Ejemplo", activated: true, cycle: 1, createdAt: "2026-12-05", rewardsRedeemed: 0, stamps: Array.from({ length: count }, (_, index) => ({ position: index + 1, date: "2026-12-05", kind: index ? "appointment" : "welcome" })) };
  return <><div className="loyalty-demo-controls"><button type="button" onClick={() => { setSequence(value => value + 1); setCount(1); setAnimation({ kind: "welcome", key: `welcome-${sequence}`, positions: [1], reward: false }); }}>Ver presentación</button><button type="button" disabled={count === 6} onClick={() => { const next = count + 1; setCount(next); setSequence(value => value + 1); setAnimation({ kind: "stamp", key: `stamp-${sequence}`, positions: [next], reward: next === 6 }); }}>Añadir sello de prueba</button></div><LoyaltyPresentation animation={animation} onDismiss={() => setAnimation(null)}><LoyaltyCardView card={card} animation={animation}/></LoyaltyPresentation></>;
}
