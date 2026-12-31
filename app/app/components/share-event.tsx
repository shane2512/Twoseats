"use client";
import {useState} from "react";

export default function ShareEvent({path,label="Copy event link"}:{path?:string;label?:string}){
  const [status,setStatus]=useState("");
  async function copy(){
    const url=location.origin+(path || location.pathname);
    try{
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    }catch {setStatus("Copy this link manually — "+url);}
  }
  return <div className="actions"><button className="quiet" type="button" onClick={()=>void copy()}>{label}</button>
    <span role="status">{status}</span></div>;
}
