// Sample the moving reflections on a tilted, rippled oval at the screen's dot pitch.
export function drawLight(ctx:CanvasRenderingContext2D, seconds:number) {
  const {width:w,height:h}=ctx.canvas;
  const angle=.56+.07*Math.sin(seconds*.52);
  const cs=Math.cos(angle), sn=Math.sin(angle);
  const phase=seconds*2.4;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle="#fff";
  ctx.beginPath();
  for(let y=3;y<h;y+=6){
    for(let x=3;x<w;x+=6){
      const dx=x-w*.51, dy=y-h*.48;
      const u=(dx*cs+dy*sn)/(w*.463);
      const v=(dy*cs-dx*sn)/(h*.29);
      const r2=u*u+v*v;
      if(r2>1) continue;
      const z=Math.sqrt(1-r2);
      const t=Math.atan2(v,z)+.26*Math.sin(u*4+phase)+.17*Math.sin(phase*.51+v*5);
      const band=(at:number,spread:number)=>Math.exp(-(((t-at)/spread)**2));
      const highlight=band(-.88+.18*Math.cos(phase),.13)*(1+u*.8)
        +band(-.43+.35*Math.sin(phase+u*2),.18)*(.55+.45*Math.sin(phase+u*5))
        +band(.53+.3*Math.sin(phase+u*3),.074)*.36
        +band(-1.24,.09)*.38;
      const light=(highlight+Math.pow(r2,11)*Math.max(0,-v)*.32)*Math.min(1,(1+u)*2);
      const size=Math.min(4.4,Math.sqrt(light)*4.65)*Math.min(1,z*8);
      if(size<.42) continue;
      ctx.moveTo(x+size,y);
      ctx.arc(x,y,size,0,Math.PI*2);
    }
  }
  ctx.fill();
}

function range(t:number,start:number,end:number){
  return Math.max(0,Math.min(1,(t-start)/(end-start)));
}

export function pathRenderer(ctx:CanvasRenderingContext2D) {
  const tile=document.createElement("canvas");
  tile.width=tile.height=6;
  const dot=tile.getContext("2d")!;
  dot.fillStyle="white";
  dot.beginPath();
  dot.arc(3,3,2.35,0,2*Math.PI);
  dot.fill();
  const screen=ctx.createPattern(tile,"repeat")!;
  return (t:number)=>{
    const {width:w,height:h}=ctx.canvas;
    ctx.clearRect(0,0,w,h);
    if(t>12.1) return;
    const mobile=w<=h;
    const tilt=range(t,7.85,9.45);
    const push=range(t,9.4,11.6);
    const zoom=range(t,10.95,11.7)**4;
    const center=w*(mobile ? .5 : .5-.205*range(t,3.25,5.05)*(1-push**2));
    const middle=h*(mobile ? .31+.19*tilt : .5);
    const spacing=h*(mobile ? .026 : .035);
    const drift=range(t,4.8,7.9)*23+5*range(t,8,11.25);
    const thickness=range(t,4.65,5.6);
    const pitch=w*(mobile ? .119 : .051);
    const focus=.42+.58*range(t,3.3,4.9);
    ctx.fillStyle=screen;
    for(let i=-15;i<=46;i++){
      const n=i-drift;
      const d=1/(1-Math.min(.94,n*.056));
      const size=1+(d-1)*tilt;
      const depth=1+zoom*65;
      const y=middle+spacing*n*size*depth;
      const height=(2+spacing*(.53*thickness+.21*tilt)*size*size)*depth;
      const half=pitch*.5*size*(1+push**3*12+zoom*11);
      if(y-height>h || y+height<0) continue;
      const major=i%8===2 && i>=2 && i<=18;
      const proximity=Math.max(0,1-Math.abs(n)/10);
      ctx.globalAlpha=focus*(.24+.76*proximity)*(1-.64*tilt+.64*zoom);
      if(major && tilt<.8) {
        ctx.fillStyle="white";
        ctx.fillRect(center-half,y,half*(6-4*tilt),2.5);
        if(!mobile) {
          ctx.font="500 "+Math.max(11,w*.008)+"px sans-serif";
          ctx.textAlign="right";
          ctx.fillText(["COMMUNITY","INVITATION","VOUCHER"][(i-2)/8],center-half-w*.04,y+4);
        }
        ctx.fillStyle=screen;
      } else {
        const thick=height*(.2+.8*Math.max(tilt,proximity));
        ctx.beginPath();
        const top=half*(1-.045*tilt), base=half*(1+.045*tilt);
        ctx.moveTo(center-top,y-thick/2);
        ctx.lineTo(center+top,y-thick/2);
        ctx.lineTo(center+base,y+thick/2);
        ctx.lineTo(center-base,y+thick/2);
        ctx.closePath();
        ctx.fill();
      }
    }
    // The approaching slab softens into gray before the white scene.
    if(zoom>0){
      ctx.fillStyle="#bcbcbc";
      ctx.globalAlpha=.87*zoom;
      ctx.fillRect(0,0,w,h);
    }
    ctx.globalAlpha=1;
  };
}
