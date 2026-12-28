import {useId} from "react";
import {fingerNames, salonMaterial, type NailDesign, type NailStyle} from "@/lib/nail-studio";

// Local origin is the centre of the cuticle. Measurements use the 1086 × 1448 base.
// The five 100px cells of the light atlas retain the original camera perspective.
const fingers = [
  {x:165,y:811,angle:-26,sx:.89,sy:1,sourceX:90,sourceY:675,sourceHeight:144,light:10},
  {x:349,y:421,angle:-4,sx:1,sy:.95,sourceX:310,sourceY:272,sourceHeight:143,light:-4},
  {x:531,y:353,angle:2.6,sx:1.04,sy:1,sourceX:497,sourceY:190,sourceHeight:157,light:-7},
  {x:675,y:426,angle:5.8,sx:.96,sy:.96,sourceX:646,sourceY:270,sourceHeight:150,light:-7},
  {x:816,y:597,angle:8,sx:.78,sy:.82,sourceX:791,sourceY:474,sourceHeight:119,light:-8},
];

const lengths = {short:89,medium:108,long:132,xl:158};

// All shapes share the nail bed. Only the free edge changes with length.
// The thumb is viewed obliquely: its far side disappears under the lateral fold.
function contour(shape:NailDesign["shape"], h:number, thumb=false) {
  const bed=thumb
    ? "M-29 -44 C-28 -29 -26 -7 -21 1 C-15 9 10 5 21 -5 C31 -14 31 -31 30 -44"
    : "M-30 -44 C-30 -29 -30 -15 -24 -8 C-16 2 15 3 24 -8 C30 -15 30 -29 30 -44";
  const tip=-h, side=-44-(h-44)*.48;
  switch(shape){
    case "square": return bed+` C30 ${side} 29 ${tip+10} 28 ${tip+5} Q28 ${tip+1} 23 ${tip+1} Q0 ${tip-1} -23 ${tip+1} Q-28 ${tip+1} -28 ${tip+5} C-29 ${tip+10} -30 ${side} -30 -44Z`;
    case "coffin": return bed+` C30 ${side} 21 ${tip+15} 18 ${tip+5} Q17 ${tip+1} 13 ${tip+1} Q0 ${tip-1} -13 ${tip+1} Q-17 ${tip+1} -18 ${tip+5} C-21 ${tip+15} -30 ${side} -30 -44Z`;
    case "oval": return bed+` C30 ${tip+23} 25 ${tip} 0 ${tip} C-25 ${tip} -30 ${tip+23} -30 -44Z`;
    case "almond": return bed+` C30 ${side} 12 ${tip} 0 ${tip} C-12 ${tip} -30 ${side} -30 -44Z`;
    case "stiletto": return bed+` C30 ${side+2} 12 ${tip+17} 2 ${tip-1} Q0 ${tip-6} -2 ${tip-1} C-12 ${tip+17} -30 ${side+2} -30 -44Z`;
  }
}

export function nailOutline(shape:NailDesign["shape"],length:NailDesign["length"]) {
  return contour(shape,lengths[length]);
}

function Decoration({pattern,h,accent,index,uid}:{uid:string;pattern:NailStyle["pattern"];h:number;accent:string;index:number}) {
  const y=-h*.52;
  switch(pattern){
    case "solid": case "ombre": return null;
    case "french": {
      const centre=-h*.82;
      return <path fill={accent} d={`M-32 -170H32V${centre+33}C25 ${centre+14} 19 ${centre} 0 ${centre}S-25 ${centre+14} -32 ${centre+33}Z`}/>;
    }
    case "flower": return <g fill={accent}>
      {[-.32,-.65].map((pos,j)=><g key={pos} transform={`translate(${j?-7:8} ${h*pos}) rotate(${index*27+j*34}) scale(${j?1:.69})`}>
        {Array.from({length:5},(_,k)=><g key={k} transform={`rotate(${k*72}) scale(1 ${[1,.9,.95,1.08,.93][k]})`}>
          <path d="M0 0C-2-2-9-10-4-13Q0-16 4-13C8-9 2-2 0 0" opacity=".94"/>
          <path d="M0 -2Q-4 -5 -4 -10L0 -5 3 -10Z" fill="#a45b40" opacity=".26"/>
          <path d="M-4 -11Q-1 -16 3 -12" stroke="white" opacity=".57" fill="none"/>
        </g>)}
        <circle r="3.6" fill={`url(#${uid}-gold)`}/><circle cx="-1" cy="-1" r="1" fill="#fff8d7"/>
      </g>)}
      <circle cx="14" cy={y-4} r="1.5"/><circle cx="-11" cy={y+15} r="1"/>
    </g>;
    case "dots": return <g fill={accent}>{Array.from({length:Math.floor(h/17)*3},(_,j)=>
      <circle key={j} cx={(j%3-1)*16} cy={-15-Math.floor(j/3)*17-(j%3===1?8:0)} r="2.5"/>)}</g>;
    case "stars": return <g fill={accent}>{[-.26,-.59,-.76].map((pos,j)=>
      <path key={pos} d="M0-15Q1-1 11 0Q1 1 0 15Q-1 1-11 0Q-1-1 0-15Z" transform={`translate(${j===1?-8:8} ${h*pos}) scale(${j===1?1:.58})`}/>)}</g>;
    case "snow": return <g transform={`translate(0 ${y})`} stroke={accent} strokeWidth="1.6" strokeLinecap="round">{Array.from({length:6},(_,j)=><path key={j} d="M0 0V-21m0 7-5-5m5 5 5-5M-4-10L0-6L4-10" transform={`rotate(${j*60})`}/>)}</g>;
    case "bow": return <g transform={`translate(0 ${y}) rotate(-12)`} fill="none" stroke={accent} strokeWidth="2.5"><path d="M0 0C-28-3-21-26 0 0C28-3 21-26 0 0Q3 13 14 21M0 0Q-1 14-13 25"/><circle r="2" fill={accent}/></g>;
    case "stripes": return <g fill="none" stroke={accent}>{[-1,0,1].map(j=><path key={j} d={`M-34 ${y+j*13+10} C-12 ${y+j*13+9} -2 ${y+j*13-18} 34 ${y+j*13-10}`} strokeWidth={j===0?5:2}/>)}</g>;
  }
}

// The studio photographs are packed in 220 px cells. Coordinates are local to
// each cell: centre, cuticle-to-tip rotation, usable polish width and height.
// Sample *inside* the polish so the model's skin never changes.
const salonSamples = [
  [[110,110,-140,86,142],[104,111,-154,94,153],[107,97,156,88,146],[105,108,157,92,155],[103,109,151,73,137]],
  [[109,117,-108,89,139],[105,106,-124,88,138],[87,110,173,76,114],[55,122,176,74,107],[68,110,-106,60,88]],
  [[118,104,151,73,121],[109,111,-144,99,151],[108,98,-138,104,154],[111,96,152,90,153],[108,110,-146,73,116]],
  [[125,90,132,79,155],[102,117,-136,93,163],[87,86,-140,91,149],[119,75,-128,94,154],[100,105,-119,73,151]],
] as const;

function SalonPolish({row,index,h,square,tint,uid}:{row:number;index:number;h:number;square:boolean;tint:string|null;uid:string}){
  const [x,y,angle,w,height]=salonSamples[row][index];
  // Square tips need a little more bleed to fill the corners of a round sample.
  const bleed=square&&row!==1?1.17:1;
  const transform=`translate(0 ${-h*.49}) scale(${62*bleed/w} ${(h+4)*bleed/height}) rotate(${-angle}) translate(${-index*220-x} ${-row*220-y})`;
  const filterId=uid+"-tint-"+index;
  // Retain the magnetic particles as luminance, remap their pigment and
  // preserve the brightest (white) specular reflections at every hue.
  const ramp=(start:number)=>{
    const value=parseInt((tint??"#ffffff").slice(start,start+2),16)/255;
    return [.025,value*.76,value, .47+.53*value,.92,1].join(" ");
  };
  return <>
    {tint&&<filter id={filterId} colorInterpolationFilters="sRGB">
      <feColorMatrix type="saturate" values="0"/>
      <feComponentTransfer>
        <feFuncR type="table" tableValues={ramp(1)}/>
        <feFuncG type="table" tableValues={ramp(3)}/>
        <feFuncB type="table" tableValues={ramp(5)}/>
      </feComponentTransfer>
    </filter>}
    <g filter={tint?`url(#${filterId})`:undefined}>
      <use href={"#"+uid+"-salon"} transform={transform}/>
    </g>
  </>;
}

function Lighting({uid,salon=false,glitter}:{uid:string;salon?:boolean;glitter:boolean}) {
  return <defs>
    {salon&&<image id={uid+"-salon"} href="/brand/nail-studio/salon-finishes.webp" width="1100" height="880"/>}
    <image id={uid+"-macro"} href="/brand/nail-studio/gel-macro.webp" width="1536" height="1024"/>
    <filter id={uid+"-glaze"} colorInterpolationFilters="sRGB">
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 .99  0 0 0 0 .98  0 0 1.18 0 -.05"/>
    </filter>
    <image id={uid+"-atlas"} href="/brand/nail-studio/gel-reflections.webp" width="500" height="170"/>
    {/* Neutral highlights from the red channel of the emerald manicure. */}
    <filter id={uid+"-window"} colorInterpolationFilters="sRGB">
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 .99  0 0 0 0 .97  1.15 0 0 0 -.046"/>
    </filter>
    <filter id={uid+"-shadow"} x="-40%" y="-30%" width="180%" height="170%">
      <feDropShadow dx="1.6" dy="2.1" stdDeviation="2.5" floodColor="#4a2010" floodOpacity=".35"/>
    </filter>
    <filter id={uid+"-soft"} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.1"/></filter>
    <radialGradient id={uid+"-gold"} cx=".37" cy=".29" r=".72">
      <stop stopColor="#fff5a4"/><stop offset=".5" stopColor="#eab650"/><stop offset="1" stopColor="#75401b"/>
    </radialGradient>
    <linearGradient id={uid+"-volume"}>
      <stop stopColor="#19090b" stopOpacity=".4"/><stop offset=".09" stopColor="#200812" stopOpacity=".14"/>
      <stop offset=".27" stopColor="#fff" stopOpacity=".035"/><stop offset=".47" stopColor="#fff" stopOpacity="0"/>
      <stop offset=".7" stopColor="#240511" stopOpacity=".05"/><stop offset=".91" stopColor="#140412" stopOpacity=".3"/>
      <stop offset="1" stopColor="#291310" stopOpacity=".49"/>
    </linearGradient>
    <radialGradient id={uid+"-dome"} cx=".43" cy=".29" r=".75">
      <stop stopColor="#fff" stopOpacity=".09"/><stop offset=".52" stopColor="#fff" stopOpacity="0"/>
      <stop offset=".92" stopColor="#260813" stopOpacity=".14"/><stop offset="1" stopColor="#551c12" stopOpacity=".32"/>
    </radialGradient>
    <linearGradient id={uid+"-pearl"} x1="0" x2="1" y1=".15" y2=".84">
      <stop stopColor="#fee5a4" stopOpacity=".25"/><stop offset=".27" stopColor="#ae91c9" stopOpacity=".24"/>
      <stop offset=".42" stopColor="#ffd5ed" stopOpacity=".46"/><stop offset=".52" stopColor="#fffde1" stopOpacity=".76"/>
      <stop offset=".69" stopColor="#afebff" stopOpacity=".25"/><stop offset=".95" stopColor="#d58593" stopOpacity=".08"/>
    </linearGradient>
    {glitter&&<pattern id={uid+"-flecks"} width="39" height="53" patternUnits="userSpaceOnUse">
      {Array.from({length:135},(_,i)=><circle key={i} cx={(i*71.73)%39} cy={(i*i*13.9)%53}
        r={i%13===0?1.13:.35+(i%6)*.07} opacity={.3+(i%7)*.09} fill={["#fffad9","#fff","#471b12","#ffcb7c"][i%4]}/>)}
    </pattern>}
  </defs>;
}

function Nail({index,design,uid}:{index:number;design:NailDesign;uid:string}) {
  const {finish,shape,accent}=design;
  const {color,pattern}=design.nails[index];
  const finger=fingers[index], h=lengths[design.length];
  const path=contour(shape,h,index===0);
  const local=uid+"-"+index;
  const paint=(name:string)=>`url(#${uid}-${name})`;
  const narrow=shape==="stiletto"||shape==="almond";
  const matte=finish==="matte";
  const material=salonMaterial(design,index);
  const photo=material&&!material.tint;
  const macroX=[174,477,769,1061,1362][index];
  const centre=finger.light;
  const offset=finger.sourceX-index*100-finger.x;
  const scaleY=(h-(narrow?14:3))/finger.sourceHeight;
  return <>
    <defs>
      <clipPath id={local+"-clip"}><path d={path}/></clipPath>
      <linearGradient id={local+"-fade"} x1="0" y1="1" x2=".12" y2="0">
        <stop stopColor={color}/><stop offset=".22" stopColor={color}/><stop offset=".94" stopColor={accent}/>
      </linearGradient>
      <clipPath id={local+"-highlight"}>
        <rect x={centre-9} y={-h+(narrow?17:10)} width={index===0?16:18} height={h*.69} rx="6"/>
      </clipPath>
    </defs>
    <path d={path} fill={color} filter={paint("shadow")}/>
    <g clipPath={`url(#${local}-clip)`}>
      <path d={path} fill={pattern==="ombre"?`url(#${local}-fade)`:color}/>
      {material&&<SalonPolish row={material.row} index={index} h={h} uid={uid} square={shape==="square"} tint={material.tint?color:null}/>}
      {material&&pattern==="ombre"&&<path d={path} fill={`url(#${local}-fade)`} opacity=".55"/>}
      {!photo&&<Decoration uid={uid} pattern={pattern} accent={accent} h={h} index={index}/>}
      {!photo&&finish==="glitter"&&<path d={path} fill={paint("flecks")}/>}
      {!photo&&finish==="pearl"&&<path d={path} fill={paint("pearl")}/>}
      <path d={path} fill={paint("volume")} transform={index===0?"scale(-1 1)":undefined} opacity={photo ? .6 : matte ? .63 : 1}/>
      <path d={path} fill={paint("dome")}/>
      <path d={path} stroke="#200509" strokeOpacity=".36" strokeWidth="4.6" fill="none" filter={paint("soft")}/>
      <path d={path} stroke="#ffe0bd" strokeOpacity=".18" strokeWidth="1.1" fill="none"/>
      {/* The curved base picks up a fine sliver of light from the cuticle. */}
      <path d={index===0?"M-19 1 Q-7 9 15 -3":"M-20 -7 C-13 -.6 9 .4 20 -7"} fill="none" stroke="#ffe8d9" strokeWidth="1" opacity={matte ? .08 : .26}/>
      <ellipse cx={centre} cy={-h*.59} rx={matte?14:9} ry={h*.32} fill="#fff" opacity={matte ? .09 : .075} filter={paint("soft")}/>
      {(!material||material.row===1)&&!matte&&<g opacity={material ? .58 : .86} transform={`translate(${centre} ${-h*.57}) rotate(${index===0?-8:index*2-3}) scale(${narrow ? .86 : 1} ${h/105})`}>
        <path d="M-3 -23 Q-5 -2 -2 17 C-1 22 1 21 1 15 Q-1 -4 0 -21 Q-1 -27 -3 -23" fill="white"/>
        <path d="M3 -24 Q1 -12 3 6 Q4 -8 3 -24" fill="#fff" opacity=".58"/>
        <ellipse cy="23" rx=".95" ry="1.75" fill="#fff" opacity=".65"/>
      </g>}
      {!matte&&!material&&<g transform={`translate(0 ${-h*.5}) scale(${60/264} ${h/862}) translate(${-macroX} -508)`}>
        <use href={"#"+uid+"-macro"} filter={paint("glaze")} opacity={finish==="pearl" ? .36 : .56}/>
      </g>}
      {!matte&&!material&&<g clipPath={`url(#${local}-highlight)`} opacity={finish==="pearl" ? .24 : .32}>
        <g transform={`scale(${(narrow ? .79 : 1)/finger.sx} ${scaleY}) rotate(${-finger.angle}) translate(${offset} ${finger.sourceY-finger.y})`}>
          <use href={"#"+uid+"-atlas"} filter={paint("window")}/>
        </g>
      </g>}
    </g>
  </>;
}

export default function NailHand({design,selected=-1,onSelect,idPrefix,detail=false}:{
  design:NailDesign;selected?:number;onSelect?:(i:number)=>void;idPrefix?:string;detail?:boolean
}) {
  const reactId=useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const uid=idPrefix??"hand-"+reactId;
  const focus=fingers[selected<0?2:selected];
  const box=detail?`${Math.max(0,focus.x-137)} ${focus.y-198} 276 368`:"0 80 966 1288";
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={box} className="nail-hand" role={onSelect?"group":"img"} aria-label="Simulación de manicura sobre una mano de aspecto fotográfico">
    <Lighting uid={uid} glitter={design.finish==="glitter"} salon={design.reference!==undefined||design.finish==="magnetic"}/>
    <image href="/brand/nail-studio/hand-photo-v2.webp" width="1086" height="1448"/>
    {fingers.map((f,i)=>
      <g key={i} transform={`translate(${f.x} ${f.y}) rotate(${f.angle}) scale(${f.sx} ${f.sy})`}>
        <title>{fingerNames[i]}</title>
        <Nail index={i} design={design} uid={uid}/>
        {onSelect&&<rect x="-52" y={-lengths[design.length]-14} width="104" height={lengths[design.length]+42} fill="transparent" rx="22"
        role="button" tabIndex={detail?-1:0}
        aria-label={`Personalizar ${fingerNames[i].toLowerCase()}`}
        aria-pressed={selected===i} onClick={()=>onSelect(i)}
        onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(i);}}}
        style={{cursor:"pointer"}} className="nail-finger"/>}
        {selected===i&&!detail&&<g className="ns-selection-ring" pointerEvents="none"><circle cy="20" r="8" fill="#762b42" stroke="#fff" strokeWidth="3"/></g>}
      </g>)}
  </svg>;
}


export function NailSamples({design}:{design:NailDesign}){
  const uid="sample-"+useId().replace(/[^a-zA-Z0-9_-]/g,"");
  return <svg viewBox="0 0 398 180" aria-hidden="true">
    <Lighting uid={uid} glitter={design.finish==="glitter"}/>
    {fingers.map((f,i)=><g key={i} transform={`translate(${42+i*79} ${[149,150,144,150,147][i]}) scale(${f.sx} ${f.sy})`}>
      <Nail uid={uid} index={i} design={design}/>
    </g>)}
  </svg>;
}
