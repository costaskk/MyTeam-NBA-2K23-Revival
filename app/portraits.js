'use strict';
// Encode only user-imported images. No remote art, game textures or profile
// attachments are used here. Both portrait families use BC3 with 10 mips.
const Portraits=(()=>{
  function bc3(rgba,size,out,offset){
    const block=new Uint8Array(64),pal=new Uint8Array(8),rgb=new Uint8Array(12);
    const pack=i=>((block[i]&248)<<8)|((block[i+1]&252)<<3)|(block[i+2]>>3);
    const unpack=(v,i)=>{
      rgb[i]=(v>>11)*255/31;rgb[i+1]=((v>>5)&63)*255/63;rgb[i+2]=(v&31)*255/31;
    };
    for(let y=0;y<size;y+=4)for(let x=0;x<size;x+=4){
      let hi=-1,lo=2048,first=0,last=0;
      pal[0]=0;pal[1]=255;
      for(let j=0;j<16;j++){
        const p=4*(Math.min(y+(j>>2),size-1)*size+Math.min(x+(j&3),size-1)),k=j*4;
        for(let t=0;t<4;t++)block[k+t]=rgba[p+t];
        const a=block[k+3],l=block[k]*2+block[k+1]*4+block[k+2];
        if(a>pal[0])pal[0]=a;
        if(a<pal[1])pal[1]=a;
        if(a && l>hi){hi=l;first=k;}
        if(a && l<lo){lo=l;last=k;}
      }
      out[offset]=pal[0];out[offset+1]=pal[1];
      for(let j=1;j<=6;j++)pal[j+1]=((7-j)*pal[0]+j*pal[1])/7;
      const a=pack(first),b=pack(last),v0=Math.max(a,b),v1=Math.min(a,b);
      out[offset+8]=v0;out[offset+9]=v0>>8;out[offset+10]=v1;out[offset+11]=v1>>8;
      unpack(v0,0);unpack(v1,3);
      for(let k=0;k<3;k++){
        rgb[k+6]=(2*rgb[k]+rgb[k+3])/3;
        rgb[k+9]=(rgb[k]+2*rgb[k+3])/3;
      }
      let alpha=0,colors=0;
      for(let j=15;j>=0;j--){
        const p=j*4;
        let best=0,dist=256;
        for(let i=0;i<8;i++){
          const d=Math.abs(block[p+3]-pal[i]);
          if(d<dist){best=i;dist=d;}
        }
        alpha=alpha*8+best;
        dist=Infinity;
        for(let i=0;i<4;i++){
          const d=(block[p]-rgb[i*3])**2+(block[p+1]-rgb[i*3+1])**2+(block[p+2]-rgb[i*3+2])**2;
          if(d<dist){best=i;dist=d;}
        }
        colors=colors*4+best;
      }
      for(let i=0;i<6;i++){out[offset+2+i]=alpha;alpha=Math.floor(alpha/256);}
      for(let i=0;i<4;i++){out[offset+12+i]=colors;colors>>>=8;}
      offset+=16;
    }
    return offset;
  }
  async function encode(file){
    const image=await createImageBitmap(file);
    const canvas=document.createElement('canvas'),out=new Uint8Array(349680);
    const header=new DataView(out.buffer);
    for(const [offset,value] of [[0,0x20534444],[4,124],[8,0xa1007],[12,512],[16,512],[20,262144],[28,10],
      [76,32],[80,4],[84,0x35545844],[108,0x401008]])header.setUint32(offset,value,true);
    let offset=128;
    try{
      for(let size=512;size;size>>=1){
        canvas.width=canvas.height=size;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        const scale=size/Math.max(image.width,image.height),w=image.width*scale,h=image.height*scale;
        ctx.drawImage(image,(size-w)/2,(size-h)/2,w,h);
        offset=bc3(ctx.getImageData(0,0,size,size).data,size,out,offset);
      }
    }finally{image.close();}
    if(offset!==out.length)throw Error('Incorrect portrait mip length');
    return out;
  }
  const enabled=()=>localStorage.getItem('mt.userPortraits')==='1';
  function controls(){
    return '<label><input type="checkbox" id="custom-portraits" '+(enabled()?'checked':'')+'> Use imported player art for in-game portraits (experimental)</label>'+
      '<p>Requires NBA2K Hook. Adds two files per imported lineup card to Mods. Existing files are never replaced. Turn off to restore normal portraits on your next matchup. Some presentations use live 3D models.</p>';
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='custom-portraits')localStorage.setItem('mt.userPortraits',e.target.checked?'1':'0');
  });
  const ids=Object.keys(window.cardThumbnails).sort();
  async function prepare(jobs){
    if(!enabled())return;
    const seen=new Map();
    for(const c of jobs.flatMap(j=>j.cards)){
      const index=ids.indexOf(c.id);
      if(index<0)continue;
      if(seen.has(c.id)){c.portrait=seen.get(c.id);continue;}
      const file=await Artwork.get(c.id);
      if(!file)continue;
      const id=26000+index;
      try{
        const r=await api('portrait?id='+id,await encode(file));
        if(r.id!==id)throw Error('Portrait slot unavailable');
        seen.set(c.id,id);c.portrait=id;
      }catch(e){toast('Using default portraits. '+e.message,1);break;}
    }
  }
  return {prepare,controls,encode};
})();
