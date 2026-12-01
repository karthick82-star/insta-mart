function toast(msg,type=''){let w=document.getElementById('toasts');if(!w){w=document.createElement('div');w.id='toasts';document.body.append(w)}const t=document.createElement('div');t.className='toast '+type;t.textContent=msg;w.append(t);setTimeout(()=>t.remove(),3200)}
const Session={get:()=>DB.get('session'),set:u=>DB.set('session',u),clear:()=>DB.del('session')};
function guard(role){const s=Session.get();if(!s||s.role!==role){location.href='login.html';return null}return s}
function logout(){if(confirm('Logout from INSTAA?')){Session.clear();location.href='login.html'}}
