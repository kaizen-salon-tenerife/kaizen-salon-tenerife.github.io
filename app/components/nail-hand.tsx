import {useId} from "react";
import {fingerNames, type NailDesign} from "@/lib/nail-studio";

export function nailOutline(shape:NailDesign["shape"],length:NailDesign["length"]) {
  const h={short:44,medium:68,long:94,xl:116}[length];
  if(shape==="square")return `M-22 0 Q0 12 22 0 L24 ${-h+7} Q24 ${-h} 17 ${-h} L-17 ${-h} Q-24 ${-h} -24 ${-h+7}Z`;
  if(shape==="coffin")return `M-22 0 Q0 12 22 0 L17 ${-h+2} Q0 ${-h-4} -17 ${-h+2}Z`;
  if(shape==="stiletto")return `M-22 0 Q0 12 22 0 Q26 ${-h*.4} 0 ${-h-9} Q-26 ${-h*.4} -22 0Z`;
  if(shape==="oval")return `M-22 0 Q0 12 22 0 C31 ${-h*.7} 17 ${-h} 0 ${-h} C-17 ${-h} -31 ${-h*.7} -22 0Z`;
  return `M-22 0 Q0 12 22 0 Q29 ${-h*.55} 0 ${-h-4} Q-29 ${-h*.55} -22 0Z`;
}
const placement = [{x:149,y:432,r:-43,s:.83},{x:224,y:250,r:-5,s:1},{x:287,y:173,r:-1,s:1.04},{x:351,y:199,r:4,s:.97},{x:420,y:288,r:11,s:.81}];
export default function NailHand({design,selected=-1,onSelect,idPrefix}:{design:NailDesign;selected?:number;onSelect?:(i:number)=>void;idPrefix?:string}) {
  const reactId=useId().replaceAll(":","");
  const uid=idPrefix??`hand-${reactId}`;
  const outline=nailOutline(design.shape,design.length);
  const skin="#c38d66";
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 730" className="nail-hand" role={onSelect?"group":"img"} aria-label="Vista ilustrada de tu manicura" style={{overflow:"visible"}}>
    <defs>
      <linearGradient id={`${uid}-skin`} x1="0" y1="0" x2="1" y2=".35" gradientUnits="objectBoundingBox"><stop offset="0" stopColor={skin}/><stop offset=".36" stopColor={skin}/><stop offset=".62" stopColor="#fff0db" stopOpacity=".52"/><stop offset=".84" stopColor={skin}/><stop offset="1" stopColor="#402116" stopOpacity=".55"/></linearGradient>
      <linearGradient id={`${uid}-light`}><stop stopColor="#fff" stopOpacity=".55"/><stop offset=".22" stopColor="#fff" stopOpacity=".08"/><stop offset=".6" stopColor="#fff" stopOpacity=".04"/><stop offset="1" stopColor="#160c13" stopOpacity=".25"/></linearGradient>
      <linearGradient id={`${uid}-pearl`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".12"/><stop offset=".35" stopColor="#fff" stopOpacity=".7"/><stop offset=".56" stopColor="#dcb8e6" stopOpacity=".18"/><stop offset=".8" stopColor="#fff1bb" stopOpacity=".6"/><stop offset="1" stopColor="#fff" stopOpacity=".08"/></linearGradient>
      <filter id={`${uid}-shadow`} x="-50%" y="-30%" width="200%" height="180%"><feDropShadow dx="12" dy="18" stdDeviation="15" floodColor="#63432b" floodOpacity=".16"/></filter>
      {design.nails.map((n,i)=><linearGradient key={i} id={`${uid}-ombre-${i}`} x1="0" y1="1" x2="0" y2="0"><stop stopColor={n.color}/><stop offset=".75" stopColor={design.accent}/></linearGradient>)}
    </defs>
    <g filter={`url(#${uid}-shadow)`}>
      <path d="M246 740 239 610C203 587 187 559 173 530L110 435C100 414 106 396 123 390C141 384 156 395 171 413L209 460 193 220C191 193 211 180 228 187C241 191 248 202 250 221L261 378 256 141C255 113 275 97 293 104C307 109 312 123 312 141L323 368 328 157C331 129 351 120 367 130C379 138 380 150 380 169L379 393 397 245C402 217 424 212 439 226C449 236 448 251 445 265L421 500C418 546 400 583 385 611L392 740Z" fill={skin}/>
      <path d="M246 740 239 610C203 587 187 559 173 530L110 435C100 414 106 396 123 390C141 384 156 395 171 413L209 460 193 220C191 193 211 180 228 187C241 191 248 202 250 221L261 378 256 141C255 113 275 97 293 104C307 109 312 123 312 141L323 368 328 157C331 129 351 120 367 130C379 138 380 150 380 169L379 393 397 245C402 217 424 212 439 226C449 236 448 251 445 265L421 500C418 546 400 583 385 611L392 740Z" fill={`url(#${uid}-skin)`}/>
      <g fill="none" stroke="#794c35" strokeOpacity=".23" strokeLinecap="round">
        <path d="M211 318q18-8 32-2m-30 6q14-5 25-2M272 261q16-7 32-1m-28 7q13-4 23-1M336 288q17-6 33 0m-29 5q12-3 23 0M401 370q14-4 29 3m-25 3q10-2 20 2M147 458q10-14 24-17M256 565q46 21 104-4m-105 50q47 12 101-3"/>
        <path d="M259 397q9 83-6 144m69-144q-6 79-2 122m56-101q-15 58-19 97" strokeOpacity=".12"/>
      </g>
      <path d="M242 657q69 19 146-1" fill="none" stroke="#b99755" strokeWidth="6"/><path d="M242 665q69 19 147-1" fill="none" stroke="#e3cc98" strokeWidth="2"/>
      {design.nails.map((n,i)=>{const p=placement[i],h={short:44,medium:68,long:94,xl:116}[design.length];return <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`} role={onSelect?"button":undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?`Personalizar ${fingerNames[i].toLowerCase()}`:undefined} aria-pressed={onSelect?selected===i:undefined} onClick={()=>onSelect?.(i)} onKeyDown={e=>{if(onSelect&&(e.key==="Enter"||e.key===" ")){e.preventDefault();onSelect(i);}}} style={{cursor:onSelect?"pointer":undefined,outline:"none"}} className="nail-finger">
        <title>{fingerNames[i]}</title>
        <defs><clipPath id={`${uid}-clip-${i}`}><path d={outline}/></clipPath></defs>
        <path d={outline} fill="none" stroke={selected===i?"#b08b49":"#865944"} strokeWidth={selected===i?6:1} strokeOpacity={selected===i?.9:.3}/>
        <g clipPath={`url(#${uid}-clip-${i})`}>
          <path d={outline} fill={n.pattern==="ombre"?`url(#${uid}-ombre-${i})`:n.color}/>
          {n.pattern==="french"&&<path d={`M-32 ${-h+21}Q0 ${-h+43} 32 ${-h+21}V-130H-32Z`} fill={design.accent}/>} 
          {n.pattern==="dots"&&Array.from({length:9},(_,j)=><circle key={j} cx={(j%3-1)*15} cy={-12-Math.floor(j/3)*22} r="2.7" fill={design.accent}/>)}
          {n.pattern==="flower"&&[-.3,-.74].map((pos,j)=><g key={pos} transform={`translate(${j?-7:7},${h*pos})`} fill={design.accent}>{Array.from({length:5},(_,k)=><ellipse key={k} rx="3.4" ry="6" transform={`rotate(${k*72}) translate(0 -5)`}/>)}<circle r="2.6" fill="#bd985b"/></g>)}
          {n.pattern==="stars"&&[-.25,-.64].map((pos,j)=><path key={pos} d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" transform={`translate(${j?-7:6} ${h*pos}) scale(${j?1:.6})`} fill={design.accent}/>)}
          {n.pattern==="snow"&&<g transform={`translate(0 ${-h*.5})`} stroke={design.accent} strokeWidth="1.6" strokeLinecap="round">{Array.from({length:6},(_,j)=><path key={j} d="M0 0V-18m0 8-5-5m5 5 5-5" transform={`rotate(${j*60})`}/>)}</g>}
          {n.pattern==="bow"&&<g transform={`translate(0 ${-h*.5})`} fill="none" stroke={design.accent} strokeWidth="2"><path d="M0 0C-25-3-18-24 0 0C25-3 18-24 0 0L-10 21M0 0 10 21"/><circle r="2" fill={design.accent}/></g>}
          {n.pattern==="stripes"&&[-1,0,1].map(j=><path key={j} d={`M-30 ${-h*.35+j*20}Q0 ${-h*.7+j*20} 30 ${-h*.4+j*20}`} fill="none" stroke={design.accent} strokeWidth="4"/>)}
          {design.finish!=="matte"&&<path d={outline} fill={`url(#${uid}-light)`}/>}
          {design.finish==="pearl"&&<path d={outline} fill={`url(#${uid}-pearl)`}/>}
          {design.finish==="glitter"&&Array.from({length:50},(_,j)=><circle key={j} cx={((j*17)%47)-23} cy={-((j*23)%(h+5))} r={j%3===0?1.1:.6} fill={j%2?"#fff5cd":"#f9d6a5"} opacity={.35+(j%4)*.17}/>)}
          {design.finish==="gloss"&&<path d={`M-12 -7Q-18 ${-h*.5} -6 ${-h*.8}`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55"/>}
          <path d="M-20 1Q0 10 20 1" fill="none" stroke="#fff3d8" strokeWidth="1" opacity=".4"/>
        </g>
      </g>;})}
    </g>
  </svg>;
}
