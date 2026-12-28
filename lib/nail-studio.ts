export const nailShapes = [{id:"almond",name:"Almendrada"},{id:"oval",name:"Ovalada"},{id:"square",name:"Cuadrada"},{id:"coffin",name:"Bailarina"},{id:"stiletto",name:"Stiletto"}] as const;
export const nailLengths = [{id:"short",name:"Corto · S"},{id:"medium",name:"Medio · M"},{id:"long",name:"Largo · L"},{id:"xl",name:"Extra largo · XL"}] as const;
export const manicureTypes=[{id:"traditional",name:"Tradicional",detail:"Esmalte clásico"},{id:"semi",name:"Semipermanente",detail:"Color sobre tu uña"},{id:"softgel",name:"Softgel",detail:"Extensiones con tips"},{id:"acrylic",name:"Acrílico",detail:"Extensiones esculpidas"}] as const;
export const nailFinishes = [{id:"gloss",name:"Brillo"},{id:"matte",name:"Mate"},{id:"pearl",name:"Perlado"},{id:"glitter",name:"Purpurina"},{id:"magnetic",name:"Ojo de gato"}] as const;
export const nailPatterns = [{id:"solid",name:"Liso"},{id:"french",name:"Francesa"},{id:"ombre",name:"Degradado"},{id:"dots",name:"Lunares"},{id:"flower",name:"Flores"},{id:"stars",name:"Estrellas"},{id:"snow",name:"Copos"},{id:"bow",name:"Lazos"},{id:"stripes",name:"Líneas"}] as const;
export const nailColors = [
  {name:"Cereza",color:"#9d253f"},{name:"Rojo pasión",color:"#d6373f"},{name:"Vino",color:"#592535"},{name:"Rosa nude",color:"#cb9691"},
  {name:"Ballet",color:"#edc3cb"},{name:"Milky",color:"#f4e9dc"},{name:"Chocolate",color:"#60443b"},{name:"Caramelo",color:"#b58262"},
  {name:"Coral",color:"#e78372"},{name:"Melocotón",color:"#ecc1a7"},{name:"Fucsia",color:"#c42b7a"},{name:"Malva",color:"#967c9c"},
  {name:"Lavanda",color:"#beb0db"},{name:"Azul cielo",color:"#92bdd2"},{name:"Azul noche",color:"#293d68"},{name:"Pistacho",color:"#a5b789"},
  {name:"Oliva",color:"#6b7556"},{name:"Esmeralda",color:"#256657"},{name:"Negro",color:"#29262b"},{name:"Dorado",color:"#ba9658"},
  {name:"Rosa porcelana",color:"#f2d9cf"},{name:"Rosa té",color:"#b56c76"},{name:"Frambuesa",color:"#bd1546"},{name:"Granate",color:"#6c1127"},{name:"Ciruela",color:"#4c203c"},
  {name:"Arena",color:"#dbc0a3"},{name:"Moka",color:"#8c6258"},{name:"Salvia",color:"#84998c"},{name:"Verde botella",color:"#084634"},{name:"Azul tinta",color:"#15253d"},
] as const;
export const fingerNames = ["Pulgar","Índice","Corazón","Anular","Meñique"] as const;
export type NailStyle = { color:string; pattern:typeof nailPatterns[number]["id"] };
export type NailDesign = { shape:typeof nailShapes[number]["id"]; length:typeof nailLengths[number]["id"]; finish:typeof nailFinishes[number]["id"]; manicure:typeof manicureTypes[number]["id"]; reference?:number; accent:string; nails:NailStyle[] };
export const DEFAULT_NAIL_DESIGN:NailDesign = {shape:"almond",length:"medium",finish:"gloss",manicure:"semi",accent:"#f7eee3",nails:Array.from({length:5},(_,i)=>({color:i===3?"#cb9691":"#9d253f",pattern:i===3?"french":"solid"}))};
export const nailPresets = [
  {name:"Cereza elegante",description:"Un clásico con carácter",color:"#9d253f",pattern:"solid",shape:"almond",finish:"gloss"},
  {name:"French de siempre",description:"Nude y puntas marfil",color:"#cb9691",pattern:"french",shape:"square",finish:"gloss"},
  {name:"Nube de leche",description:"Suave, limpio, luminoso",color:"#f4e9dc",pattern:"solid",shape:"oval",finish:"pearl"},
  {name:"Jardín de lavanda",description:"Flores y tonos suaves",color:"#beb0db",pattern:"flower",shape:"almond",finish:"gloss"},
  {name:"Noche dorada",description:"Brillos para tu momento",color:"#29262b",pattern:"stars",shape:"coffin",finish:"glitter"},
  {name:"Coral de verano",description:"Un toque de alegría",color:"#e78372",pattern:"ombre",shape:"almond",finish:"gloss"},
] as const;
const hex = (v:unknown):v is string => typeof v==="string" && /^#[a-f0-9]{6}$/i.test(v);
export function validNailDesign(v:unknown):v is NailDesign {
  if(!v||typeof v!=="object")return false;
  const d=v as NailDesign;
  return nailShapes.some(s=>s.id===d.shape)&&nailLengths.some(s=>s.id===d.length)&&nailFinishes.some(s=>s.id===d.finish)
    &&manicureTypes.some(t=>t.id===d.manicure)&&(d.reference===undefined||(Number.isInteger(d.reference)&&d.reference>=0&&d.reference<4))&&hex(d.accent)&&Array.isArray(d.nails)&&d.nails.length===5
    &&d.nails.every(n=>n&&hex(n.color)&&nailPatterns.some(p=>p.id===n.pattern));
}
export function encodeNailDesign(d:NailDesign) {
  return ["2",d.manicure,d.shape,d.length,d.finish,d.accent.slice(1),d.reference??"_",...d.nails.map(n=>n.color.slice(1)+"-"+n.pattern)].join(".");
}
export function decodeNailDesign(value:string|null):NailDesign|null {
  if(!value||value.length>240)return null;
  const [version,manicure,shape,length,finish,accent,reference,...nails]=value.split(".");
  if(version!=="2"||nails.length!==5)return null;
  const d={shape,length,finish,manicure,...(reference!=="_"?{reference:Number(reference)}:{}),accent:"#"+accent,nails:nails.map(n=>{const [color,pattern]=n.split("-");return {color:"#"+color,pattern};})};
  if(!validNailDesign(d))return null;
  return d;
}
export function nailColorName(color:string) { return nailColors.find(c=>c.color===color)?.name??({"#175846":"Esmeralda profunda","#861b39":"Borgoña","#a91836":"Rojo cereza"} as Record<string,string>)[color]??color.toUpperCase(); }
export function describeNailDesign(d:NailDesign) {
  const shape=nailShapes.find(s=>s.id===d.shape)!.name.toLowerCase(),length=nailLengths.find(s=>s.id===d.length)!.name,finish=nailFinishes.find(s=>s.id===d.finish)!.name.toLowerCase();
  const same=d.nails.every(n=>n.color===d.nails[0].color&&n.pattern===d.nails[0].pattern);
  const details=same?`${nailColorName(d.nails[0].color)}, ${nailPatterns.find(p=>p.id===d.nails[0].pattern)!.name.toLowerCase()}`:d.nails.map((n,i)=>`${fingerNames[i]}: ${nailColorName(n.color)}, ${nailPatterns.find(p=>p.id===n.pattern)!.name.toLowerCase()}`).join("; ");
  return `${manicureTypes.find(t=>t.id===d.manicure)!.name}: forma ${shape}, largo ${length}, acabado ${finish}. ${details}.${d.reference!==undefined?` Inspiración: trabajo real ${d.reference+1} de Nurme.`:""}`;
}
export function presetNailDesign(index:number,manicure:NailDesign["manicure"]="semi"):NailDesign {
  const p=nailPresets[index]??nailPresets[0];
  return {shape:p.shape,length:"medium",finish:p.finish,manicure,accent:p.name==="Noche dorada"?"#ba9658":"#f7eee3",nails:Array.from({length:5},()=>({color:p.color,pattern:p.pattern}))};
}

export const realNailReferences=[
 {name:"Esmeralda brillante",image:"/brand/gallery/manicure-1.png",alt:"Manicura verde esmeralda realizada por Nurme",color:"#175846",shape:"oval",length:"short",finish:"magnetic"},
 {name:"Borgoña luminoso",image:"/brand/gallery/manicure-2.png",alt:"Manicura borgoña brillante realizada por Nurme",color:"#861b39",shape:"square",length:"short",finish:"magnetic"},
 {name:"Rojo de invierno",image:"/brand/gallery/manicure-3.png",alt:"Manicura roja con copos y líneas blancas realizada por Nurme",color:"#a91836",shape:"oval",length:"short",finish:"gloss"},
 {name:"French de fiesta",image:"/brand/gallery/manicure-4.png",alt:"Manicura rosa con puntas rojas y detalles de lazos realizada por Nurme",color:"#edc3cb",shape:"almond",length:"medium",finish:"gloss"},
] as const;
export function referenceNailDesign(index:number,manicure:NailDesign["manicure"]="semi"):NailDesign{
 const p=realNailReferences[index]??realNailReferences[0];
 const patterns:NailStyle["pattern"][]=index===2?["solid","snow","stripes","snow","solid"]:index===3?["french","snow","stripes","bow","french"]:Array.from({length:5},()=>"solid");
 return {shape:p.shape,length:p.length,finish:p.finish,manicure,reference:index,accent:index===3?"#bd1935":"#fff8ef",nails:patterns.map(pattern=>({color:p.color,pattern}))};
}


// A photo is a material inside the nail outline. Resizing does not invalidate it.
export function salonMaterial(d:NailDesign, index:number) {
  const ref=d.reference;
  const nail=d.nails[index];
  if(ref!==undefined){
    const original=referenceNailDesign(ref);
    if(d.finish===original.finish&&nail.color===original.nails[index].color
      &&nail.pattern===original.nails[index].pattern&&(nail.pattern==="solid"||d.accent===original.accent)){
      return {row:ref,tint:false};
    }
  }
  if(d.finish==="magnetic")return {row:ref===1?1:0,tint:true};
  return null;
}
