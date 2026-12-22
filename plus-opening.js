(()=>{'use strict';
  const key='minWorksPlusOpeningEnabledV1';
  const splash=document.getElementById('plusOpening');
  const toggle=document.getElementById('plusOpeningToggle');
  const enabled=localStorage.getItem(key)!=='false';
  toggle.checked=enabled;
  toggle.addEventListener('change',()=>localStorage.setItem(key,String(toggle.checked)));
  // 앱을 열 때마다 보여 줍니다. 방금(15초 안) 보여 준 뒤 새로고침되면 다시 나오지 않습니다.
  const shownKey='minWorksPlusOpeningAtV1';
  let shownAt=0;try{shownAt=Number(sessionStorage.getItem(shownKey))||0}catch{}
  if(!enabled||(Date.now()-shownAt>=0&&Date.now()-shownAt<15000)){splash.remove();return}
  try{sessionStorage.setItem(shownKey,String(Date.now()))}catch{}
  let finished=false;
  const finish=()=>{if(finished)return;finished=true;splash.classList.add('leaving');setTimeout(()=>splash.remove(),450)};
  const play=()=>{
    const start=performance.now(),afterLoad=()=>setTimeout(finish,Math.max(0,1900-(performance.now()-start)));
    if(document.readyState==='complete')afterLoad();else window.addEventListener('load',afterLoad,{once:true});
    setTimeout(finish,2800);
  };
  // 앱이 화면 뒤에서 먼저 열렸으면, 사용자가 화면을 볼 때 처음부터 시작합니다.
  if(document.hidden){
    splash.classList.add('wait');
    const show=()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',show);splash.classList.remove('wait');play()};
    document.addEventListener('visibilitychange',show);
  }else play();
})();
