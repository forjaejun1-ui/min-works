(()=>{'use strict';
  const key='minWorksPlusOpeningEnabledV1';
  const splash=document.getElementById('plusOpening');
  const toggle=document.getElementById('plusOpeningToggle');
  const enabled=localStorage.getItem(key)!=='false';
  toggle.checked=enabled;
  toggle.addEventListener('change',()=>localStorage.setItem(key,String(toggle.checked)));
  // 하루 첫 실행 때만 오프닝을 보여 줍니다. 같은 날 다시 열면 바로 일보 화면으로 들어갑니다.
  const shownKey='minWorksPlusOpeningLastShownV1',today=new Date().toLocaleDateString('sv');
  let shownToday=false;try{shownToday=localStorage.getItem(shownKey)===today}catch{}
  if(!enabled||shownToday||window.matchMedia('(prefers-reduced-motion: reduce)').matches){splash.remove();return}
  try{localStorage.setItem(shownKey,today)}catch{}
  const word=splash.querySelector('.plus-opening-word');
  const letters=[...word.textContent];
  word.replaceChildren(...letters.map((letter,index)=>{
    const span=document.createElement('span');span.textContent=letter===' '?'\u00a0':letter;
    span.style.setProperty('--letter-index',index);span.className=letter==='+'?'plus-opening-plus':'';
    span.setAttribute('aria-hidden','true');return span;
  }));
  let finished=false;
  const finish=()=>{if(finished)return;finished=true;splash.classList.add('leaving');setTimeout(()=>splash.remove(),380)};
  const start=performance.now();
  const afterLoad=()=>setTimeout(finish,Math.max(0,1200-(performance.now()-start)));
  if(document.readyState==='complete')afterLoad();else window.addEventListener('load',afterLoad,{once:true});
  setTimeout(finish,2400);
})();
