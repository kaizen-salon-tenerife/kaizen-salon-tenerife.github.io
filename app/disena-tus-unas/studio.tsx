"use client";
/* eslint-disable @next/next/no-img-element -- existing owner-supplied gallery photographs */
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import NailHand,{nailOutline} from "../components/nail-hand";
import {DEFAULT_NAIL_DESIGN,decodeNailDesign,describeNailDesign,encodeNailDesign,fingerNames,nailColors,nailColorName,nailFinishes,nailLengths,nailPatterns,nailPresets,nailShapes,presetNailDesign,manicureTypes,realNailReferences,referenceNailDesign,type NailDesign,type NailStyle} from "@/lib/nail-studio";
import {whatsappLink} from "@/lib/whatsapp-link";

const STORAGE="mb-nail-design-v1";
const tabs=[{id:"shape",name:"Forma y largo"},{id:"color",name:"Color"},{id:"design",name:"Decoración"},{id:"finish",name:"Acabado"}] as const;
export default function NailStudio(){
  const [history,setHistory]=useState<{items:NailDesign[];index:number}>({items:[DEFAULT_NAIL_DESIGN],index:0});
  const design=history.items[history.index];
  const [selected,setSelected]=useState(-1),[tab,setTab]=useState<typeof tabs[number]["id"]>("shape"),[message,setMessage]=useState(""),[shareUrl,setShareUrl]=useState(""),[exporting,setExporting]=useState(false),[name,setName]=useState("Cereza, a tu manera"),[ready,setReady]=useState(false);
  const [detail,setDetail]=useState(false);
  const art=useRef<HTMLDivElement>(null);
  const current=design.nails[selected<0?0:selected];
  const encoded=encodeNailDesign(design);
  const summary=describeNailDesign(design);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{
      try{
        const shared=new URLSearchParams(window.location.search).get("d");
        const restored=decodeNailDesign(shared??window.localStorage.getItem(STORAGE));
        if(restored){setHistory({items:[restored],index:0});setName(shared?"Un diseño para ti":"Tu diseño guardado");setMessage(shared?"Diseño compartido cargado. Puedes seguir personalizándolo.":"Hemos recuperado el diseño que guardaste en este navegador.");}
        else if(shared)setMessage("No hemos podido abrir ese diseño. Puedes crear uno nuevo aquí.");
      }catch{/* Local storage may be unavailable; the studio still works. */}
      setReady(true);
    },0);
    return()=>window.clearTimeout(timer);
  },[]);
  function update(fn:(d:NailDesign)=>NailDesign,label="Tu diseño personal"){
    setHistory(h=>{const next=fn(h.items[h.index]);if(encodeNailDesign(next)===encodeNailDesign(h.items[h.index]))return h;const items=[...h.items.slice(0,h.index+1),next].slice(-30);return {items,index:items.length-1};});
    setName(label);setMessage("");setShareUrl("");
  }
  function style(value:Partial<NailStyle>){update(d=>({...d,nails:d.nails.map((n,i)=>selected<0||selected===i?{...n,...value}:n)}));}
  function save(){try{window.localStorage.setItem(STORAGE,encoded);setMessage("Diseño guardado en este navegador. Lo encontrarás aquí cuando vuelvas.");}catch{setMessage("Este navegador no permite guardar. Puedes descargar la imagen o copiar el enlace.");}}
  async function share(){
    const url=new URL("/disena-tus-unas",window.location.origin);url.searchParams.set("d",encoded);
    try{if(navigator.share){await navigator.share({title:"Mi manicura · MB Nurme Beauty",text:"Esta es mi idea para la próxima manicura.",url:url.href});setMessage("Diseño compartido.");}
      else {await navigator.clipboard.writeText(url.href);setMessage("Enlace del diseño copiado. Puedes enviarlo a quien quieras.");}}
    catch(e){if(e instanceof Error&&e.name==="AbortError")return;setShareUrl(url.href);setMessage("Copia este enlace para compartir tu diseño.");}
  }
  async function download(){
    const svg=art.current?.querySelector("svg");if(!svg||exporting)return;setExporting(true);
    let url="";
    try{
      const source=svg.cloneNode(true) as SVGSVGElement;
      source.setAttribute("width","1000");source.setAttribute("height","1333");
      source.querySelectorAll('[role="button"]').forEach(n=>{n.removeAttribute("role");n.removeAttribute("tabindex");});
      source.setAttribute("viewBox","0 0 1086 1448");
      source.querySelectorAll('.ns-selection-ring').forEach(n=>n.remove());
      await Promise.all(Array.from(source.querySelectorAll('image')).map(async node=>{
        const href=node.getAttribute('href');if(!href)return;
        const response=await fetch(href);if(!response.ok)throw new Error('Image unavailable');
        const blob=await response.blob();
        const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
        node.setAttribute('href',data);
      }));
      url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(source)],{type:"image/svg+xml;charset=utf-8"}));
      const img=new Image();img.src=url;await img.decode();
      const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=1690;
      const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
      ctx.fillStyle="#f5efe5";ctx.fillRect(0,0,1200,1690);ctx.fillStyle="#71593b";ctx.font="22px Arial";ctx.fillText("MB NURME BEAUTY / NAIL STUDIO",70,65);ctx.font="52px Georgia";ctx.fillStyle="#302720";ctx.fillText("Mi próxima manicura",70,135);
      ctx.drawImage(img,100,165,1000,1333);
      ctx.font="22px Arial";ctx.fillStyle="#71593b";
      const line=`${manicureTypes.find(t=>t.id===design.manicure)!.name} · ${nailShapes.find(s=>s.id===design.shape)!.name} · ${nailLengths.find(s=>s.id===design.length)!.name} · ${nailFinishes.find(s=>s.id===design.finish)!.name}`;
      ctx.fillText(line,70,1560);ctx.font="18px Arial";ctx.fillText("Simulación orientativa · Consulta los detalles de tu idea con Nurme.",70,1610);
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw new Error("Export failed");
      const output=URL.createObjectURL(blob),a=document.createElement("a");a.href=output;a.download="mi-manicura-mb-nurme-beauty.png";a.click();window.setTimeout(()=>URL.revokeObjectURL(output),3000);
      setMessage("Imagen preparada. Puedes guardarla y enseñársela a Nurme.");
    }catch{setMessage("No se pudo descargar la imagen en este navegador. Prueba a compartir el enlace.");}
    finally{if(url)URL.revokeObjectURL(url);setExporting(false);}
  }
  function surprise(){
    const pick=<T,>(items:readonly T[])=>items[Math.floor(Math.random()*items.length)];
    update(d=>{const base=pick(nailColors).color,accent=pick(nailColors).color,pattern=pick(nailPatterns).id;return {...d,shape:pick(nailShapes).id,finish:pick(nailFinishes).id,nails:d.nails.map((_,i)=>({color:i===3?accent:base,pattern:i===3?pattern:"solid"}))};},"Una combinación inesperada");
  }
  const wa=whatsappLink("34652430072",`Hola Nurme, he creado una idea para mis uñas en tu web y me gustaría consultártela.\n\n${summary}\n\nMi diseño: https://mb-beauty.leonforge.workers.dev/disena-tus-unas?d=${encoded}\n\n¿Podemos hacer algo parecido?`);
  return <main className="ns-page">
    <header className="ns-header"><Link href="/" className="ns-back">← <span>Volver al inicio</span></Link><Link href="/" className="ns-brand">MB Nurme Beauty<small>NAIL STUDIO</small></Link><Link href="/reservar" className="ns-book-top">Reservar cita ↗</Link></header>
    <div className="ns-intro"><div><p className="ns-eyebrow">TU MANICURA, A TU MANERA · ESTUDIO VIRTUAL</p><h1>Tu próxima <em>obsesión.</em></h1></div><p>Prueba, combina y encuentra tu estilo.<br/>Tu manicura empieza en tu imaginación.</p></div>
    <section className="ns-workspace" aria-label="Personalizador de uñas">
      <div className="ns-preview">
        <div className="ns-preview-top"><span><i/> {detail?fingerNames[selected<0?2:selected]:"Vista previa"}</span><div><button type="button" className="ns-zoom" aria-pressed={detail} onClick={()=>setDetail(v=>!v)}>{detail?"Ver mano":"Ampliar"}</button><button type="button" title="Deshacer último cambio" aria-label="Deshacer último cambio" disabled={history.index===0} onClick={()=>{setHistory(h=>({...h,index:h.index-1}));setName("Tu diseño personal");setShareUrl("");}}>↶</button><button type="button" title="Rehacer cambio" aria-label="Rehacer cambio" disabled={history.index===history.items.length-1} onClick={()=>{setHistory(h=>({...h,index:h.index+1}));setName("Tu diseño personal");setShareUrl("");}}>↷</button></div></div>
        <div className="ns-stage"><div ref={art} className="ns-hand-wrap"><NailHand design={design} selected={selected} detail={detail} onSelect={i=>{setSelected(i);setTab("color");}}/></div>{detail&&<div className="ns-detail-picker" role="group" aria-label="Ver dedo en detalle">{fingerNames.map((finger,i)=><button type="button" key={finger} aria-pressed={(selected<0?2:selected)===i} onClick={()=>setSelected(i)}>{finger}</button>)}</div>}</div>
        <div className="ns-preview-bottom"><div><small>TU COMBINACIÓN</small><h2>{name}</h2></div><span>{nailShapes.find(s=>s.id===design.shape)?.name}<br/>{nailFinishes.find(s=>s.id===design.finish)?.name}</span></div>
        <p className="ns-simulation">{detail?"Elige otro dedo para verlo de cerca.":"Toca una uña para personalizarla."} Simulación orientativa.</p>
      </div>
      <div className="ns-controls">
        <div className="ns-controls-heading"><p className="ns-eyebrow">EL ESTILO LO PONES TÚ</p><h2>Hazlo tuyo.</h2><p>Empieza por la forma. Después, juega con el color.</p></div>
        <div className="ns-tabs" role="tablist" aria-label="Pasos de personalización">{tabs.map((t,i)=><button key={t.id} role="tab" type="button" id={`ns-tab-${t.id}`} aria-selected={tab===t.id} aria-controls={`ns-panel-${t.id}`} tabIndex={tab===t.id?0:-1} onKeyDown={e=>{if(["ArrowRight","ArrowLeft","Home","End"].includes(e.key)){e.preventDefault();const n=e.key==="Home"?0:e.key==="End"?tabs.length-1:(i+(e.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;setTab(tabs[n].id);document.getElementById(`ns-tab-${tabs[n].id}`)?.focus();}}} onClick={()=>setTab(t.id)}><span>0{i+1}</span>{t.name}</button>)}</div>
        <div className="ns-editor" role="tabpanel" id={`ns-panel-${tab}`} aria-labelledby={`ns-tab-${tab}`}>
          {tab==="shape"&&<><h3>¿Qué tipo de manicura?</h3><div className="ns-manicures">{manicureTypes.map(t=><button type="button" key={t.id} aria-pressed={design.manicure===t.id} onClick={()=>update(d=>({...d,manicure:t.id}))}><strong>{t.name}</strong><small>{t.detail}</small></button>)}</div><h3>Una forma para ti</h3><div className="ns-shape-grid">{nailShapes.map(s=><button type="button" key={s.id} aria-pressed={design.shape===s.id} className={design.shape===s.id?"is-selected":""} onClick={()=>update(d=>({...d,shape:s.id}))}><svg viewBox="-42 -120 84 132" width="40" height="58" aria-hidden="true"><path d={nailOutline(s.id,"medium")} fill="#d5b4aa" stroke="currentColor" strokeWidth="1"/></svg><span>{s.name}</span></button>)}</div><h3>¿Qué largo te apetece?</h3><div className="ns-segmented" role="group" aria-label="Largo de uñas">{nailLengths.map(l=><button type="button" key={l.id} aria-pressed={design.length===l.id} onClick={()=>update(d=>({...d,length:l.id}))}>{l.name}</button>)}</div><p className="ns-editor-tip">¿Algo natural o un poco más atrevido? Puedes cambiarlo tantas veces como quieras.</p></>}
          {(tab==="color"||tab==="design")&&<div className="ns-fingers"><h3>¿Todas iguales o una diferente?</h3><div role="group" aria-label="Uñas que quieres personalizar"><button type="button" aria-pressed={selected===-1} onClick={()=>setSelected(-1)}>Todas</button>{fingerNames.map((f,i)=><button type="button" key={f} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{f}</button>)}</div><p>{selected<0?"Los cambios se aplican a las cinco uñas.":`Estás personalizando el ${fingerNames[selected].toLowerCase()}.`}</p></div>}
          {tab==="color"&&<><h3>Tu color del momento <span>{nailColorName(current.color)}</span></h3><div className="ns-colors" role="group" aria-label="Colores de esmalte">{nailColors.map(c=><button type="button" key={c.name} style={{backgroundColor:c.color}} aria-label={`Esmalte ${c.name.toLowerCase()}`} aria-pressed={current.color===c.color} title={c.name} onClick={()=>style({color:c.color})}>{current.color===c.color&&<span style={{color:["#f4e9dc","#edc3cb","#ecc1a7"].includes(c.color)?"#5b4035":"white"}}>✓</span>}</button>)}</div><label className="ns-custom-color"><span>¿Tienes otro color en mente?</span><input aria-label="Elegir un color personalizado" type="color" value={current.color} onChange={e=>style({color:e.target.value})}/></label></>}
          {tab==="design"&&<><h3>El detalle marca la diferencia</h3><div className="ns-patterns">{nailPatterns.map(p=><button type="button" key={p.id} aria-pressed={current.pattern===p.id} onClick={()=>style({pattern:p.id})}><span className={`ns-pattern-sample ns-sample-${p.id}`} style={{background:current.color,color:design.accent}} aria-hidden="true">{p.id==="flower"?"✿":p.id==="stars"?"✦":p.id==="dots"?"• •":p.id==="snow"?"❄":p.id==="bow"?"⋈":p.id==="stripes"?"≋":""}</span>{p.name}</button>)}</div><label className="ns-custom-color"><span>Color de puntas y detalles</span><input aria-label="Color de la decoración" type="color" value={design.accent} onChange={e=>update(d=>({...d,accent:e.target.value}))}/></label></>}
          {tab==="finish"&&<><h3>La última pincelada</h3><div className="ns-finishes">{nailFinishes.map(f=><button type="button" key={f.id} aria-pressed={design.finish===f.id} onClick={()=>update(d=>({...d,finish:f.id}))}><span className={`ns-finish-sample ns-finish-${f.id}`} style={{backgroundColor:current.color}} aria-hidden="true"/><span>{f.name}<small>{{gloss:"Luminoso y clásico",matte:"Suave y aterciopelado",pearl:"Un reflejo delicado",glitter:"Un toque de brillo"}[f.id]}</small></span><b aria-hidden="true">{design.finish===f.id?"✓":""}</b></button>)}</div><p className="ns-editor-tip">Es una idea visual. Nurme te ayudará a elegir los tonos y técnicas disponibles en el centro.</p></>}
        </div>
        <div className="ns-controls-footer"><button type="button" className="ns-surprise" onClick={surprise}><span aria-hidden="true">✧</span> Sorpréndeme</button><button type="button" className="ns-reset" onClick={()=>{update(()=>DEFAULT_NAIL_DESIGN,"Cereza, a tu manera");setSelected(-1);setDetail(false);}}>Empezar de nuevo</button></div>
      </div>
    </section>
    <section className="ns-real-work" aria-label="Plantillas inspiradas en trabajos reales de Nurme"><div className="ns-real-heading"><div><p className="ns-eyebrow">HECHAS EN MB NURME BEAUTY</p><h2>De sus manos a tu inspiración.</h2></div><p>Elige una fotografía para probar sus tonos y detalles en la mano virtual. La simulación es una interpretación del trabajo real.</p></div><div className="ns-real-grid">{realNailReferences.map((p,i)=><button type="button" key={p.name} aria-pressed={design.reference===i} onClick={()=>{update(d=>referenceNailDesign(i,d.manicure),p.name);setSelected(-1);setDetail(false);document.querySelector(".ns-workspace")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"});}}><div><img src={p.image} alt={p.alt} width="1254" height="1254" loading="lazy"/><span>TRABAJO REAL DE NURME</span></div><strong>{p.name}</strong><small>Probar esta inspiración ↗</small></button>)}</div></section>
    <section className="ns-inspiration" aria-label="Diseños para empezar"><div><p className="ns-eyebrow">¿UN POCO DE INSPIRACIÓN?</p><h2>Empieza por un flechazo.</h2></div><div className="ns-preset-grid">{nailPresets.map((p,i)=><button key={p.name} type="button" onClick={()=>{update(d=>presetNailDesign(i,d.manicure),p.name);setSelected(-1);setDetail(false);}}><div className="ns-preset-art" style={{background:p.color+"15"}} aria-hidden="true">{Array.from({length:5},(_,j)=><i key={j} className={`ns-preset-nail ns-sample-${p.pattern}`} style={{background:p.color,height:36+((j===0||j===4)?0:j===2?18:10),color:p.name==="Noche dorada"?"#ba9658":"#f7eee3"}}>{p.pattern==="flower"?"✿":p.pattern==="stars"?"✦":""}</i>)}</div><strong>{p.name}</strong><small>{p.description}</small><span>Probar diseño ↗</span></button>)}</div></section>
    <section className="ns-takeaway"><div><p className="ns-eyebrow">DE LA PANTALLA A TUS MANOS</p><h2>¿Te has enamorado?</h2><p>Guarda tu idea o compártela con Nurme.<br/>Juntas encontraréis cómo hacerla tuya.</p></div><div className="ns-takeaway-actions"><div><button type="button" onClick={save} disabled={!ready}>Guardar diseño</button><button type="button" onClick={()=>void download()} disabled={exporting}>{exporting?"Preparando imagen…":"Descargar imagen ↓"}</button><button type="button" onClick={()=>void share()}>Compartir enlace ↗</button></div><a className="ns-whatsapp" href={wa} target="_blank" rel="noopener noreferrer">Consultar mi diseño con Nurme ↗</a><Link className="ns-reserve" href={`/reservar?diseno=${encodeURIComponent(encoded)}`}>Reservar con esta idea <span>↗</span></Link><small>La simulación no calcula un precio ni garantiza un diseño exacto. Confirma los detalles con Nurme.</small></div></section>
    <div className="ns-feedback" role="status" aria-live="polite">{message}</div>{shareUrl&&<label className="ns-share-fallback">Enlace para compartir<input readOnly value={shareUrl} onFocus={e=>e.target.select()}/></label>}
    <footer className="ns-footer"><Link href="/">MB Nurme Beauty</Link><span>Tu estilo. Tu momento.</span><Link href="/privacidad">Privacidad</Link></footer>
  </main>;
}
