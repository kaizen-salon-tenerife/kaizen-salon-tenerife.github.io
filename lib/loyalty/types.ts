export type LoyaltyCard = {
  id: string; name: string; activated: boolean; cycle: number; createdAt: string;
  stamps: Array<{ position: number; date: string; kind: "welcome" | "appointment" }>;
  rewardsRedeemed: number;
};
export type StaffLoyaltyCard = {
  card: LoyaltyCard | null; link?: string;
  eligibleAppointmentIds?: string[];
  stamps?: Array<{ appointment_id: string | null; cycle: number; created_at: string; service_name: string }>;
  redemptions?: Array<{ cycle: number; reward: string; created_at: string }>;
};
