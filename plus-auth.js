(()=>{'use strict';
const API='https://min-works-api.forjaejun.workers.dev',KEY='minWorksSessionV1',$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let view='',checking=false,installer=null,user=null,pending=false,verifiedToken='';
window.MINWORKS_PLUS_READY=false;
const gate=document.createElement('section');gate.id='plusGate';gate.className='plus-gate';gate.innerHTML='<div class="plus-auth-card"><div class="plus-wordmark">민웍스<span>+</span></div><p class="plus-tagline">현장을 한눈에, 민웍스 플러스</p><div id="plusAuthContent"></div><p id="plusAuthMessage" role="status"></p><button class="plus-install-text" type="button">앱 설치 방법</button></div>';document.body.append(gate);gate.querySelector('.plus-install-text').onclick=install;
function show(){gate.hidden=false;document.querySelector('main').hidden=true;window.MINWORKS_PLUS_READY=false}
function form(mode){pending=false;show();view=mode;const host=$('#plusAuthContent');
 if(mode==='pending'){pending=true;host.innerHTML='<h2>민웍스+ 승인 대기</h2><p>관리자가 직원관리에서 <b>민웍스+ 승인</b>을 누르면 사용할 수 있어요. 민웍스 본판 승인은 필요하지 않아요.</p><button id="plusCheck" class="plus-primary">승인 확인</button><button id="plusBack">다른 계정으로 연결</button>';$('#plusCheck').onclick=check;$('#plusBack').onclick=()=>form('choose');return}
 if(mode==='blocked'){host.innerHTML='<h2>계정 사용 중지</h2><p>관리자에게 이용 권한을 확인해 주세요.</p><button id="plusCheck">다시 확인</button><button id="plusBack">다른 계정으로 연결</button>';$('#plusCheck').onclick=check;$('#plusBack').onclick=()=>form('choose');return}
 if(mode==='choose'){mode='employee';view=mode;}
 const departments=['시공팀','설계팀','사인팀','임원','공무팀','관리팀'],ranks=['대표이사','상무이사','실장','부장','차장','과장','대리','주임','사원'];
 host.innerHTML=`<h2>${mode==='employee'?'직원 로그인':mode==='connect'?'처음 설정·복구':mode==='register'?'민웍스+ 등록 신청':'관리자 로그인'}</h2><form id="plusLoginForm">${mode==='employee'?'<p>아이디와 개인 비밀번호로 로그인하세요.</p><label>아이디<input name="loginId" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="내 아이디" maxlength="20" required></label><label>개인 비밀번호<input name="password" type="password" autocomplete="current-password" maxlength="128" required></label>':mode==='admin'?'<label>관리자 이메일<input name="email" type="email" autocomplete="username" required></label><label>비밀번호<input name="password" type="password" autocomplete="current-password" required></label>':mode==='connect'?'<p>기존 로그인 기기의 계정에서 아이디·비밀번호를 설정하세요. 기기가 없거나 비밀번호를 잊었다면 관리자에게 본인 확인 후 초기화·8자리 연결코드를 요청하세요.</p><label>8자리 기기 연결코드<input name="code" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" required placeholder="8자리 코드"></label>':`<p>관리자가 발급한 6자리 접속코드를 입력하고 등록하세요.</p><label>접속코드<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label><label>이름<input name="name" minlength="2" maxlength="30" autocomplete="name" required></label><label>부서<select name="department" required><option value="">선택</option>${departments.map(x=>`<option>${x}</option>`).join('')}</select></label><label>직급<select name="rank" required><option value="">선택</option>${ranks.map(x=>`<option>${x}</option>`).join('')}</select></label>`}<button class="plus-primary" type="submit">${mode==='register'?'플러스 등록 신청':['admin','employee'].includes(mode)?'로그인':'이 기기 연결'}</button></form><button id="plusBack" class="plus-link">뒤로</button>${mode==='employee'?'<button data-auth-mode="connect">처음 설정·복구</button><button data-auth-mode="register">직원 최초 등록</button><button data-auth-mode="admin">관리자 로그인</button>':''}`;host.querySelectorAll('[data-auth-mode]').forEach(button=>button.onclick=()=>form(button.dataset.authMode));if(mode==='employee')$('#plusBack').hidden=true;
 $('#plusBack').onclick=()=>form('choose');$('#plusLoginForm').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,b=form.querySelector('button');b.disabled=true;$('#plusAuthMessage').textContent='';try{const data=Object.fromEntries(new FormData(e.currentTarget));if(mode==='employee')data.app='plus';const r=await request(mode==='employee'?'/employee/login':mode==='admin'?'/admin/login':mode==='connect'?'/employee/connect-device':'/plus/register',{method:'POST',body:JSON.stringify(data)},false);if(!r.ok)throw Error(r.error||'등록하지 못했습니다.');form.reset();localStorage.setItem(KEY,r.token);window.dispatchEvent(new Event('minworks:session-saved'));await check()}catch(error){$('#plusAuthMessage').textContent=error.message}finally{b.disabled=false}};
}
async function request(path,options={},auth=true){
  const token=localStorage.getItem(KEY),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
    const response=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',...(auth&&token?{Authorization:'Bearer '+token}:{})},signal:controller.signal,cache:'no-store'});
    const data=await response.json();
    if(path==='/plus/session')return { ...data,httpStatus:response.status };
    return data;
  }catch(error){if(error.name==='AbortError')throw Error('서버 응답이 늦습니다. 잠시 후 다시 시도하세요.');throw error;}
  finally{clearTimeout(timer);}
}
async function check(){
  if(checking)return;
  const token=localStorage.getItem(KEY)||'';
  if(!token){
    verifiedToken='';
    if(!view||view==='pending'||view==='blocked')form('choose');
    return;
  }
  if(window.MINWORKS_PLUS_READY&&token!==verifiedToken)show();
  checking=true;
  try{
    const result=await request('/plus/session');
    if(localStorage.getItem(KEY)!==token)return;
    if(result.httpStatus===200&&result.ok&&result.user){
      const becameReady=!window.MINWORKS_PLUS_READY||verifiedToken!==token;
      user=result.user;verifiedToken=token;window.MINWORKS_PLUS_READY=true;
      pending=false;view='';gate.hidden=true;document.querySelector('main').hidden=false;$('#plusAuthMessage').textContent='';
      if(becameReady)window.dispatchEvent(new CustomEvent('minworks:plus-ready',{detail:{user}}));
      return;
    }
    if(result.httpStatus===401&&result.loginRequired){
      verifiedToken='';localStorage.removeItem(KEY);form('choose');return;
    }
    if(result.httpStatus===403&&typeof result.pending==='boolean'){
      verifiedToken='';
      const mode=result.pending?'pending':'blocked';
      if(view!==mode)form(mode);
      return;
    }
    throw Error('세션 확인 응답을 받지 못했습니다.');
  }catch{
    if(localStorage.getItem(KEY)!==token)return;
    if(window.MINWORKS_PLUS_READY&&token===verifiedToken){
      $('#sync').textContent='연결 확인 중';
      return;
    }
    show();
    if(!view){$('#plusAuthContent').innerHTML='<h2>연결을 확인해 주세요</h2><button id="plusCheck">다시 연결</button>';$('#plusCheck').onclick=check;}
    $('#plusAuthMessage').textContent='서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
  }finally{
    checking=false;
    const latest=localStorage.getItem(KEY)||'';
    if(latest!==token)check();
  }
}
window.MINWORKS_PLUS_AUTH={check};
const installDialog=document.createElement('dialog');installDialog.id='plusInstallDialog';installDialog.innerHTML='<header><h2>민웍스+ 설치</h2><button id="closeInstall">닫기 ✕</button></header><section><div class="plus-install-preview"><img src="plus-icon-building-192.png" alt="민웍스 플러스 앱 아이콘"><div><b>민웍스+</b><p>공사일보를 확인하는 별도 앱</p></div></div><p>민웍스 본판을 설치하지 않아도, 홈 화면에 <b>민웍스+ 아이콘만</b> 추가할 수 있어요.</p><button id="plusNativeInstall" hidden>민웍스+ 앱 설치</button><h3>아이폰 · Safari</h3><p>공유 버튼 → 홈 화면에 추가 → 추가를 누르세요. ‘웹 앱으로 열기’가 표시되면 켜 주세요. 카카오톡 등 앱 안에서 열었다면 Safari에서 다시 열어주세요.</p><h3>갤럭시 · Chrome</h3><p>위의 <b>민웍스+ 앱 설치</b> 버튼이 보이면 그 버튼으로 설치하세요. 버튼이 없으면 Chrome 오른쪽 위 ⋮ → <b>앱 설치</b>를 선택하세요. <b>바로가기 만들기</b>를 선택하면 아이콘에 브라우저 표시가 붙을 수 있어요.</p><h3>갤럭시 · 삼성 인터넷</h3><p>삼성 인터넷에서 홈 화면에 추가한 것은 브라우저 바로가기일 수 있어요. 브라우저 표시 없는 독립 앱 아이콘을 원하면 Chrome에서 이 페이지를 열고 <b>앱 설치</b>를 선택하세요.</p><p>이미 브라우저 표시가 붙은 아이콘은 지운 뒤 앱으로 다시 설치해 주세요. 설치한 아이콘으로 열고 등록하세요. 이미 등록했다면 아이디와 개인 비밀번호로 로그인하세요. 비밀번호 미설정·분실 시 처음 설정·복구를 이용하세요.</p></section>';document.body.append(installDialog);$('#closeInstall').onclick=()=>installDialog.close();
async function install(){if(!installDialog.open)installDialog.showModal()}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e;$('#plusNativeInstall').hidden=false});$('#plusNativeInstall').onclick=async()=>{if(!installer)return;const p=installer;installer=null;await p.prompt();$('#plusNativeInstall').hidden=true};$('#plusInstall').onclick=install;window.addEventListener('appinstalled',()=>{installer=null;$('#plusNativeInstall').hidden=true});
$('#plusAccount').onclick=()=>{if(user?.role==='employee'&&window.MIN_WORKS_EMPLOYEE_ACCOUNT){window.MIN_WORKS_EMPLOYEE_ACCOUNT.open({logout:async()=>{if(!confirm('이 기기에서 로그아웃할까요? 아이디와 개인 비밀번호로 다시 로그인할 수 있습니다. 비밀번호 미설정 시 먼저 설정해 주세요.'))return;try{await request('/logout',{method:'POST'})}catch{}localStorage.removeItem(KEY);location.reload()}});return;}const d=document.createElement('dialog');d.className='plus-account-dialog';d.innerHTML=`<h2>${esc(user?.role==='admin'?'관리자':[user?.name,user?.rank].filter(Boolean).join(' '))}</h2><p>민웍스 ${user?.mainEnabled?'승인':'미승인'} · 민웍스+ ${user?.plusEnabled?'승인':'미승인'}</p><button id="plusLogout">이 기기 로그아웃</button><button id="plusAccountClose">닫기</button>`;document.body.append(d);d.querySelector('#plusAccountClose').onclick=()=>{d.close();d.remove()};d.querySelector('#plusLogout').onclick=async()=>{if(!confirm('이 기기에서 로그아웃할까요? 관리자 이메일과 비밀번호로 다시 로그인할 수 있습니다.'))return;try{await request('/logout',{method:'POST'})}catch{}localStorage.removeItem(KEY);location.reload()};d.showModal()};
window.addEventListener('storage',e=>{if(e.key===KEY)check()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});setInterval(()=>{if(pending&&!document.hidden)check()},15000);
show();check();
})();
