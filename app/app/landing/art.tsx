const glyphs = {
  T: [148,"M0 11H148 M74 11V200"],
  W: [224,"M10 1L57 192H61L111 14H113L163 192H167L214 1"],
  O: [181,"M90.5 10C38 10 10 47 10 100S38 190 90.5 190 171 153 171 100 143 10 90.5 10Z"],
  S: [150,"M138 57C135 27 111 10 73 10 36 10 14 27 14 53 14 116 140 75 140 143 140 172 115 190 76 190 36 190 13 170 10 138"],
  E: [132,"M132 11H11V189H132 M11 97H122"],
  A: [174,"M9 198L85 10H89L165 198 M36 133H138"],
} as const;

export function Wordmark() {
  let x=0;
  return <svg className="wordmark" aria-hidden="true" viewBox="0 0 1328 280" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="19" strokeLinejoin="round">
    {(["T","W","O","S","E","A","T","S"] as const).map((letter,i)=>{
      const [width,path]=glyphs[letter];
      const position=x;
      x+=width+[0,1,8,13,4,-12,7,0][i];
      return <g key={i} transform={"translate("+position+" 40)"}>
        <g data-roll=""><path d={path}/><path transform="translate(0 280)" d={path}/></g>
      </g>;
    })}
  </svg>;
}

export function Mark() {
  return <svg width="38" height="36" viewBox="0 0 40 36" fill="none" stroke="currentColor" strokeWidth="4.3" aria-hidden="true">
    <path d="M3 10Q3 5 8 5H24A6 6 0 0 1 24 17H9Q3 17 3 23V25H19"/>
    <path d="M37 26Q37 31 32 31H16A6 6 0 0 1 16 19H31Q37 19 37 13V11H21"/>
  </svg>;
}

export function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.8">
    <path d="M3 12H20M12 4L20 12 12 20"/>
  </svg>;
}

export function Posters() {
  return <div className="posters" aria-hidden="true">
    {["What brought you here?", "Coffee or tea?", "What are you learning?", "What made you smile today?", "What’s next for you?"].map((question,i)=>
      <div className={"poster print"+i} key={question}>
        <small>TwoSeats &nbsp; / &nbsp; Conversation 0{i+1}</small>
        <strong>{question}</strong>
        <svg viewBox="0 0 300 140" fill="none">
          {i===1 ? <g transform="translate(145 74) rotate(-15)">
            <ellipse rx="98" ry="51" fill="#d8b48c"/><ellipse rx="82" ry="45" fill="white"/>
            <path d="M53 -17Q122 -19 55 9" stroke="white" strokeWidth="13"/>
            <path d="M-60 -18Q-55 36 0 36T60 -18" fill="#f4efe1"/>
            <ellipse rx="58" ry="27" cy="-18" fill="#502017" stroke="white" strokeWidth="6"/>
            <path d="M-5 -10C-68 -29 0 -42 -1 -26 23 -43 56 -19 -5 -10" fill="#ffe6b6"/>
          </g> : Array.from({length:19},(_,j)=>
            <ellipse key={j} cx="150" cy="72" rx={105-j*3} ry={15+i*4} stroke="currentColor" strokeWidth={i===3?6:2} transform={"rotate("+(j*(i+2)+i*21)+" 150 72)"}/>)}
        </svg>
      </div>)}
  </div>;
}
