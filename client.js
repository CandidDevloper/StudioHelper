// Themes and the page the client opens. ClientPage.parts(pack) returns the pieces of one HTML file.
const ClientPage=(()=>{
// id: [group, name, background, panel, text, gold/accent, second colour, falling shapes, joining word, top decoration]
const T={
muhurtham:['Wedding','Muhurtham maroon','#3d0612','#5c0d1c','#fff3d6','#e8b64c','#2f7d32','🌸,🏵️,🌼','weds','thoranam'],
reception:['Wedding','Royal reception','#0a1238','#152052','#f4efff','#d9b56a','#7b5cd6','✨,✦','weds','arch'],
engagement:['Wedding','Emerald nichayathartham','#03291f','#0a4031','#f1ffe9','#e6c36a','#d9577a','🌸,✨','&','thoranam'],
haldi:['Wedding','Haldi and nalangu','#f6b81a','#fff3c4','#4a2500','#a8320a','#2f7d32','🏵️,🌼','&','thoranam'],
temple:['Festival','Temple and housewarming','#4a1a04','#6b2a0a','#fff0d0','#f0a52e','#2f7d32','🌼,🪔','&','thoranam'],
birthday:['Birthday','Balloon party','#2b1166','#43208f','#fff','#ffd23f','#ff5da2','🎈,🎉,⭐','&','bunting'],
milestone:['Birthday','Golden milestone','#111014','#22202a','#fbf3df','#e3bd62','#8a6d2f','✨,⭐','&','arch'],
valaikappu:['Baby','Valaikappu bangles','#173d22','#24572f','#fdf6e3','#f2c14e','#d6336c','🌸,🌼','&','thoranam'],
newborn:['Baby','Naming ceremony','#dcefff','#fff','#203a5c','#c2577a','#5b9bd5','☁️,⭐,🎀','&','bunting'],
corporate:['Official','Corporate function','#08182e','#112a4a','#eef4ff','#4fb6e8','#c9a45c','','and','lines'],
official:['Official','Government and official event','#f4f1e8','#fff','#1c2430','#7a1f2b','#1f5c46','','and','lines']};

// runs on the client's phone
function run(P){
const $=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const KEY='sel-'+P.id;let sel={},only=false,cur=0;
if(!P.preview)try{sel=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const keep=()=>{if(!P.preview)try{localStorage.setItem(KEY,JSON.stringify(sel))}catch{}};
$('#nojs').remove();
if(P.logo){const i=el('img','logo');i.src=P.logo;$('#brand').append(i)}
if(P.studio)$('#brand').append(el('div','studio',P.studio));
const h=$('h1');
if(P.name2){h.append(el('span','',P.name1),el('em','',P.join),el('span','',P.name2))}else h.append(el('span','',P.name1));
$('#event').textContent=P.event;$('#date').textContent=P.date;
if(P.fall.length&&!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let i=0;i<22;i++){const s=el('i','fall',P.fall[i%P.fall.length]);
 s.style.cssText=`left:${Math.random()*100}%;animation-duration:${8+Math.random()*9}s;animation-delay:-${Math.random()*15}s;font-size:${12+Math.random()*16}px`;$('#hero').append(s)}
const has=i=>P.items[i].n in sel;
const cards=P.items.map((it,i)=>{const d=el('figure'),im=el('img'),b=el('button','heart','♥');im.src=it.t;im.loading='lazy';im.alt=it.n;
 b.setAttribute('aria-label','Choose '+it.n);b.onclick=e=>{e.stopPropagation();toggle(i)};d.onclick=()=>open(i);d.append(im,b);$('#grid').append(d);return d});
function paint(){cards.forEach((d,i)=>{d.classList.toggle('on',has(i));d.hidden=only&&!has(i)});
 const n=Object.keys(sel).length;$('#cnt').textContent=n+' of '+P.max+' chosen';$('#prog').style.width=Math.min(100,n/P.max*100)+'%';
 $('#only').textContent=only?'Show all':'Show chosen';$('#pick').textContent=has(cur)?'♥ Chosen':'♡ Choose this';$('#note').disabled=!has(cur);$('#note').value=sel[P.items[cur].n]||''}
function toggle(i){const k=P.items[i].n;if(k in sel)delete sel[k];else if(Object.keys(sel).length>=P.max)return alert('You can choose up to '+P.max+' photos. Remove one first.');else sel[k]='';keep();paint()}
function open(i){cur=(i+P.items.length)%P.items.length;$('#big').src=P.items[cur].f;$('#view').classList.remove('zoom');$('#pos').textContent=(cur+1)+' / '+P.items.length;$('#view').classList.add('show');paint()}
$('#close').onclick=()=>$('#view').classList.remove('show');$('#prev').onclick=()=>open(cur-1);$('#next').onclick=()=>open(cur+1);
$('#pick').onclick=()=>toggle(cur);$('#note').oninput=e=>{sel[P.items[cur].n]=e.target.value.replace(/[|\n]/g,' ');keep()};
$('#big').onclick=()=>$('#view').classList.toggle('zoom');
let x=null;const st=$('#stage');st.ontouchstart=e=>x=e.touches.length===1?e.touches[0].clientX:null;
st.ontouchend=e=>{if(x===null||$('#view').classList.contains('zoom'))return;const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>50)open(cur+(d<0?1:-1))};
onkeydown=e=>{if(!$('#view').classList.contains('show'))return;if(e.key==='ArrowRight')open(cur+1);if(e.key==='ArrowLeft')open(cur-1);if(e.key==='Escape')$('#close').click()};
$('#only').onclick=()=>{only=!only;paint()};$('#go').onclick=()=>$('#bar').scrollIntoView({behavior:'smooth'});
const list=()=>P.items.filter(i=>i.n in sel);
const msg=()=>'Photo selection: '+P.title+'\nChosen '+list().length+' of '+P.max+' allowed\n\n'+list().map((it,i)=>(i+1)+'. '+it.n+(sel[it.n]?' | '+sel[it.n]:'')).join('\n');
const some=()=>list().length||(alert('Tap the heart on some photos first.'),0);
$('#wa').onclick=()=>{if(!some())return;const m=msg(),u='https://wa.me/'+P.phone+'?text='+encodeURIComponent(m);
 if(u.length<7000)location.href=u;else prompt('Your list is long. Copy this, then paste it into WhatsApp.',m)};
$('#save').onclick=()=>{if(!some())return;const f=new File([JSON.stringify({v:1,pack:P.id,title:P.title,items:list().map(i=>({name:i.n,note:sel[i.n]||''}))})],'selection.json',{type:'application/json'});
 if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f]}).catch(()=>{});
 const a=el('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()};
paint();
}

const deco=(kind,g,c)=>{let s='';for(let i=0;i<12;i++){const x=i*50+25;
 if(kind==='thoranam')s+=`<path d="M${x} 12q-16 26 0 52q16-26 0-52" fill="${c}"/><circle cx="${x+25}" cy="16" r="11" fill="#f28c18"/><circle cx="${x+25}" cy="16" r="5" fill="#ffd23f"/>`;
 else if(kind==='bunting')s+=`<path d="M${x-22} 8h44l-22 40z" fill="${i%2?g:c}"/>`;
 else if(kind==='arch')s+=`<path d="M${x-25} 8q25 46 50 0" fill="none" stroke="${g}" stroke-width="3"/><circle cx="${x}" cy="38" r="5" fill="${g}"/>`}
 return `<svg class="deco" viewBox="0 0 600 70" preserveAspectRatio="xMidYMin slice"><path d="M0 8H600" stroke="${g}" stroke-width="5"/>${s}</svg>`};

function css([,,bg,panel,ink,g]){return `*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:${bg};color:${ink};font:15px/1.5 system-ui,sans-serif;text-align:center}
#hero{position:relative;overflow:hidden;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:84px 20px 40px;background:radial-gradient(circle at 50% 40%,${panel},${bg} 75%)}
#hero:after{content:"";position:absolute;inset:12px;border:3px double ${g};border-radius:180px 180px 14px 14px;pointer-events:none}
.deco{position:absolute;top:0;left:0;width:100%;height:70px;z-index:1;transform-origin:top;animation:sway 5s ease-in-out infinite}
.logo{max-width:150px;max-height:110px}.studio{font:20px Georgia,serif;color:${g}}
h1{font:clamp(34px,10vw,76px)/1.15 'Palatino Linotype',Palatino,Georgia,serif;color:${g};margin:8px 0;animation:rise 1.4s both}h1 span,h1 em{display:block;overflow-wrap:anywhere}h1 em{font-size:.5em;color:${ink}}
#event{font:22px Georgia,serif}button{font:600 14px system-ui,sans-serif;min-height:44px;padding:0 18px;border-radius:24px;border:1px solid ${g};background:transparent;color:inherit;cursor:pointer}
button.p{background:${g};color:${bg}}
.fall{position:absolute;top:-8%;font-style:normal;color:${g};animation:fall linear infinite;pointer-events:none}
#bar{position:sticky;top:0;z-index:5;background:${panel};padding:10px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;border-bottom:2px solid ${g}}
#track{width:100%;height:4px;background:#8884}#prog{height:100%;width:0;background:${g};transition:width .3s}
#grid{columns:4 240px;column-gap:10px;padding:10px}figure{margin:0 0 10px;position:relative;break-inside:avoid;border:2px solid transparent;cursor:pointer}figure img{display:block;width:100%}figure.on{border-color:${g}}
.heart{position:absolute;right:8px;top:8px;width:44px;padding:0;background:#0008;color:#fff;font-size:22px}.on .heart{background:${g};color:#b0102c;animation:pop .35s}
footer{padding:24px 12px 40px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
#view{position:fixed;inset:0;z-index:20;background:#000;color:#fff;display:none;flex-direction:column}#view.show{display:flex}
.row{display:flex;gap:8px;padding:8px;align-items:center;justify-content:space-between}#stage{flex:1;min-height:0;overflow:auto}
#big{width:100%;height:100%;object-fit:contain;display:block}.zoom #big{width:250%;height:auto;max-width:none}
#note{flex:1;min-width:0;min-height:44px;font-size:16px;border-radius:8px;border:1px solid #666;background:#222;color:#fff;padding:0 10px}
@keyframes fall{to{transform:translateY(115vh) rotate(360deg)}}@keyframes sway{50%{transform:rotate(.6deg) scaleY(1.08)}}@keyframes rise{from{opacity:0;transform:translateY(30px)}}@keyframes pop{50%{transform:scale(1.35)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}`}

function parts(p){
 const t=T[p.theme],{items,...rest}=p;rest.fall=t[7]?t[7].split(','):[];
 const safe=o=>JSON.stringify(o).replace(/</g,'\\u003c').replace(/[\u2028\u2029]/g,'');
 const head=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${p.title.replace(/[<>&]/g,'')}</title><style>${css(t)}</style></head><body>
<header id="hero">${deco(t[9],t[5],t[6])}<div id="brand"></div><h1></h1><div id="event"></div><div id="date"></div><button id="go" class="p">View your photos</button></header>
<p id="nojs">Photos cannot show in this preview. Save the file and open it in Chrome or Safari.</p>
<div id="bar"><b id="cnt"></b><button id="only"></button><div id="track"><div id="prog"></div></div></div><main id="grid"></main>
<footer><button id="wa" class="p">Send choices on WhatsApp</button><button id="save">Save selection file</button></footer>
<div id="view"><div class="row"><span id="pos"></span><button id="close">Close</button></div><div id="stage"><img id="big" alt=""></div>
<div class="row"><button id="prev" aria-label="Previous">‹</button><button id="pick"></button><button id="next" aria-label="Next">›</button></div><div class="row"><input id="note" placeholder="Note: full page, retouch…" maxlength="80"></div></div>
<script>const P=${safe(rest).slice(0,-1)},"items":[`;
 return [head,...items.map((it,i)=>(i?',':'')+safe(it)),`]};(${run})(P)</script></body></html>`];
}
return {T,parts};
})();
