let role=null,mobile=null,otp=null,mode='login';
const $=s=>document.querySelector(s);
function go(n){document.querySelectorAll('.step').forEach(s=>s.classList.toggle('on',s.id===n))}
$('#roles').innerHTML=Object.entries(ROLES).map(([k,r])=>`<button class="role" data-r="${k}"><span>${r.icon}</span><b>${r.label}</b></button>`).join('');
document.querySelectorAll('.role').forEach(b=>b.onclick=()=>{role=b.dataset.r;$('#roleName').textContent=ROLES[role].label;go('login')});
function enter(u){if(u.blocked)return toast('Your account is deactivated. Contact support.','bad');if(u.approved===false)return toast('Registration received. Awaiting admin approval.','bad');Session.set(u);toast('Welcome, '+u.name,'ok');setTimeout(()=>location.href=ROLES[u.role].page,600)}
$('#demo').onclick=()=>enter(DB.get('users').find(u=>u.role===role));
function sendOtp(m,next){if(!/^[6-9]\d{9}$/.test(m))return false;mobile=m;otp=String(1000+Math.floor(Math.random()*9000));
 toast('Demo OTP: '+otp);go(next);document.querySelector('.otp input').focus();return true}
$('#sendOtp').onclick=()=>{mode='login';const m=$('#mob').value.trim();if(!sendOtp(m,'otp'))$('#e1').textContent='Enter a valid 10-digit mobile number'};
$('#regBtn').onclick=()=>{const n=$('#rn').value.trim(),m=$('#rm').value.trim();
 if(n.length<2)return $('#e2').textContent='Enter your name';
 if(DB.get('users').some(u=>u.mobile===m&&u.role===role))return $('#e2').textContent='Already registered. Please login';
 mode='register';window._n=n;if(!sendOtp(m,'otp'))$('#e2').textContent='Enter a valid 10-digit mobile number'};
document.querySelectorAll('.otp input').forEach((i,x,all)=>i.oninput=()=>{i.value=i.value.replace(/\D/,'');if(i.value&&all[x+1])all[x+1].focus()});
$('#verify').onclick=()=>{const v=[...document.querySelectorAll('.otp input')].map(i=>i.value).join('');
 if(v!==otp)return $('#e3').textContent='Incorrect OTP, try again';
 let us=DB.get('users'),u=us.find(x=>x.mobile===mobile&&x.role===role);
 if(!u){if(mode==='login'){toast('Not registered. Please register first','bad');return go('register')}
  u={id:'U'+Date.now(),name:window._n,mobile,role,approved:!['rider','shop','hotel'].includes(role)};us.push(u);DB.set('users',us);
  if(role==='shop'||role==='hotel'){const k=role==='shop'?'shops':'rests',a=DB.get(k,[]);a.push({id:(role==='shop'?'S':'R')+Date.now(),name:window._n,online:false,owner:u.id,status:'pending'});DB.set(k,a)}
  DB.set('notifs',[{to:'admin',msg:'New registration: '+window._n+' ('+ROLES[role].label+')',t:Date.now()},...DB.get('notifs',[])])}
 go('setup');$('#sn').value=u.name;window._u=u};
$('#finish').onclick=()=>{const a=$('#sa').value.trim();if(!a)return $('#e4').textContent='Enter your area / address';window._u.address=a;
 DB.set('users',DB.get('users').map(x=>x.id===window._u.id?window._u:x));enter(window._u)};
$('#fp').onclick=()=>go('forgot');
$('#fpBtn').onclick=()=>{if(/^[6-9]\d{9}$/.test($('#fm').value.trim())){toast('Reset OTP sent (demo)','ok');go('login')}else $('#e5').textContent='Enter a valid mobile number'};
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>go(b.dataset.back));
