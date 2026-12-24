// Opens album files by what is inside them, not by their ending. Studios and labs often use endings
// such as .pad, .leather or .mat on what is really a JPEG, TIFF or Photoshop file.
// Everything runs on this device.
const Photo=(()=>{
  const MAX_PIXELS=150e6;
  const fail=m=>{const e=new Error(m);e.photo=true;return e};
  const read=async(f,from,len)=>new Uint8Array(await f.slice(from,from+len).arrayBuffer());

  async function sniff(f){
    const h=await read(f,0,32),s=String.fromCharCode(...h);
    if(h[0]===0xFF&&h[1]===0xD8&&h[2]===0xFF)return 'jpeg';
    if(s.startsWith('\x89PNG'))return 'png';
    if(s.startsWith('RIFF')&&s.slice(8,12)==='WEBP')return 'webp';
    if(s.startsWith('GIF8'))return 'gif';
    if(s.startsWith('BM'))return 'bmp';
    if(s.startsWith('8BPS'))return 'psd';
    if(s.startsWith('II*\0')||s.startsWith('MM\0*'))return 'tiff';
    if(s.slice(4,8)==='ftyp'&&/hei|mif1|msf1/.test(s.slice(8,12)))return 'heic';
    return '';
  }
  const is=async f=>{try{return !!await sniff(f)}catch{return false}};
  const filter=async files=>{const ok=await Promise.all([...files].map(is));return [...files].filter((f,i)=>ok[i])};

  function blank(w,h){
    if(!w||!h)throw fail('the file is damaged');
    if(w*h>MAX_PIXELS)throw fail('the picture is too large; save a smaller copy');
    const img=new ImageData(w,h);img.data.fill(255);return img;
  }
  // PackBits, used by both Photoshop and TIFF
  function unpack(src,out,o,end){
    let i=0;
    while(o<end&&i<src.length){
      const n=src[i++];
      if(n<128){const c=Math.min(n+1,end-o);out.set(src.subarray(i,i+c),o);i+=n+1;o+=c}
      else if(n>128){const c=Math.min(257-n,end-o);out.fill(src[i++],o,o+c);o+=c}
    }
  }

  // ---------- Photoshop (.psd / .psb): reads the flattened picture saved inside the file
  async function psd(f){
    let at=0;
    const take=async n=>{const b=await read(f,at,n);if(b.length<n)throw fail('the file is incomplete');at+=n;return new DataView(b.buffer)};
    const head=await take(26),big=head.getUint16(4)===2,channels=head.getUint16(12),
      H=head.getUint32(14),W=head.getUint32(18),depth=head.getUint16(22),mode=head.getUint16(24);
    if(depth!==8&&depth!==16)throw fail('only 8 or 16 bit Photoshop files are supported');
    const colours={1:1,3:3,4:4}[mode];
    if(!colours||channels<colours)throw fail('save the Photoshop file in RGB, CMYK or Grayscale mode');
    let n=(await take(4)).getUint32(0);at+=n; // colour table
    n=(await take(4)).getUint32(0);
    const resEnd=at+n;
    while(at+12<=resEnd){ // look for the note that says whether a flattened picture was saved
      const r=await take(7),id=r.getUint16(4),nameLen=r.getUint8(6);
      at+=nameLen+((nameLen+1)&1);
      const size=(await take(4)).getUint32(0);
      if(id===1057&&size>=5){const v=await take(5);at-=5;if(v.getUint8(4)===0)throw fail('it has no flattened picture; in Photoshop save it again with "Maximize Compatibility" on')}
      at+=size+(size&1);
    }
    at=resEnd;
    if(big){const v=await take(8);at+=v.getUint32(0)*2**32+v.getUint32(4)}else{n=(await take(4)).getUint32(0);at+=n} // layers
    const comp=(await take(2)).getUint16(0);
    if(comp>1)throw fail('this Photoshop compression is not supported; save as JPEG');
    const img=blank(W,H),px=img.data,bps=depth/8,rowLen=W*bps,plane=[];
    if(comp===0){
      for(let c=0;c<colours;c++){const b=await read(f,at+c*rowLen*H,rowLen*H);if(b.length<rowLen*H)throw fail('the file is incomplete');plane.push(b)}
    }else{
      const cs=big?4:2,counts=await take(channels*H*cs),len=i=>big?counts.getUint32(i*4):counts.getUint16(i*2);
      for(let c=0;c<colours;c++){
        let size=0;for(let y=0;y<H;y++)size+=len(c*H+y);
        const src=await read(f,at,size),out=new Uint8Array(rowLen*H);at+=size;
        for(let y=0,p=0;y<H;y++){const l=len(c*H+y);unpack(src.subarray(p,p+l),out,y*rowLen,(y+1)*rowLen);p+=l}
        plane.push(out);
      }
    }
    for(let i=0,j=0,k=0;i<W*H;i++,j+=4,k+=bps){ // for 16 bit the first byte is the one that matters
      if(colours===1){px[j]=px[j+1]=px[j+2]=plane[0][k]}
      else if(colours===3){px[j]=plane[0][k];px[j+1]=plane[1][k];px[j+2]=plane[2][k]}
      else{const black=plane[3][k]/255;px[j]=plane[0][k]*black;px[j+1]=plane[1][k]*black;px[j+2]=plane[2][k]*black} // CMYK is stored inverted
    }
    return createImageBitmap(img);
  }

  // ---------- TIFF
  function lzw(src,out,o,end){
    const prefix=new Int32Array(4096),suffix=new Uint8Array(4096),first=new Uint8Array(4096),length=new Int32Array(4096);
    for(let i=0;i<256;i++){suffix[i]=first[i]=i;length[i]=1;prefix[i]=-1}
    let bits=9,next=258,old=-1,buf=0,have=0,i=0;
    while(o<end){
      while(have<bits){if(i>=src.length)return;buf=((buf<<8)|src[i++])&0xFFFFFF;have+=8}
      const code=(buf>>>(have-bits))&((1<<bits)-1);have-=bits;
      if(code===257)return;
      if(code===256){bits=9;next=258;old=-1;continue}
      if(code>next||(old<0&&code>255))return;
      if(old>=0&&next<4096){prefix[next]=old;first[next]=first[old];suffix[next]=code===next?first[old]:first[code];length[next]=length[old]+1;next++}
      const l=length[code];
      for(let c=code,p=o+l-1;c>=0;c=prefix[c],p--)if(p<end)out[p]=suffix[c];
      o+=l;old=code;
      if(next+1>=(1<<bits)&&bits<12)bits++;
    }
  }
  const inflate=async src=>new Uint8Array(await new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

  async function tiff(f){
    const le=(await read(f,0,1))[0]===0x49;
    const view=async(from,len)=>{const b=await read(f,from,len);if(b.length<len)throw fail('the file is incomplete');return new DataView(b.buffer)};
    const ifd=(await view(4,4)).getUint32(0,le),count=(await view(ifd,2)).getUint16(0,le),dir=await view(ifd+2,count*12),tags={};
    const SIZE={1:1,3:2,4:4,7:1};
    for(let i=0;i<count;i++){
      const e=i*12,tag=dir.getUint16(e,le),type=dir.getUint16(e+2,le),n=dir.getUint32(e+4,le),s=SIZE[type];
      if(!s||tag===700||tag===34377||tag===34675)continue;
      const v=s*n<=4?new DataView(dir.buffer,e+8,4):await view(dir.getUint32(e+8,le),s*n);
      tags[tag]=type===7?new Uint8Array(v.buffer,v.byteOffset,n):Array.from({length:n},(_,k)=>s===1?v.getUint8(k):s===2?v.getUint16(k*2,le):v.getUint32(k*4,le));
    }
    const one=(t,d)=>tags[t]?tags[t][0]:d;
    const W=one(256),H=one(257),bits=one(258,1),comp=one(259,1),photo=one(262,2),orient=one(274,1),
      spp=one(277,1),planar=one(284,1),predictor=one(317,1),tiled=!!tags[322];
    const colours={0:1,1:1,2:3,5:4,6:3}[photo];
    if(!colours||(bits!==8&&bits!==16)||(photo===6&&comp!==7))throw fail('this kind of TIFF is not supported; save as RGB or CMYK, 8 bit');
    if(![1,5,7,8,32946,32773].includes(comp))throw fail('this TIFF compression is not supported; save with LZW or no compression');
    const tw=tiled?one(322):W,th=tiled?one(323):Math.min(one(278,H),H),offs=tags[tiled?324:273],lens=tags[tiled?325:279];
    if(!offs||!lens||!tw||!th)throw fail('the file is damaged');
    const img=blank(W,H),px=img.data,across=Math.ceil(W/tw),down=Math.ceil(H/th),
      planes=planar===2?colours:1,step=planar===2?1:spp,bps=bits/8,rowLen=tw*step*bps;
    let canvas=null;
    for(let p=0;p<planes;p++)for(let ty=0;ty<down;ty++)for(let tx=0;tx<across;tx++){
      const k=p*across*down+ty*across+tx,src=await read(f,offs[k],lens[k]),rows=tiled?th:Math.min(th,H-ty*th);
      if(comp===7){ // JPEG pieces inside the TIFF, sharing one set of tables
        if(colours===4||planar===2)throw fail('CMYK TIFF with JPEG compression is not supported; save with LZW');
        const t=tags[347],parts=t?[t.subarray(0,t.length-2),src.subarray(2)]:[src];
        if(!canvas){canvas=document.createElement('canvas');canvas.width=W;canvas.height=H}
        const bmp=await createImageBitmap(new Blob(parts,{type:'image/jpeg'}));
        canvas.getContext('2d').drawImage(bmp,tx*tw,ty*th);bmp.close();continue;
      }
      let out;
      if(comp===8||comp===32946)out=await inflate(src);
      else if(comp===1)out=src;
      else{out=new Uint8Array(rowLen*rows);(comp===5?lzw:unpack)(src,out,0,out.length)}
      if(predictor===2)for(let y=0;y<rows;y++){
        const row=y*rowLen;
        if(bits===8)for(let i=row+step;i<row+rowLen;i++)out[i]+=out[i-step];
        else{const d=new DataView(out.buffer,out.byteOffset+row,rowLen);for(let i=step*2;i<rowLen;i+=2)d.setUint16(i,d.getUint16(i,le)+d.getUint16(i-step*2,le),le)}
      }
      const hi=bits===16&&le?1:0;
      for(let y=0;y<rows&&ty*th+y<H;y++)for(let x=0;x<tw&&tx*tw+x<W;x++){
        const j=((ty*th+y)*W+tx*tw+x)*4,s=y*rowLen+x*step*bps+hi;
        if(planar===2){
          if(colours===4){if(p<3)px[j+p]=255-out[s];else for(let c=0;c<3;c++)px[j+c]*=(255-out[s])/255}
          else if(colours===3)px[j+p]=out[s];
          else px[j]=px[j+1]=px[j+2]=photo===0?255-out[s]:out[s];
        }else if(colours===3){px[j]=out[s];px[j+1]=out[s+bps];px[j+2]=out[s+2*bps]}
        else if(colours===4){const black=(255-out[s+3*bps])/255;px[j]=(255-out[s])*black;px[j+1]=(255-out[s+bps])*black;px[j+2]=(255-out[s+2*bps])*black}
        else px[j]=px[j+1]=px[j+2]=photo===0?255-out[s]:out[s];
      }
    }
    if(!canvas&&orient===1)return createImageBitmap(img);
    if(!canvas){canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;canvas.getContext('2d').putImageData(img,0,0)}
    if(orient===1||![3,6,8].includes(orient))return createImageBitmap(canvas);
    const o=document.createElement('canvas'),turned=orient!==3;o.width=turned?H:W;o.height=turned?W:H;
    const g=o.getContext('2d');g.translate(o.width/2,o.height/2);g.rotate({3:Math.PI,6:Math.PI/2,8:-Math.PI/2}[orient]);g.drawImage(canvas,-W/2,-H/2);
    return createImageBitmap(o);
  }

  // the one function the tools use: any supported file in, ImageBitmap out
  async function bitmap(f){
    const kind=await sniff(f);
    if(kind==='psd')return psd(f);
    if(kind==='tiff')return tiff(f);
    if(kind==='heic')throw fail('iPhone HEIC photos are not supported; export them as JPEG');
    if(!kind)throw fail('this is not a picture file the app understands');
    try{return await createImageBitmap(f.slice(0,f.size,'image/'+kind))}
    catch{throw fail('the file is damaged or too large')}
  }
  const why=(f,e)=>f.name+(e&&e.photo?' ('+e.message+')':'');
  return {sniff,is,filter,bitmap,why};
})();
