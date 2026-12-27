import {useId} from "react";
import {fingerNames, type NailDesign} from "@/lib/nail-studio";

export function nailOutline(shape:NailDesign["shape"],length:NailDesign["length"]) {
  const h={short:54,medium:76,long:102,xl:124}[length];
  if(shape==="square")return `M-22 0 Q0 12 22 0 L24 ${-h+7} Q24 ${-h} 17 ${-h} L-17 ${-h} Q-24 ${-h} -24 ${-h+7}Z`;
  if(shape==="coffin")return `M-22 0 Q0 12 22 0 L17 ${-h+2} Q0 ${-h-4} -17 ${-h+2}Z`;
  if(shape==="stiletto")return `M-22 0 Q0 12 22 0 Q26 ${-h*.4} 0 ${-h-9} Q-26 ${-h*.4} -22 0Z`;
  if(shape==="oval")return `M-22 0 Q0 12 22 0 C31 ${-h*.7} 17 ${-h} 0 ${-h} C-17 ${-h} -31 ${-h*.7} -22 0Z`;
  return `M-21 0 C-12 9 12 9 21 0 C25 ${-h*.28} 23 ${-h*.56} 14 ${-h*.8} C8 ${-h*.98} 3 ${-h-3} 0 ${-h-3} C-3 ${-h-3} -8 ${-h*.98} -14 ${-h*.8} C-23 ${-h*.56} -25 ${-h*.28} -21 0Z`;
}
// Fixed photographic hand: nail anchors follow the visible cuticle, never the fingertip.
const placement=[{x:158,y:803,r:-36,s:1.48},{x:350,y:412,r:-7,s:1.38},{x:531,y:347,r:2,s:1.4},{x:674,y:420,r:7,s:1.32},{x:816,y:592,r:16,s:1.03}];
function lacquerChannel(hex:string,channel:number){
  const value=parseInt(hex.slice(1+channel*2,3+channel*2),16)/255;
  return [0,value*.08,value*.16,value*.25,value*.35,value*.48,value*.62,value*.76,value*.88,value,1].join(" ");
}
export default function NailHand({design,selected=-1,onSelect,idPrefix}:{design:NailDesign;selected?:number;onSelect?:(i:number)=>void;idPrefix?:string}) {
  const reactId=useId().replaceAll(":","");
  const uid=idPrefix??`hand-${reactId}`;
  const outline=nailOutline(design.shape,design.length);
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1086 1448" className="nail-hand" role={onSelect?"group":"img"} aria-label="Simulación de manicura sobre una mano de aspecto fotográfico">
    <defs>
      <linearGradient id={`${uid}-curve`}><stop stopColor="#150b14" stopOpacity=".42"/><stop offset=".14" stopColor="#fff" stopOpacity=".08"/><stop offset=".34" stopColor="#fff" stopOpacity=".19"/><stop offset=".6" stopColor="#fff" stopOpacity="0"/><stop offset=".86" stopColor="#140813" stopOpacity=".12"/><stop offset="1" stopColor="#140813" stopOpacity=".42"/></linearGradient>
      <linearGradient id={`${uid}-pearl`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".12"/><stop offset=".35" stopColor="#fff" stopOpacity=".7"/><stop offset=".56" stopColor="#dcb8e6" stopOpacity=".18"/><stop offset=".8" stopColor="#fff1bb" stopOpacity=".6"/><stop offset="1" stopColor="#fff" stopOpacity=".08"/></linearGradient>
      <filter id={`${uid}-contact`} x="-40%" y="-30%" width="180%" height="180%"><feDropShadow dx="1.5" dy="2" stdDeviation="1.7" floodColor="#48291f" floodOpacity=".35"/></filter>
      <filter id={`${uid}-softbox`}><feGaussianBlur stdDeviation=".9"/></filter>
      {design.nails.map((n,i)=><g key={i}>
        <linearGradient id={`${uid}-ombre-${i}`} x1="0" y1="1" x2="0" y2="0"><stop stopColor={n.color}/><stop offset=".85" stopColor={design.accent}/></linearGradient>
        <filter id={`${uid}-enamel-${i}`} colorInterpolationFilters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="table" tableValues={lacquerChannel(n.color,0)}/><feFuncG type="table" tableValues={lacquerChannel(n.color,1)}/><feFuncB type="table" tableValues={lacquerChannel(n.color,2)}/></feComponentTransfer></filter>
      </g>)}
    </defs>
    <image href="/brand/nail-studio/hand-photo-v2.webp" x="0" y="0" width="1086" height="1448"/>
    {design.nails.map((n,i)=>{const p=placement[i],h={short:54,medium:76,long:102,xl:124}[design.length];return <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`} role={onSelect?"button":undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?`Personalizar ${fingerNames[i].toLowerCase()}`:undefined} aria-pressed={onSelect?selected===i:undefined} onClick={()=>onSelect?.(i)} onKeyDown={e=>{if(onSelect&&(e.key==="Enter"||e.key===" ")){e.preventDefault();onSelect(i);}}} style={{cursor:onSelect?"pointer":undefined,outline:"none"}} className="nail-finger">
      <title>{fingerNames[i]}</title>
      <defs><clipPath id={`${uid}-clip-${i}`}><path d={outline}/></clipPath></defs>
      <path d={outline} fill={n.color} filter={`url(#${uid}-contact)`}/>
      <g clipPath={`url(#${uid}-clip-${i})`}>
        <path d={outline} fill={n.pattern==="ombre"?`url(#${uid}-ombre-${i})`:n.color}/>
        {design.finish!=="matte"&&n.pattern!=="ombre"&&<image href="/brand/nail-studio/lacquer-material-v2.webp" x="-25" y={-h-5} width="50" height={h+13} preserveAspectRatio="none" filter={`url(#${uid}-enamel-${i})`}/>}
          {n.pattern==="french"&&<path d={`M-32 ${-h+11}Q0 ${-h+31} 32 ${-h+11}V-170H-32Z`} fill={design.accent}/>}
          {n.pattern==="dots"&&Array.from({length:9},(_,j)=><circle key={j} cx={(j%3-1)*15} cy={-12-Math.floor(j/3)*22} r="2.7" fill={design.accent}/>)}
          {n.pattern==="flower"&&[-.3,-.74].map((pos,j)=><g key={pos} transform={`translate(${j?-7:7},${h*pos})`} fill={design.accent}>{Array.from({length:5},(_,k)=><ellipse key={k} rx="3.4" ry="6" transform={`rotate(${k*72}) translate(0 -5)`}/>)}<circle r="2.6" fill="#bd985b"/></g>)}
          {n.pattern==="stars"&&[-.25,-.64].map((pos,j)=><path key={pos} d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" transform={`translate(${j?-7:6} ${h*pos}) scale(${j?1:.6})`} fill={design.accent}/>)}
          {n.pattern==="snow"&&<g transform={`translate(0 ${-h*.5})`} stroke={design.accent} strokeWidth="1.6" strokeLinecap="round">{Array.from({length:6},(_,j)=><path key={j} d="M0 0V-18m0 8-5-5m5 5 5-5" transform={`rotate(${j*60})`}/>)}</g>}
          {n.pattern==="bow"&&<g transform={`translate(0 ${-h*.5})`} fill="none" stroke={design.accent} strokeWidth="2"><path d="M0 0C-25-3-18-24 0 0C25-3 18-24 0 0L-10 21M0 0 10 21"/><circle r="2" fill={design.accent}/></g>}
          {n.pattern==="stripes"&&[-1,0,1].map(j=><path key={j} d={`M-30 ${-h*.35+j*20}Q0 ${-h*.7+j*20} 30 ${-h*.4+j*20}`} fill="none" stroke={design.accent} strokeWidth="4"/>)}

        <path d={outline} fill={`url(#${uid}-curve)`}/>
        {design.finish==="pearl"&&<path d={outline} fill={`url(#${uid}-pearl)`}/>}
        {design.finish==="glitter"&&Array.from({length:110},(_,j)=><circle key={j} cx={((j*17)%47)-23} cy={-((j*23)%(h+5))} r={j%5===0?.48:.23} fill={j%2?"#fff5cd":"#f9d6a5"} opacity={.35+(j%4)*.13}/>)}
        {design.finish!=="matte"&&<path d={`M-10 -9C-14 ${-h*.35} -13 ${-h*.7} -8 ${-h*.85}`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".37" filter={`url(#${uid}-softbox)`}/>}
        <path d="M-20 1Q0 10 20 1" fill="none" stroke="#fff3e8" strokeWidth=".65" opacity=".55"/>
      </g>
      {selected===i&&<path className="ns-selection-ring" d={outline} fill="none" stroke="#e9c780" strokeWidth="1.8" strokeDasharray="3 3"/>}
    </g>;})}
  </svg>;
}
