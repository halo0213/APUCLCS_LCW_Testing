// Served on the public Pages site, before the versioned bundle runs.
// Only navigate to a verified new edition of this same page. If a visitor
// has started using the site, leave their work intact and offer a manual reload.
(()=>{
 const tag=document.querySelector('meta[name="clcs-release"]');
 const current=Number(tag?.content);
 if(!Number.isSafeInteger(current)||current<1||!/^https?:$/.test(location.protocol))return;
 const start=Date.now();
 let touched=false,busy=false;
 for(const type of ['pointerdown','keydown','input','touchstart','wheel']){
  window.addEventListener(type,()=>{touched=true},{once:true,capture:true,passive:true});
 }
 async function check(){
  if(busy||document.visibilityState==='hidden'||navigator.onLine===false)return;
  busy=true;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),5000);
  const opts={cache:'no-store',redirect:'error',credentials:'omit',signal:controller.signal};
  try {
   const ledger=await fetch('./clcs-release.json?t='+Date.now(),opts);
   if(!ledger.ok)return;
   const info=await ledger.json();
   const next=info.version;
   if(info.site!=='halo0213/APUCLCS_LCW_Testing'||!Number.isSafeInteger(next)||next<=current)return;
   const target=new URL('index.html',location.href);
   target.search=location.search;
   target.hash=location.hash;
   if(target.searchParams.get('clcs-retry')===String(next))return;
   target.searchParams.set('clcs',String(next));
   target.searchParams.set('clcs-retry',String(next));
   const index=await fetch(target.href,opts);
   if(!index.ok||!(await index.text()).includes('<meta name="clcs-release" content="'+next+'">'))return;
   if(touched||document.querySelector('dialog[open]')||Date.now()-start>2700||document.visibilityState==='hidden'){
    tag.dataset.available=String(next);
    window.dispatchEvent(new Event('clcs-update-ready'));
   }else location.replace(target.href);
  }catch{/* An unavailable update service must not block the current page. */}
  finally{clearTimeout(timeout);busy=false}
 }
 window.addEventListener('pageshow',event=>{if(event.persisted)void check()});
 void check();
})();
