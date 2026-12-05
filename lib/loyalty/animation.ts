import type { LoyaltyCard } from "./types";

export type LoyaltySeen = { cycle: number; stamps: string[]; welcome: true };
export type LoyaltyAnimation = { kind: "welcome" | "stamp"; key: string; positions: number[]; reward: boolean };
const stampKey = (stamp: LoyaltyCard["stamps"][number]) => `${stamp.position}:${stamp.date}`;

/** Compare server events, rather than renders or polling, to celebrate each stamp once. */
export function loyaltyAnimation(card: LoyaltyCard, seen: LoyaltySeen | null): { seen: LoyaltySeen; animation: LoyaltyAnimation | null } {
  const keys = card.stamps.map(stampKey);
  const previous = seen?.cycle === card.cycle ? seen.stamps : [];
  const fresh = card.stamps.filter(stamp => !previous.includes(stampKey(stamp)));
  const memory: LoyaltySeen = { cycle: card.cycle, welcome: true, stamps: [...new Set([...previous, ...keys])] };
  if (!seen) return { seen: memory, animation: { kind: "welcome", key: `${card.id}:welcome`, positions: card.stamps.map(stamp => stamp.position), reward: card.stamps.length === 6 } };
  if (!fresh.length) return { seen: memory, animation: null };
  return { seen: memory, animation: { kind: "stamp", key: `${card.id}:${card.cycle}:${keys.join("|")}`, positions: fresh.map(stamp => stamp.position), reward: card.stamps.length === 6 } };
}

export function readLoyaltySeen(value: string | null): LoyaltySeen | null {
  try {
    const parsed: unknown = JSON.parse(value ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const memory = parsed as Partial<LoyaltySeen>;
    return memory.welcome === true && Number.isInteger(memory.cycle) && Number(memory.cycle) > 0 && Array.isArray(memory.stamps) && memory.stamps.length <= 6 && memory.stamps.every(item => typeof item === "string" && item.length < 100)
      ? memory as LoyaltySeen : null;
  } catch { return null; }
}
