// Optional, user-selected artwork. Only exact edition IDs and approved badge
// names are accepted. No image bytes enter a save, sync, or release.
const Artwork=(()=>{
  let db, keys=new Set();
  const ready=new Promise(resolve=>{
    try{
      const req=indexedDB.open('revival-art',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('images');
      req.onerror=req.onblocked=()=>resolve();
      req.onsuccess=()=>{
        db=req.result;
        const list=db.transaction('images').objectStore('images').getAllKeys();
        list.onsuccess=()=>{keys=new Set(list.result);resolve();};
        list.onerror=()=>resolve();
      };
    }catch{resolve();}
  });
  async function get(key){
    await ready;
    if(!db||!keys.has(key))return null;
    return new Promise(resolve=>{
      const r=db.transaction('images').objectStore('images').get(key);
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>resolve(null);
    });
  }
  function put(key,file){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('images','readwrite');
      tx.objectStore('images').put(file,key);
      tx.oncomplete=()=>{keys.add(key);resolve();};
      tx.onabort=()=>reject(tx.error);
    });
  }
  const slug=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
  function controls(){
    return '<details class="art-controls"><summary>Artwork on this device</summary>'+
      '<p>Add your own JPG, PNG or WebP files named by card ID, like 2362883.jpg.'+
      (window.badgeLinks?' Badge files use names like acrobat_3.png or glove_3.png.':'')+
      ' Files stay on this device. Each file can be up to 5 MB.</p>'+
      (typeof Portraits==='undefined'?'':Portraits.controls())+
      '<button type="button" data-local-art>Choose images</button> <button type="button" data-retry-art>Retry online images</button>'+
      '<p role="status"></p></details>';
  }
  document.addEventListener('click',async e=>{
    const button=e.target.closest('[data-local-art],[data-retry-art]');
    if(!button)return;
    const status=button.parentElement.querySelector('[role=status]');
    if(button.hasAttribute('data-retry-art')){
      CardView.retryPictures();status.textContent='Retrying unavailable images in view.';return;
    }
    const picker=document.createElement('input');
    picker.type='file';picker.multiple=true;picker.accept='image/jpeg,image/png,image/webp';
    picker.onchange=async()=>{
      await ready;
      if(!db){status.textContent='Device storage is unavailable in this browser.';return;}
      const names=new Set([...Object.keys(window.badgeLinks||{}),'Glove'].map(slug));
      let ok=0,skipped=0;
      button.disabled=true;
      for(const file of picker.files){
        const m=/^K?(23\d+|[a-z0-9]+_3)\.(?:png|webp|jpe?g)$/i.exec(file.name);
        if(!m||file.size>5242880||!/^image\/(png|webp|jpeg)$/.test(file.type)){skipped++;continue;}
        const key=m[1].endsWith('_3')?m[1].slice(0,-2).toLowerCase():'K'+m[1];
        if(!window.cardThumbnails?.[key]&&!(window.badgeLinks&&names.has(key))){skipped++;continue;}
        try{
          const bmp=await createImageBitmap(file);
          bmp.close();
          await put(key,file.slice(0,file.size,file.type));
          ok++;
        }catch{skipped++;}
        status.textContent='Added '+ok+' images…';
      }
      button.disabled=false;
      status.textContent='Added '+ok+' · Skipped '+skipped+'. Reopen the collection to use updated images.';
      CardView.retryPictures();
    };
    picker.click();
  });
  return {get,controls,slug};
})();
