"use client";

import { useState } from "react";

export default function ShareEvent() {
  const [status,setStatus]=useState("");
  return <span><button onClick={()=>void navigator.clipboard.writeText(window.location.href).then(()=>setStatus("Event link copied.")).catch(()=>setStatus("Could not copy. Use the address bar."))}>Copy event link</button><span role="status"> {status}</span></span>;
}
