// Beat finder that runs on this device. No cloud, no AI: it looks at how the loudness of the
// song jumps, finds the tempo that fits those jumps best, then places an even grid of beats.
const Beat=(()=>{
  const cache=new WeakMap();
  const RATE=100; // envelope frames per second

  function onsets(buf,a,b){
    const sr=buf.sampleRate,c0=buf.getChannelData(0),c1=buf.numberOfChannels>1?buf.getChannelData(1):c0;
    const hop=Math.round(sr/RATE),win=hop*2,start=Math.floor(a*sr),end=Math.min(buf.length,Math.floor(b*sr));
    const n=Math.max(0,Math.floor((end-start-win)/hop)),e=new Float32Array(n),on=new Float32Array(n);
    for(let i=0;i<n;i++){let s=0;const o=start+i*hop;for(let j=0;j<win;j+=2){const v=(c0[o+j]+c1[o+j])*.5;s+=v*v}e[i]=Math.log(1e-4+Math.sqrt(s/(win/2)))}
    for(let i=1;i<n;i++)on[i]=Math.max(0,e[i]-e[i-1]);
    return on;
  }
  // score of an even grid: how much onset energy lands on its beats
  function score(on,period,phase){let s=0,k=0;for(let p=phase;p<on.length-1;p+=period,k++){const i=Math.round(p);s+=on[i]+.5*(on[i-1]||0)+.5*(on[i+1]||0)}return k?s/k:0}

  // returns {bpm, period (seconds), phase (seconds from a to the first beat)} or null
  function info(buf,a,b,hint){
    if(!buf)return null;
    let m=cache.get(buf);if(!m)cache.set(buf,m=new Map());
    const key=a.toFixed(2)+'|'+b.toFixed(2)+'|'+(hint||'');if(m.has(key))return m.get(key);
    let r=null;
    try{
      const on=onsets(buf,a,Math.min(b,a+240)); // the first four minutes are plenty
      if(on.length>RATE*4){
        const bpms=[];if(hint)bpms.push(hint);else for(let x=70;x<=170;x+=.5)bpms.push(x);
        let best=-1;
        for(const bpm of bpms){
          const per=RATE*60/bpm,prior=hint?1:Math.exp(-.5*Math.pow(Math.log2(bpm/115)/.55,2));
          for(let ph=0;ph<per;ph+=1){const sc=score(on,per,ph)*prior;if(sc>best){best=sc;r={bpm,period:60/bpm,phase:ph/RATE}}}
        }
      }
    }catch{}
    if(r&&hint){r.phase=(r.period-(a%r.period))%r.period} // built-in songs start exactly on a beat
    m.set(key,r);return r;
  }
  // beat times (seconds from the start of the video) for a song that starts at its cue point
  function times(i,duration){const out=[];if(i)for(let t=0;t<duration;t+=i.period)out.push(t);return out}
  // 0 right on a beat, rising to 1 just before the next one
  function sincePulse(i,t){if(!i)return 1;const x=(t%i.period)/i.period;return x}
  return {info,times,sincePulse};
})();
