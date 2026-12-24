// QR code maker that runs on this device (byte mode, versions 1 to 20). Used for UPI payment
// codes on invoices and map codes on e-invites. Based on the public QR Code specification.
const QR=(()=>{
  const ECC=[ // codewords per block, [L,M,Q,H] by version 0..20
    [-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28],
    [-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26],
    [-1,13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30],
    [-1,17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28]];
  const BLOCKS=[ // number of error correction blocks
    [-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8],
    [-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16],
    [-1,1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20],
    [-1,1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25]];
  const LEVEL={L:[0,1],M:[1,0],Q:[2,3],H:[3,2]}; // [row in tables, format bits]

  const rawModules=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  const dataWords=(v,l)=>Math.floor(rawModules(v)/8)-ECC[l][v]*BLOCKS[l][v];
  const bit=(x,i)=>((x>>>i)&1)!==0;

  function mul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z}
  function divisor(deg){const r=new Array(deg).fill(0);r[deg-1]=1;let root=1;
    for(let i=0;i<deg;i++){for(let j=0;j<r.length;j++){r[j]=mul(r[j],root);if(j+1<r.length)r[j]^=r[j+1]}root=mul(root,2)}return r}
  function remainder(data,div){const r=new Array(div.length).fill(0);
    for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r}

  function utf8(s){return Array.from(new TextEncoder().encode(s))}

  function encode(text,level){
    const bytes=utf8(text),[l]=LEVEL[level];let v=1;
    for(;;v++){
      if(v>20)throw new Error('That text is too long for a QR code.');
      const cap=dataWords(v,l)*8,used=4+(v<10?8:16)+bytes.length*8;
      if(used<=cap)break;
    }
    const bits=[],put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};
    put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(b=>put(b,8));
    const cap=dataWords(v,l)*8;
    put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);
    for(let pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);
    const data=[];for(let i=0;i<bits.length;i+=8){let x=0;for(let j=0;j<8;j++)x=(x<<1)|bits[i+j];data.push(x)}
    return {v,l,words:interleave(data,v,l)};
  }
  function interleave(data,v,l){
    const nb=BLOCKS[l][v],eccLen=ECC[l][v],raw=Math.floor(rawModules(v)/8),nShort=nb-raw%nb,shortLen=Math.floor(raw/nb),div=divisor(eccLen),blocks=[];
    for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+shortLen-eccLen+(i<nShort?0:1));k+=d.length;const e=remainder(d,div);if(i<nShort)d.push(0);blocks.push(d.concat(e))}
    const out=[];
    for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==shortLen-eccLen||j>=nShort)out.push(b[i])});
    return out;
  }

  function make(text,level='M'){
    const {v,l,words}=encode(String(text),level),size=v*4+17;
    const mod=Array.from({length:size},()=>new Array(size).fill(false)),fn=Array.from({length:size},()=>new Array(size).fill(false));
    const set=(x,y,d)=>{mod[y][x]=d;fn[y][x]=true};
    for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
    for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])
      for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy;if(x>=0&&x<size&&y>=0&&y<size){const d=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,d!==2&&d!==4)}}
    if(v>1){const n=Math.floor(v/7)+2,step=v===32?26:Math.ceil((v*4+4)/(n*2-2))*2,pos=[6];
      for(let p=size-7;pos.length<n;p-=step)pos.splice(1,0,p);
      for(let i=0;i<n;i++)for(let j=0;j<n;j++){if((i===0&&j===0)||(i===0&&j===n-1)||(i===n-1&&j===0))continue;
        for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(pos[i]+dx,pos[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}}
    const format=mask=>{
      const d=(LEVEL[level][1]<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);
      const bits=((d<<10)|r)^0x5412;
      for(let i=0;i<=5;i++)set(8,i,bit(bits,i));set(8,7,bit(bits,6));set(8,8,bit(bits,7));set(7,8,bit(bits,8));
      for(let i=9;i<15;i++)set(14-i,8,bit(bits,i));
      for(let i=0;i<8;i++)set(size-1-i,8,bit(bits,i));
      for(let i=8;i<15;i++)set(8,size-15+i,bit(bits,i));
      set(8,size-8,true);
    };
    format(0);
    if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const bits=(v<<12)|r;
      for(let i=0;i<18;i++){const c=bit(bits,i),a=size-11+i%3,b=Math.floor(i/3);set(a,b,c);set(b,a,c)}}
    // data bits, zig-zag from the bottom right
    let k=0;
    for(let right=size-1;right>=1;right-=2){if(right===6)right=5;
      for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){
        const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;
        if(!fn[y][x]&&k<words.length*8){mod[y][x]=bit(words[k>>>3],7-(k&7));k++}}}
    const flip=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const inv=[(x+y)%2===0,y%2===0,x%3===0,(x+y)%3===0,(Math.floor(x/3)+Math.floor(y/2))%2===0,x*y%2+x*y%3===0,(x*y%2+x*y%3)%2===0,((x+y)%2+x*y%3)%2===0][m];
      if(!fn[y][x]&&inv)mod[y][x]=!mod[y][x]}};
    const penalty=()=>{let p=0;
      for(let pass=0;pass<2;pass++)for(let a=0;a<size;a++){let run=1;
        for(let b=1;b<size;b++){const cur=pass?mod[b][a]:mod[a][b],prev=pass?mod[b-1][a]:mod[a][b-1];
          if(cur===prev){run++;if(run===5)p+=3;else if(run>5)p++}else run=1}}
      for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=mod[y][x];if(c===mod[y][x+1]&&c===mod[y+1][x]&&c===mod[y+1][x+1])p+=3}
      let dark=0;for(const row of mod)for(const c of row)if(c)dark++;
      p+=Math.floor(Math.abs(dark*20-size*size*10)/(size*size))*10;return p};
    let best=0,bp=1e9;
    for(let m=0;m<8;m++){flip(m);format(m);const p=penalty();if(p<bp){bp=p;best=m}flip(m)}
    flip(best);format(best);
    return {size,modules:mod,version:v};
  }

  function svg(text,px=200,level='M',margin=4){
    const q=make(text,level),n=q.size+margin*2;let d='';
    for(let y=0;y<q.size;y++)for(let x=0;x<q.size;x++)if(q.modules[y][x])d+=`M${x+margin} ${y+margin}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  // draws onto a canvas, with a white margin (a QR code needs one to be read)
  function draw(c,text,x,y,size,level='M',margin=4,fg='#000',bg='#fff'){
    const q=make(text,level),n=q.size+margin*2,u=size/n;
    c.save();c.fillStyle=bg;c.fillRect(x,y,size,size);c.fillStyle=fg;
    for(let j=0;j<q.size;j++)for(let i=0;i<q.size;i++)if(q.modules[j][i])c.fillRect(x+(i+margin)*u,y+(j+margin)*u,Math.ceil(u),Math.ceil(u));
    c.restore();
  }
  return {make,svg,draw};
})();
if(typeof module==='object')module.exports=QR;
