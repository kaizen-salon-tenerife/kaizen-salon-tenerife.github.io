import type {Metadata} from "next";
import NailStudio from "./studio";
import "./studio.css";
export const metadata:Metadata={robots:{index:false,follow:false},title:"Demo · Diseña tus uñas | MB Nurme Beauty",description:"Prueba colores, formas y decoraciones para tu próxima manicura. Crea tu idea y compártela con Nurme."};
export default function Page(){return <NailStudio/>;}
