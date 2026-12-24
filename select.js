// Photo selection: make one small web page for the client to choose photos on, then bring the choices back
// and copy the matching original photos into a new folder. All of it happens on this computer.
(()=>{
  const $=id=>document.getElementById(id);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const clean=s=>String(s||'').replace(/[\\/:*?"<>|#&']/g,'').replace(/\s+/g,' ').trim();
  const keys={studio:'sname',phone:'wa-phone'};
  for(const [id,k] of Object.entries(keys)){try{$(id).value=localStorage.getItem(k)||''}catch{}$(id).addEventListener('change',()=>{try{localStorage.setItem(k,$(id).value)}catch{}})}

  // tabs
  for(const b of document.querySelectorAll('#tabs button'))b.onclick=()=>{
    for(const x of document.querySelectorAll('#tabs button'))x.classList.toggle('on',x===b);
    $('make').hidden=b.dataset.t!=='make';$('back').hidden=b.dataset.t!=='back'};

  // opened from Studio Manager
  try{const h=JSON.parse(localStorage.getItem('handoff-v1')||'null');
    if(h&&h.tool==='select'&&Date.now()-h.ts<216e5){localStorage.removeItem('handoff-v1');$('title').value=[h.client.name,h.client.event].filter(Boolean).join(' ');}}catch{}

  // ================= 1. make the page
  let files=[],stop=false,outUrl=null,outFile=null;
  const sizeOf=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':Math.max(1,Math.round(n/1e6))+' MB';
  async function take(list){
    const arr=await Photo.filter(list);
    const rel=f=>f.webkitRelativePath?f.webkitRelativePath.split('/').slice(1).join('/'):f.name;
    arr.sort((a,b)=>rel(a).localeCompare(rel(b),undefined,{numeric:true}));
    const seen=new Map();for(const f of arr)seen.set(f.name,(seen.get(f.name)||0)+1);
    // two photos with the same file name in different folders keep their folder in the name
    files=arr.map(f=>({file:f,name:seen.get(f.name)>1?rel(f):f.name}));
    $('count').textContent=files.length?`${files.length} photo${files.length===1?'':'s'} chosen (${sizeOf(arr.reduce((n,f)=>n+f.size,0))}).`:'No photos found. Choose JPEG, PNG, TIFF, PSD or WebP files.';
    $('make-btn').disabled=!files.length;$('done').hidden=true;
    if(!$('title').value&&arr[0]?.webkitRelativePath)$('title').value=arr[0].webkitRelativePath.split('/')[0];
  }
  $('files').onclick=()=>{$('files').value=''};$('folder').onclick=()=>{$('folder').value=''};
  $('files').onchange=()=>take($('files').files);$('folder').onchange=()=>take($('folder').files);
  for(const t of ['dragover','drop'])addEventListener(t,e=>e.preventDefault());
  addEventListener('drop',e=>{if($('make').hidden)return;const f=[...e.dataTransfer.files];if(f.length)take(f)});

  $('cancel-btn').onclick=()=>{stop=true};
  $('make-btn').onclick=async()=>{
    if(!files.length)return;stop=false;
    const px=+$('size').value,max=Math.max(1,Math.min(files.length,+$('max').value||40));
    const lock=['make-btn','files','folder','size','max'].map($);lock.forEach(e=>e.disabled=true);$('cancel-btn').hidden=false;$('mbar').hidden=false;$('done').hidden=true;
    const items=[],bad=[];let bytes=0;
    try{
      const cv=document.createElement('canvas'),g=cv.getContext('2d');g.imageSmoothingQuality='high';
      for(let i=0;i<files.length&&!stop;i++){
        $('mstatus').textContent=`Making thumbnails: ${i+1} of ${files.length}`;$('mbar').firstElementChild.style.width=(i/files.length*100)+'%';
        try{
          const bmp=await Photo.bitmap(files[i].file),k=Math.min(1,px/Math.max(bmp.width,bmp.height));
          cv.width=Math.max(1,Math.round(bmp.width*k));cv.height=Math.max(1,Math.round(bmp.height*k));g.drawImage(bmp,0,0,cv.width,cv.height);bmp.close();
          const t=cv.toDataURL('image/jpeg',.72);bytes+=t.length;items.push({n:files[i].name,t});
        }catch{bad.push(files[i].name)}
        if(i%4===0)await wait(0);
      }
      if(stop){$('mstatus').textContent='Cancelled.'}
      else if(!items.length){$('mstatus').textContent='None of those photos could be opened.'}
      else{
        const pack={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:$('title').value.trim(),studio:$('studio').value.trim(),phone:$('phone').value.replace(/\D/g,'').replace(/^0+/,'').replace(/^(\d{10})$/,'91$1'),max,items};
        const json=JSON.stringify(pack).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
        const tpl=$('tpl').textContent.replace(/<\\\/script>/g,'</script>');
        const html=tpl.replace('/*PACK*/null',()=>json).replace('<title>Choose your photos</title>',()=>'<title>'+(pack.title||'Choose your photos').replace(/[<>&]/g,'')+'</title>');
        outFile=new File([html],(clean(pack.title)||'Photo selection')+' - choose photos.html',{type:'text/html'});
        if(outUrl)URL.revokeObjectURL(outUrl);outUrl=URL.createObjectURL(outFile);
        $('dl').href=outUrl;$('dl').download=outFile.name;$('done').hidden=false;$('shr').hidden=!navigator.canShare?.({files:[outFile]});
        $('dsize').textContent=`File size ${sizeOf(outFile.size)}.`+(outFile.size>40e6?' This is large for WhatsApp. Choose a smaller thumbnail size, or send fewer photos.':'');
        $('mstatus').textContent=`Done: ${items.length} photos.`+(bad.length?` Could not open: ${bad.slice(0,5).join(', ')}${bad.length>5?'…':''}.`:'');
      }
    }catch(e){$('mstatus').textContent='Something went wrong: '+e.message}
    lock.forEach(e=>e.disabled=false);$('cancel-btn').hidden=true;$('mbar').hidden=true;
  };
  $('shr').onclick=()=>navigator.share({files:[outFile]}).catch(()=>{});

  // ================= 2. bring the choices back
  let got=null,src=null; // got: {title, items:[{name,note}]}, src: Map of lower-case path -> file handle
  const FS=!!window.showDirectoryPicker;$('nofs').hidden=FS;
  function show(title,items){
    got={title,items};src=null;$('found').hidden=false;$('ftitle').textContent=`${items.length} photo${items.length===1?'':'s'} chosen${title?' for '+title:''}`;
    $('copy').disabled=true;$('srcdir').hidden=!FS;$('cstatus').textContent='';paintList();
  }
  function paintList(){
    $('flist').replaceChildren(...got.items.map((it,i)=>{const d=document.createElement('div');const l=document.createElement('span');l.textContent=`${i+1}. ${it.name}`+(it.note?`  (${it.note})`:'');
      const r=document.createElement('span');if(src){const f=find(it.name);r.textContent=f?'Found':'Not found';r.className=f?'ok':'miss'}d.append(l,r);return d}));
  }
  function parseText(t){
    const lines=String(t).split(/\r?\n/),items=[];let title='';
    for(const ln of lines){const m=ln.match(/^\s*\d+[.)]\s+(.+?)(?:\s+\|\s*(.*))?\s*$/);if(m)items.push({name:m[1].trim(),note:(m[2]||'').trim()});
      const h=ln.match(/^Photo selection:\s*(.*)$/i);if(h)title=h[1].trim()}
    return {title,items};
  }
  function read(text,fromFile){
    try{if(fromFile||/^\s*[{]/.test(text)){const j=JSON.parse(text);if(!j||!Array.isArray(j.items))throw 0;
        show(String(j.title||''),j.items.map(x=>({name:String(x.name||x.n||'').slice(0,300),note:String(x.note||'').slice(0,200)})).filter(x=>x.name));$('bstatus').textContent='';return}}catch{}
    const r=parseText(text);if(!r.items.length){$('bstatus').textContent='No photo names found. Open the selection.json file, or paste the whole message.';return}
    show(r.title,r.items);$('bstatus').textContent='';
  }
  $('selfile').onclick=()=>{$('selfile').value=''};
  $('selfile').onchange=async()=>{const f=$('selfile').files[0];if(f)read(await f.text(),/\.json$/i.test(f.name))};
  $('parse').onclick=()=>read($('paste').value,false);

  const norm=s=>String(s).toLowerCase().replace(/\\/g,'/');
  const base=s=>norm(s).split('/').pop();
  function find(name){if(!src)return null;const n=norm(name);if(src.has(n))return src.get(n);
    if(!n.includes('/'))return src.byBase.get(n)||null;
    for(const [path,h] of src)if(path.endsWith('/'+n))return h; // the chosen folder is one level higher
    return null}
  async function scan(dir,prefix,map,byBase){
    for await(const [name,h] of dir.entries()){
      if(h.kind==='directory')await scan(h,prefix+name+'/',map,byBase);
      else{map.set(norm(prefix+name),h);if(!byBase.has(norm(name)))byBase.set(norm(name),h)}}
  }
  $('srcdir').onclick=async()=>{
    try{const dir=await showDirectoryPicker({mode:'read'});$('cstatus').textContent='Looking through the folder…';
      const map=new Map(),byBase=new Map();await scan(dir,'',map,byBase);map.byBase=byBase;src=map;paintList();
      const n=got.items.filter(i=>find(i.name)).length;$('copy').disabled=!n;
      $('cstatus').textContent=`${n} of ${got.items.length} photos found in "${dir.name}".`+(n<got.items.length?' The ones marked Not found are in a different folder, or were renamed.':'')}
    catch(e){if(e.name!=='AbortError')$('cstatus').textContent='Could not open that folder: '+e.message}
  };
  $('copy').onclick=async()=>{
    try{const dest=await showDirectoryPicker({mode:'readwrite'});
      const folder=await dest.getDirectoryHandle(clean('Album_Selected '+(got.title||'')).replace(/ /g,'_').replace(/_$/,'')||'Album_Selected',{create:true});
      $('copy').disabled=true;$('cbar').hidden=false;let done=0,missing=[];const pad=String(got.items.length).length,used=new Set();
      for(const [i,it] of got.items.entries()){
        const h=find(it.name);if(!h){missing.push(it.name);continue}
        const f=await h.getFile(),wanted=($('number').checked?String(i+1).padStart(Math.max(3,pad),'0')+'_':'')+f.name;
        let out=wanted;for(let n=2;used.has(out.toLowerCase());n++)out=wanted.replace(/(\.[^.]*)?$/,` (${n})$1`);
        used.add(out.toLowerCase());
        const w=await (await folder.getFileHandle(out,{create:true})).createWritable();await w.write(f);await w.close();done++;
        $('cstatus').textContent=`Copying ${done} of ${got.items.length}…`;$('cbar').firstElementChild.style.width=((i+1)/got.items.length*100)+'%';
      }
      const note=await (await folder.getFileHandle('Notes.txt',{create:true})).createWritable();await note.write(listText(missing));await note.close();
      $('cstatus').textContent=`Done. ${done} photos copied into "${folder.name}" inside "${dest.name}".`+(missing.length?` ${missing.length} were not found (listed in Notes.txt).`:'');
    }catch(e){$('cstatus').textContent=e.name==='AbortError'?'Cancelled.':'Could not copy: '+e.message}
    $('cbar').hidden=true;$('copy').disabled=false;
  };
  function listText(missing=[]){return (got.title?got.title+'\n':'')+got.items.map((it,i)=>`${i+1}. ${it.name}${it.note?' | '+it.note:''}`).join('\n')+(missing.length?'\n\nNot found:\n'+missing.join('\n'):'')+'\n'}
  $('copylist').onclick=()=>navigator.clipboard.writeText(listText()).then(()=>{$('cstatus').textContent='List copied.'},()=>{$('cstatus').textContent='Could not copy. Use Save the list instead.'});
  $('savelist').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([listText()],{type:'text/plain'}));a.download=(clean(got.title)||'selection')+' list.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
})();
