// Original built-in music, composed here, so there is no licence or copyright claim
const MOODS={
  piano:{bpm:72,beats:4,bars:32,chords:'C G Am F F G Em Am C Em F G Dm G C C',arp:[0,1,2,3,2,1,2,1],pad:.05,beat:0},
  lullaby:{bpm:66,beats:3,bars:32,chords:'F C Dm Bb F Bb C F Dm Am Bb F Gm C F F',arp:[0,1,2,3,2,1],pad:.06,beat:0},
  festive:{bpm:104,beats:4,bars:48,chords:'D A Bm G D A G A G A F#m Bm G A D D',arp:[0,2,1,2,3,2,1,2],pad:.035,beat:.12}};
async function compose(m){
  const beat=60/m.bpm,bar=beat*m.beats,len=bar*m.bars,sr=48000,o=new OfflineAudioContext(2,Math.ceil((len+4)*sr),sr);
  const out=o.createGain(),verb=o.createConvolver(),wet=o.createGain(),ir=o.createBuffer(2,sr*2.5,sr);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)}
  verb.buffer=ir;wet.gain.value=.35;out.connect(o.destination);out.connect(verb).connect(wet).connect(o.destination);
  const wave=o.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.32,.14,.05,.02]));
  function note(midi,at,dur,vol,soft){const a=o.createOscillator(),g=o.createGain();
    if(!soft)a.setPeriodicWave(wave);a.frequency.value=440*Math.pow(2,(midi-69)/12);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+(soft?dur*.3:.012));
    g.gain.exponentialRampToValueAtTime(.001,at+dur);a.connect(g).connect(out);a.start(at);a.stop(at+dur)}
  const names={C:0,D:2,E:4,F:5,G:7,A:9,Bb:10,B:11,'F#':6},ch=m.chords.split(' ');
  const tunes=[[[0,2,2],[2,1,2]],[[0,3,1],[1,2,1],[2,1,2]],[[0,1,1.5],[1.5,2,.5],[2,3,2]],[[0,2,3]]];
  for(let b=0;b<m.bars;b++){
    const c=ch[b%ch.length],minor=c.endsWith('m'),root=48+names[minor?c.slice(0,-1):c],tri=[0,minor?3:4,7,12].map(x=>root+x),t0=b*bar;
    note(root-12,t0,bar*1.1,.16);
    for(const n of tri.slice(0,3))note(n+12,t0,bar*1.25,m.pad,true);
    m.arp.forEach((k,i)=>note(tri[k]+12,t0+i*bar/m.arp.length,beat*1.8,.07));
    if(b>=4)for(const [at,k,d] of tunes[(b+Math.floor(b/8))%4])if(at<m.beats)note(tri[k]+24,t0+at*beat,d*beat+.8,.11);
    if(m.beat)for(let i=0;i<m.beats;i++)note(i%2?root+19:root-12,t0+i*beat,.18,m.beat);
  }
  const r=await o.startRendering(),n=Math.floor(len*sr),buf=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr});
  let peak=0;
  for(let c=0;c<2;c++){const src=r.getChannelData(c),d=buf.getChannelData(c);d.set(src.subarray(0,n));
    for(let i=n;i<src.length;i++)d[i-n]+=src[i]; // carry the ring-out to the start: seamless repeat
    for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(d[i]))}
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++)d[i]*=.8/(peak||1)}
  return buf;
}
