export const GOOGLE_MAPS_PLACE_URL = "https://www.google.com/maps/place/MB+Nurme+Beauty/@28.4474827,-16.3008436,962m/data=!3m2!1e3!4b1!4m6!3m5!1s0xc41cd7b0fc35011:0xbfd14cfe9b59de78!8m2!3d28.447478!4d-16.2982687!16s%2Fg%2F11p1_8r9_5";

export default function GoogleMapsLocation(){
  return <a className="mb-map-card" href={GOOGLE_MAPS_PLACE_URL} target="_blank" rel="noopener noreferrer" aria-label="Ver la ubicación de MB Nurme Beauty en Google Maps (se abre en una pestaña nueva)">
    <span className="mb-map-illustration">
      <svg viewBox="0 0 480 190" role="img" aria-label="Ilustración de un mapa con un marcador de MB Nurme Beauty" focusable="false">
        <rect width="480" height="190" fill="#e9eee5"/>
        <path d="M0 0h139l-42 64H0ZM379 127h101v63H343Z" fill="#cbdcc3"/>
        <g fill="#ddd8cd"><rect x="166" y="13" width="75" height="46" rx="7"/><rect x="273" y="10" width="98" height="49" rx="7"/><rect x="28" y="111" width="90" height="61" rx="7"/><rect x="152" y="126" width="70" height="64" rx="7"/><rect x="400" y="20" width="58" height="61" rx="7"/></g>
        <g fill="none" strokeLinecap="round"><path d="m-20 162 186-67L336 80l164-46M110-20l27 116 18 114M249-20l-8 114 72 119M370-20 350 84l-9 126" stroke="#d1cbbf" strokeWidth="23"/><path d="m-20 162 186-67L336 80l164-46M110-20l27 116 18 114M249-20l-8 114 72 119M370-20 350 84l-9 126" stroke="#fffdf8" strokeWidth="17"/></g>
        <text x="19" y="28" fill="#68745f" fontFamily="Arial,sans-serif" fontSize="12" letterSpacing="2">TACO · LA LAGUNA</text>
        <ellipse cx="258" cy="126" rx="33" ry="10" fill="#bc4a3b" opacity=".14"/>
        <g className="mb-map-pin"><path d="M258 39c-20 0-36 15-36 35 0 26 36 53 36 53s36-27 36-53c0-20-16-35-36-35Z" fill="#d94b42"/><circle cx="258" cy="74" r="13" fill="#fffdf8"/></g>
        <rect x="294" y="100" width="169" height="34" rx="8" fill="#fffdf8" stroke="#d7cfbf"/><text x="306" y="122" fill="#25221f" fontFamily="Arial,sans-serif" fontSize="15" fontWeight="bold">MB Nurme Beauty</text>
        <text x="19" y="175" fill="#68745f" fontFamily="Arial,sans-serif" fontSize="10">Ilustración de ubicación · Pulsa para ver el mapa real</text>
      </svg>
    </span>
    <span className="mb-map-card-copy"><span><strong>Ver MB Nurme Beauty en Google Maps</strong><small>Abre la ubicación y prepara tu ruta</small></span><span className="mb-map-card-arrow" aria-hidden="true">↗</span></span>
  </a>;
}
