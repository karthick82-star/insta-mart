const user=guard('rider');if(!user)throw new Error('auth');
const $=s=>document.querySelector(s),inr=n=>'₹'+Math.round(n),rk='rider_'+user.id;
const R=()=>{let r=DB.get(rk);if(!r){r={online:true,today:12,total:168,todayE:1460,totalE:24500,wallet:3500,tx:[],bank:{},veh:{},lic:{}};DB.set(rk,r)}return r};
const saveR=r=>DB.set(rk,r);let tab='home',cur=null,last='';
const sig=()=>JSON.stringify([Orders.jobs(user.id).map(o=>o.id),Orders.mine(user.id).map(o=>o.id+o.status+o.rstage),R().online,R().alert,tab,cur,DB.get('returns',[]).map(x=>x.id+x.status)]);
const shopName=o=>Prods.shop(o.items[0].shop).name;
function modal(h){$('#mb').innerHTML=h||'';$('#modal').classList.toggle('on',!!h)}
function setOnline(v){const r=R();r.online=v;saveR(r);toast(v?'You are online':'You are offline',v?'ok':'');render()}
function render(){last=sig();const v=$('#view');({home:vHome,deliver:vDeliver,wallet:vWallet,profile:vProfile})[tab](v);
 document.querySelectorAll('.nav button[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===(tab==='deliver'?'home':tab)));$('#tg').checked=R().online;$('#tl').textContent=R().online?'ONLINE':'OFFLINE'}
/* ---------- home ---------- */
function vHome(v){const r=R(),mine=Orders.mine(user.id),jobs=r.online&&!mine.length?Orders.jobs(user.id):[];let body;
 if(!r.online)body='<p class="mut">You are offline. Switch online to receive delivery jobs.</p>';
 else if(mine.length)body=mine.map(o=>`<div class="job"><div class="r"><b>${o.id}</b><span>${o.status>=6?'Out for delivery':'Pickup pending'}</span></div><div>Pickup: ${shopName(o)}</div><button class="btn btn-green" onclick="cur='${o.id}';tab='deliver';render()">Open delivery</button></div>`).join('');
 else if(jobs.length)body=jobs.map(o=>`<div class="job"><div class="r"><b>🔔 New job ${o.id}</b><b>${inr(Orders.earn(o))}</b></div><div>🏪 ${shopName(o)}</div><div>Pickup: ${shopName(o)}, Erode</div><div>📏 ${Orders.km(o).toFixed(1)} km · ⏱ ~${Math.round(10+Orders.km(o)*4)} min</div><div>📍 Delivery location: <i>visible after pickup</i></div><div class="two"><button class="btn rej" onclick="rejectJob('${o.id}')">Reject</button><button class="btn btn-green" onclick="acceptJob('${o.id}')">Accept Order</button></div></div>`).join('');
 else body='<p class="mut">Currently no orders assigned</p>';
 v.innerHTML=`<div class="stats"><div class="st s1"><span>🏍️</span>Today's ride<b>${r.today}</b></div><div class="st s2"><span>📈</span>Total ride<b>${r.total}</b></div><div class="st s3"><span>💵</span>Today earnings<b>${inr(r.todayE)}</b></div><div class="st s4"><span>💰</span>Wallet<b>${inr(r.wallet)}</b></div></div>
 <div class="card sec"><b>Orders :</b>${retHtml()}${r.alert?`<div class="alert">Order Timed out<br>You were idle for ${DB.get('settings').riderTimeoutMin} mins<button onclick="dismissAlert()">Dismiss</button></div>`:''}${body}</div><button class="btn btn-ghost" onclick="demoJob()">＋ Create demo job</button>`}
function dismissAlert(){const r=R();delete r.alert;saveR(r);render()}
function acceptJob(id){if(!R().online)return toast('Go online first','bad');const o=Orders.get(id);if(!o||o.riderId||o.status>4){toast('Job no longer available','bad');return render()}
 Orders.update(id,x=>{x.riderId=user.id;x.riderName=user.name;x.assignedAt=Date.now();x.status=5;x.rstage='accepted'});Orders.notify(o.mobile,'Rider '+user.name+' assigned to order '+id);toast('Order accepted. Head to the shop','ok');cur=id;tab='deliver';render()}
function rejectJob(id){Orders.update(id,x=>{x.rejectedBy=[...(x.rejectedBy||[]),user.id]});toast('Job rejected');render()}
function demoJob(){const L=[{p:Prods.get('p1'),q:1},{p:Prods.get('p2'),q:2}],o=Orders.create({mobile:'9876500001',name:'Priya',lines:L,totals:Orders.totals(L),addr:'25/12, Eden Garden Street, Erode',forWho:'Myself',instr:'',pay:'UPI',familyOf:null});toast('Demo job '+o.id+' created','ok');render()}
/* ---------- delivery ---------- */
function mapSvg(p){return `<div class="map"><svg viewBox="0 0 400 190" width="100%"><defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#d8e2d8"/></pattern></defs><rect width="400" height="190" fill="url(#g)"/><polyline points="60,150 150,110 230,130 340,50" fill="none" stroke="#269B45" stroke-width="4" stroke-dasharray="8 6"/><text x="48" y="160" font-size="22">🛵</text><text x="138" y="108" font-size="22">🏪</text>${p?'<text x="328" y="52" font-size="22">📍</text>':''}</svg><small>Google Maps placeholder · add your API key to enable the live map</small></div>`}
function vDeliver(v){const o=Orders.get(cur);if(!o||o.riderId!==user.id||o.status>=7){tab='home';return render()}
 const pk=o.status>=6,dest=pk?o.addr:shopName(o)+', Erode',nav=`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;let act='';
 if(!pk){act=`<p class="warn">⏱ Auto-reassign if idle in <b id="cd"></b></p>`;
  if(o.rstage==='accepted')act+='<button class="btn btn-green" onclick="stage(\'atshop\')">I\'ve reached the shop</button>';
  else if(o.rstage==='atshop')act+=`<input id="vn" placeholder="Enter order number (${o.id})"><button class="btn btn-green" onclick="verify()">Verify order number</button>`;
  else act+='<button class="btn btn-green" onclick="pickup()">ORDER PICKED</button>';
  act+='<button class="btn btn-ghost" onclick="ff()">⏩ Fast-forward timeout (demo)</button>'}
 else act=`<a class="btn btn-ghost" href="${nav}" target="_blank" rel="noopener">🧭 Navigate in Google Maps</a><button class="btn btn-green" onclick="otpModal()">ORDER DELIVERED</button><a class="btn btn-pink" href="tel:${o.mobile}">CALL CUSTOMER</a>`;
 v.innerHTML=`<button class="back" onclick="tab='home';render()">‹ Back</button>${mapSvg(pk)}<div class="card det"><div class="r"><span>Order id</span><b>${o.id}</b></div><div class="r"><span>Pick up</span><span>${shopName(o)}</span></div><div class="r"><span>Items</span><span style="text-align:right">${o.items.map(i=>i.n+' ×'+i.q).join(', ')}</span></div><div class="r"><span>Delivery address</span><span style="text-align:right">${pk?o.addr+(o.instr?' · '+o.instr:''):'🔒 Visible after pickup'}</span></div><div class="r"><span>Earning</span><b>${inr(Orders.earn(o))}</b></div></div>${act}`;tick()}
function tick(){const e=$('#cd'),o=Orders.get(cur);if(e&&o){const s=Math.max(0,Math.ceil((Orders.timeoutMs()-(Date.now()-o.assignedAt))/1000));e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}}
function stage(s){Orders.update(cur,x=>{x.rstage=s;x.assignedAt=Date.now()});render()}
function verify(){if($('#vn').value.trim().toUpperCase()!==cur)return toast('Order number does not match','bad');toast('Order verified. Shop hands over the order','ok');stage('verified')}
function pickup(){const o=Orders.update(cur,x=>{x.status=6;x.pickedAt=Date.now()});Orders.notify(o.mobile,'Order '+cur+' is out for delivery');Orders.notify(o.mobile,'Delivery OTP for '+cur+': '+o.otp);toast('Picked up. Customer address unlocked','ok');render()}
function ff(){Orders.update(cur,x=>{x.assignedAt-=Orders.timeoutMs()+1000});poll()}
function otpModal(){modal(`<h3>Enter OTP</h3><p class="mut" style="padding:0">Ask the customer for the 4-digit delivery OTP</p><div class="otp">${'<input maxlength="1" inputmode="numeric">'.repeat(4)}</div><div class="err" id="oe"></div><button class="btn btn-green" onclick="submitOtp()">Verify &amp; Deliver</button><button class="link" onclick="modal()">Cancel</button>`);
 const i=[...document.querySelectorAll('.otp input')];i.forEach((x,n)=>x.oninput=()=>{x.value=x.value.replace(/\D/,'');if(x.value&&i[n+1])i[n+1].focus()});i[0].focus()}
function submitOtp(){const c=[...document.querySelectorAll('.otp input')].map(i=>i.value).join(''),o=Orders.get(cur);
 if(!o.otpBypass&&c!==o.otp)return $('#oe').textContent='Incorrect OTP. Try again';
 const e=Orders.earn(o);Orders.update(cur,x=>{x.status=7;x.deliveredAt=Date.now()});const r=R();r.today++;r.total++;r.todayE+=e;r.totalE+=e;r.wallet+=e;r.tx.unshift({t:Date.now(),d:'Delivery '+cur,a:e});saveR(r);
 Orders.notify(o.mobile,'Order '+cur+' delivered');Orders.notify('rider','Delivery confirmed '+cur);
 modal(`<h3>Order Delivered</h3><div style="font-size:3rem">✅</div><p>Wallet updated · +${inr(e)}</p><button class="btn btn-green" onclick="modal();tab='home';render()">Done</button>`)}
/* ---------- wallet ---------- */
function vWallet(v){const r=R(),done=r.tx.filter(t=>t.a>0).length;
 v.innerHTML=`<div class="stats"><div class="st s4"><span>💰</span>Wallet balance<b>${inr(r.wallet)}</b></div><div class="st s3"><span>💵</span>Today's earnings<b>${inr(r.todayE)}</b></div><div class="st s2"><span>📈</span>Total earnings<b>${inr(r.totalE)}</b></div><div class="st s1"><span>✅</span>Completed deliveries<b>${r.total}</b></div></div>
 <div class="card"><b>Withdrawal request</b><input id="wa" type="number" placeholder="Amount (min ₹100)" style="margin:8px 0"><div class="err" id="we"></div><button class="btn btn-green" onclick="withdraw()">Request withdrawal</button><p class="mut" style="padding:6px 0 0">Admin approves manually. Money is never sent automatically.</p></div>
 <div class="card"><b>Bank account</b><input id="bn" placeholder="Account holder name" value="${r.bank.name||''}" style="margin:8px 0"><input id="ba" placeholder="Account number" value="${r.bank.acc||''}"><input id="bi" placeholder="IFSC (e.g. SBIN0001234)" value="${r.bank.ifsc||''}" style="margin-top:8px"><div class="err" id="be"></div><button class="btn btn-ghost" onclick="saveBank()">Save bank details</button></div>
 <div class="card"><b>Transaction history</b>${r.tx.length?r.tx.slice(0,15).map(t=>`<div class="tx"><span>${t.d}<br><small class="mut" style="padding:0">${new Date(t.t).toLocaleString()}</small></span><b class="${t.a>0?'pos':'neg'}">${t.a>0?'+':'−'}${inr(Math.abs(t.a))}</b></div>`).join(''):'<p class="mut">No transactions yet</p>'}</div>`}
function saveBank(){const n=$('#bn').value.trim(),a=$('#ba').value.trim(),i=$('#bi').value.trim().toUpperCase();
 if(n.length<2||!/^\d{9,18}$/.test(a)||!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(i))return $('#be').textContent='Enter valid name, 9–18 digit account number and IFSC';
 const r=R();r.bank={name:n,acc:a,ifsc:i};saveR(r);toast('Bank details saved','ok')}
function withdraw(){const a=+$('#wa').value,r=R(),e=$('#we');if(!(a>=100))return e.textContent='Minimum withdrawal is ₹100';if(a>r.wallet)return e.textContent='Amount exceeds wallet balance';if(!r.bank.acc)return e.textContent='Save bank details first';
 r.wallet-=a;r.tx.unshift({t:Date.now(),d:'Withdrawal requested (pending approval)',a:-a});saveR(r);DB.set('withdrawals',[{id:'W'+Date.now(),role:'rider',uid:user.id,name:user.name,amt:a,status:'Pending',t:Date.now()},...DB.get('withdrawals',[])]);
 Orders.notify('admin','Withdrawal request '+inr(a)+' from rider '+user.name);toast('Withdrawal request sent to admin','ok');render()}
/* ---------- profile ---------- */
function vProfile(v){const r=R();v.innerHTML=`<div class="card"><b>👤 ${user.name}</b><p class="mut" style="text-align:left;padding:4px 0">📱 ${user.mobile}</p></div>
 <div class="card"><b>Vehicle details</b><input id="vt" placeholder="Vehicle type (Bike / Scooter)" value="${r.veh.type||''}" style="margin:8px 0"><input id="vno" placeholder="Registration no. (TN 33 AB 1234)" value="${r.veh.no||''}"></div>
 <div class="card"><b>Driving licence</b><input id="ln" placeholder="Licence number" value="${r.lic.no||''}" style="margin:8px 0"><input id="le" type="date" value="${r.lic.exp||''}"></div><div class="err" id="pe"></div>
 <button class="btn btn-green" onclick="saveProfile()">Save profile</button><button class="btn btn-ghost" onclick="modal('<h3>Support</h3><p>Call 1800-000-INSTAA or email rider.help@instaa.demo</p><button class=\\'btn btn-green\\' onclick=\\'modal()\\'>OK</button>')">🎧 Support</button><button class="btn btn-pink" onclick="logout()">⏻ Logout</button>`}
function saveProfile(){const t=$('#vt').value.trim(),no=$('#vno').value.trim(),ln=$('#ln').value.trim(),le=$('#le').value;
 if(!t||no.length<6||ln.length<8||!le)return $('#pe').textContent='Fill vehicle type, registration (6+ chars), licence (8+ chars) and expiry';
 const r=R();r.veh={type:t,no};r.lic={no:ln,exp:le};saveR(r);toast('Profile saved','ok')}
function notifs(){const n=DB.get('notifs',[]).filter(x=>x.to==='rider').slice(0,12);modal(`<h3>Notifications</h3>${n.length?n.map(x=>`<div class="tx"><span>${x.msg}</span><small>${new Date(x.t).toLocaleTimeString()}</small></div>`).join(''):'<p>No notifications</p>'}<button class="btn btn-green" onclick="modal()">Close</button>`)}
/* ---------- background poll ---------- */
function poll(){Orders.checkTimeouts().forEach(o=>{if(o.riderId===user.id){const r=R();r.alert=o.id;saveR(r);toast('Order '+o.id+' timed out','bad')}});
 if(!$('#modal').classList.contains('on')&&!/INPUT/.test(document.activeElement.tagName)&&sig()!==last)render();tick()}
setInterval(poll,1000);render();
/* ---- damaged return jobs (Stage 7) ---- */
function retHtml(){const L=DB.get('returns',[]).filter(r=>r.riderId===user.id&&['Reported','Collected'].includes(r.status));
 return L.map(r=>`<div class="job"><div class="r"><b>↩️ Return ${r.id}</b><span class="badge">${r.status}</span></div><div>Order ${r.orderId}: ${r.items.map(i=>i.n+' ×'+i.q).join(', ')}</div><div>Return to: ${Prods.shop(r.items[0].shop).name}</div>${r.status==='Reported'?`<button class="btn btn-green" onclick="retStep('${r.id}')">Accept &amp; collect damaged item</button>`:`<input class="ro" placeholder="Shop return OTP" maxlength="4" inputmode="numeric"><button class="btn btn-green" onclick="retOtp('${r.id}',this)">Submit shop OTP</button>`}</div>`).join('')}
function retStep(id){const a=DB.get('returns');a.find(x=>x.id===id).status='Collected';DB.set('returns',a);toast('Collected. Take it to the shop for verification','ok');render()}
function retOtp(id,b){const a=DB.get('returns'),r=a.find(x=>x.id===id),c=b.previousElementSibling.value.trim();
 if(!r.otpBypass&&(!r.shopVerified||c!==r.otp))return toast(r.shopVerified?'Incorrect OTP':'Shop has not verified the item yet','bad');
 r.status='Verified';DB.set('returns',a);Orders.notify('admin','Return '+id+' verified by shop OTP. Ready for refund.');toast('Return verified. Admin will release your payment','ok');render()}
