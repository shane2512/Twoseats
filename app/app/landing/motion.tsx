"use client";

import {useLayoutEffect} from "react";
import Lenis from "lenis";
import {gsap} from "gsap";
import {ScrollTrigger} from "gsap/ScrollTrigger";
import {drawLight,pathRenderer} from "./light";

function animate(root:HTMLElement, light:CanvasRenderingContext2D, path:CanvasRenderingContext2D){
  const query=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const opening=query(".opening");
  const stage=query(".stage");
  const journey=query(".journey");
  const paintPath=pathRenderer(path);
  const lenis=new Lenis({lerp:.085,wheelMultiplier:.91,smoothWheel:true,anchors:true});
  lenis.on("scroll",ScrollTrigger.update);
  let last=-1;
  const tick=(time:number)=>{
    lenis.raf(time*1000);
    if(time-last>=.031 && window.scrollY<window.innerHeight*1.3){
      drawLight(light,time);
      last=time;
    }
  };
  gsap.ticker.add(tick);
  const listeners=new AbortController();
  const ctx=gsap.context(()=>{
    if(matchMedia("(pointer:fine)").matches){
      const pointer=query(".pointer");
      const x=gsap.quickTo(pointer,"x",{duration:.3,ease:"power3.out"});
      const y=gsap.quickTo(pointer,"y",{duration:.3,ease:"power3.out"});
      window.addEventListener("pointermove",e=>{
        pointer.style.display="block";
        x(e.clientX); y(e.clientY);
      },{signal:listeners.signal});
      document.documentElement.addEventListener("pointerleave",()=>pointer.style.display="none",{signal:listeners.signal});
      listeners.signal.addEventListener("abort",()=>pointer.style.display="none");
    }
    const intro=query(".intro");
    gsap.to("[data-roll]",{attr:{transform:"translate(0 -280)"},ease:"power2.inOut",duration:1,stagger:.083,
      scrollTrigger:{trigger:intro,start:"top top",end:"65% top",scrub:.45}});
    gsap.to(light.canvas,{yPercent:13,ease:"none",scrollTrigger:{trigger:intro,start:"top top",end:"bottom top",scrub:true}});
    gsap.to([opening,stage],{"--field":"#111",ease:"none",scrollTrigger:{trigger:opening,start:"bottom 93%",end:"bottom 20%",scrub:true}});
    gsap.from(".roles > div",{y:26,opacity:.35,stagger:.07,duration:.7,ease:"power3.out",
      scrollTrigger:{trigger:".roles",start:"top bottom",end:"top 65%",scrub:true}});
    const clock={time:3.3};
    const draw=()=>paintPath(clock.time);
    const resize=()=>{
      const density=Math.min(1.6,window.devicePixelRatio);
      path.canvas.width=Math.round(stage.clientWidth*density);
      path.canvas.height=Math.round(stage.clientHeight*density);
      draw();
    };
    resize();
    ScrollTrigger.addEventListener("refreshInit",resize);
    listeners.signal.addEventListener("abort",()=>ScrollTrigger.removeEventListener("refreshInit",resize));
    const sequence=gsap.timeline({defaults:{ease:"none"},scrollTrigger:{
      trigger:journey,start:"top top",end:"bottom bottom",scrub:.68,invalidateOnRefresh:true,
    }});
    // Positions are seconds in the recording, relative to the dark stage.
    const at=(time:number)=>time-3.3;
    sequence.to(clock,{time:15.85,duration:at(15.85),onUpdate:draw},0)
      .to(".shade",{backgroundPosition:"90% 80%",duration:at(11.9)},0)
      .to(path.canvas,{"--bottom":1,duration:.5},at(10.1))
      .to(".home-mark",{color:"#171717",duration:.32},at(11.7));
    const chapters=root.querySelectorAll<HTMLElement>(".chapter");
    chapters.forEach((chapter,i)=>{
      const enter=[3.85,4.97,5.88,6.67,7.55][i];
      const exit=[4.85,5.76,6.56,7.42,10.1][i];
      sequence.fromTo(chapter,{opacity:0,y:32,clipPath:"inset(0 0 100% 0)"},
        {opacity:1,y:0,clipPath:"inset(0 0 0% 0)",duration:.32,ease:"power2.out"},at(enter))
        .to(chapter,{opacity:0,y:-18,duration:.23},at(exit));
    });
    sequence.fromTo(".closing span",{opacity:.12},{opacity:1,duration:.26,stagger:.122},at(7.65))
      .fromTo(".daylight",{autoAlpha:0},{autoAlpha:1,duration:.36},at(11.72))
      .fromTo(".daylight > h2",{y:32,clipPath:"inset(0 0 100% 0)"},{y:0,clipPath:"inset(0 0 0% 0)",duration:.61},at(12))
      .to(".daylight > h2",{opacity:0,duration:.38},at(14.48));

    root.querySelectorAll(".poster").forEach((poster,i)=>{
      const start=at(12.55+i*.39);
      sequence.fromTo(poster,{xPercent:-150,y:"15vh",rotationY:89,rotationZ:-6,scale:.62,autoAlpha:0},
        {xPercent:-120,y:"10vh",rotationY:72,scale:.76,autoAlpha:1,duration:.18},start)
        .to(poster,{xPercent:0,y:0,rotationY:0,scale:1,duration:.55},start+.18)
        .to(poster,{xPercent:125,y:"-11vh",rotationY:-60,scale:.85,duration:.48},start+.73)
        .to(poster,{xPercent:182,rotationY:-89,scale:.62,autoAlpha:0,duration:.22},start+1.21);
    });
    sequence.fromTo(".destination",{autoAlpha:0,rotationY:24,scale:.64,x:"-23vw",y:"10vh"},
      {autoAlpha:1,rotationY:0,x:0,y:0,scale:1,duration:.74,ease:"power2.out"},at(14.95));
    ScrollTrigger.refresh();
  },root);
  document.fonts.ready.then(()=>{if(!listeners.signal.aborted) ScrollTrigger.refresh();});
  return ()=>{
    listeners.abort();
    ctx.revert();
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

export default function Motion(){
  useLayoutEffect(()=>{
    const root=document.querySelector<HTMLElement>(".ts-home")!;
    const button=root.querySelector<HTMLButtonElement>("[data-motion-toggle]")!;
    const light=root.querySelector<HTMLCanvasElement>(".hero-art canvas")!.getContext("2d");
    const path=root.querySelector<HTMLCanvasElement>(".pathway")!.getContext("2d");
    if(!light || !path) return;
    gsap.registerPlugin(ScrollTrigger);
    light.canvas.width=800;
    light.canvas.height=630;
    drawLight(light,.44);
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    let dispose:(()=>void)|undefined;
    const setPlaying=(enabled:boolean)=>{
      dispose?.();
      root.toggleAttribute("data-playing",enabled);
      dispose=enabled?animate(root,light,path):undefined;
      button.title=enabled?"Pause motion":"Resume motion";
      button.setAttribute("aria-label",button.title);
    };
    const toggle=()=>setPlaying(!dispose);
    const preference=()=>setPlaying(!reduce.matches);
    root.dataset.ready="";
    preference();
    reduce.addEventListener("change",preference);
    button.addEventListener("click",toggle);
    return ()=>{
      reduce.removeEventListener("change",preference);
      button.removeEventListener("click",toggle);
      dispose?.();
      root.removeAttribute("data-playing");
      root.removeAttribute("data-ready");
    };
  },[]);
  return null;
}
