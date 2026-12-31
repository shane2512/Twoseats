import type {ReactNode} from "react";
import {Unavailable} from "../../components/screen";
export default async function EventLayout({params,children}:{params:Promise<{id:string}>;children:ReactNode}){
  const {id}=await params;
  return /^[a-f0-9]{64}$/i.test(id)?children:<Unavailable title="Invalid event ID" detail="Check that you copied the entire ID from your organizer."/>;
}
