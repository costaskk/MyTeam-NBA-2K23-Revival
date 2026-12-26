'use strict';
(() => {
  const token=new URLSearchParams(location.search).get('desktop');
  // The window has its own buttons in the top right corner: minimize, maximize and close, in fullscreen when the pointer goes to the top edge.
  // The app adds none up there. Fullscreen and the way out sit at the foot of the menu, the way out only while the title bar is hidden.
  const controls=document.createElement('div');let framed=false;
  controls.id='window-tools';
  controls.innerHTML='<button type="button" id="toggle-screen" aria-label="Enter fullscreen" title="Enter fullscreen (Alt + Enter)"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button><button type="button" id="exit-revival" aria-label="Exit to desktop" title="Save and exit to desktop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9M7 6.2a8 8 0 1 0 10 0"/></svg></button>';
  document.body.append(controls);
  const screen=$('#toggle-screen'),close=$('#exit-revival');
  // Fullscreen of the whole window comes from the launcher. A normal browser tab uses the page's own.
  const shown=matchMedia('(display-mode: fullscreen)'),full=()=>shown.matches||!!document.fullscreenElement;
  async function register(){
    if(!/^[a-f0-9]{32}$/.test(token))return;
    const title=document.title;
    document.title=title+' '+token;
    try{
      for(let i=0;i<20;i++) {
        if((await api('window',token)).ok){framed=true;update();if(localStorage.getItem('mt.full')!=='0'&&!full())await api('fullscreen',{on:true}).catch(()=>{});break;}
        await new Promise(resolve=>setTimeout(resolve,200));
      }
    } catch {} finally {document.title=title;}
  }
  register();
  function update(){
    const on=full();
    close.hidden=framed&&!on;
    const label=on?'Exit fullscreen':'Enter fullscreen';
    screen.setAttribute('aria-label',label);
    screen.setAttribute('aria-pressed',String(on));
    screen.title=label+' (Alt + Enter)';
    screen.querySelector('path').setAttribute('d',on?
      'M9 3V9H3M15 3V9H21M9 21V15H3M15 21V15H21':'M3 9V3H9M21 9V3H15M3 15V21H9M21 15V21H15');
  }
  screen.onclick=async()=>{
    const on=!full();
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(!(await api('fullscreen',{on}).catch(()=>({}))).ok&&on)await document.documentElement.requestFullscreen();
      localStorage.setItem('mt.full',on?'1':'0');
    }
    catch {toast('Fullscreen is unavailable in this window. Try F11.',1);}
  };
  document.addEventListener('fullscreenchange',update);shown.addEventListener('change',update);
  document.addEventListener('keydown',e=>{
    if(e.altKey&&e.key==='Enter'&&!e.repeat){e.preventDefault();screen.click();}
  });
  update();
  let closing=false;
  async function exit(){
    if(closing)return;
    closing=close.disabled=true;
    try{
      clearTimeout(sv);
      if(S) await api('state',S);
      if(dbt||Library.scanning){clearTimeout(dbt);A.pauseScan();await api('cache',DB);}
      await window.MTCloud?.finishPending?.();
      await api('quit',{});
      window.close();
      // A regular browser tab may reject window.close(). Desktop windows also
      // receive WM_CLOSE directly from the launcher.
      document.body.innerHTML='<main><h1>Revival closed</h1><p>You can close this tab.</p></main>';
    }catch(e){closing=close.disabled=false;toast('Could not finish closing. '+e.message,1);}
  }
  A.quit=close.onclick=()=>{
    if(S?.pend||Library.scanning){
      const confirm=document.createElement('dialog');
      confirm.className='trade-review';
      confirm.innerHTML='<form method="dialog"><h2>Close Revival?</h2><p>'+(S?.pend?'The tracker will stop. NBA 2K23 will stay open.':'Completed scans will be saved. You can resume the scan later.')+'</p><div class="row"><button value="stay" autofocus>Stay here</button><button value="exit" class="go">Save and close</button></div></form>';
      confirm.onclose=()=>{confirm.remove();if(confirm.returnValue==='exit')exit();};
      document.body.append(confirm);confirm.showModal();
    }else exit();
  };
  // The title bar's X and Alt+F4 end the session too. Everything is saved as it happens, so they only ask while the tracker or a scan runs.
  window.addEventListener('beforeunload',e=>{if(framed&&!closing&&(S?.pend||Library.scanning))e.preventDefault();});
  // Keys of the browser that mean nothing in an app: print, save, view source, find, downloads, history, new tab and window, zoom, caret browsing.
  document.addEventListener('keydown',e=>{
    if(!framed)return;const k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey;
    if(c&&'psugjhdnto+-=0'.includes(k)&&k.length===1||k==='f7'||k==='f3'||c&&k==='f')e.preventDefault();
  });
  // Reload keeps its HWND.
  window.addEventListener('pagehide',()=>{
    if(!closing&&S&&sv)fetch('/api/state',{method:'POST',headers:{'X-MT':'1'},body:JSON.stringify(S),keepalive:true}).catch(()=>{});
  });
})();
