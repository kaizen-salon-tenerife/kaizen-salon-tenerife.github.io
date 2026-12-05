import Link from "next/link";
import CustomerLoyalty from "./customer-loyalty";
export const metadata = { title: "Mi tarjeta de fidelidad | MB Nurme Beauty", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function MyLoyaltyCard() {
  return <main className="loyalty-page"><div className="loyalty-shell"><Link className="mb-text-link" href="/">← MB Nurme Beauty</Link><p className="mb-eyebrow">Tu fidelidad tiene premio</p><h1>Tu momento cuenta.</h1><CustomerLoyalty/></div></main>;
}
