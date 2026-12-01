const user=guard('hotel');if(!user)throw new Error('auth');
const $=s=>document.querySelector(s),inr=n=>'₹'+Math.round(n);
(function(){const a=DB.get('rests',[]);let s=a.find(x=>x.owner===user.id)||(user.id==='U4'?a.find(x=>x.id==='R1'):null);
 if(!s){s={id:'R'+Date.now(),name:user.name,online:true,owner:user.id,hours:{open:'09:00',close:'22:00'}};a.push(s)}else s.owner=user.id;DB.set('rests',a)})();
const rid=DB.get('rests').find(s=>s.owner===user.id).id,RS=()=>DB.get('rests').find(s=>s.id===rid);
const LG=()=>DB.get('ledger_'+rid,{sales:0,comm:0,bal:0,tx:[],bank:{}}),saveLG=l=>DB.set('ledger_'+rid,l);
const foods=()=>DB.get('foods',[]).filter(f=>f.shop===rid),mine=()=>Orders.all().filter(o=>o.items.some(i=>i.shop===rid)),its=o=>o.items.filter(i=>i.shop===rid),tot=o=>its(o).reduce((s,i)=>s+i.price*i.q,0);
const TABS={New:o=>!o.cancelled&&o.status<=1,Accepted:o=>!o.cancelled&&o.status===2,Preparing:o=>!o.cancelled&&o.status===3,'Ready for Pickup':o=>!o.cancelled&&o.status===4,'Rider Assigned':o=>!o.cancelled&&o.status>=5&&o.status<=6,Delivered:o=>o.status===7&&!o.cancelled,Cancelled:o=>!!o.cancelled};
const FC=['Starters','Main Course','Biryani','Tiffin','Beverages','Desserts'];
let tab='dash',ot='New',img=null,last='',lastNew=-1,pending={};
const sig=()=>JSON.stringify([mine().map(o=>o.id+o.status+(o.cancelled?1:0)+(o.riderId||'')+(o.handedOver?1:0)),RS().online,tab,ot,foods().length,DB.get('returns',[]).map(r=>r.id+r.status+(r.shopVerified?1:0))]);
const stat=o=>o.pay==='Cash on Delivery'?'COD – collect on delivery':(o.status>=1?'Paid':'Pending');
function modal(h){$('#mb').innerHTML=h||'';$('#modal').classList.toggle('on',!!h)}
function go(t){tab=t;render()}
function upd(fn){const a=DB.get('rests'),s=a.find(x=>x.id===rid);fn(s);DB.set('rests',a)}
function setOnline(v){upd(s=>s.online=v);toast(v?'Restaurant is ONLINE – menu visible to customers':'Restaurant is OFFLINE – menu hidden from customers',v?'ok':'');render()}
function render(){last=sig();({dash:vDash,orders:vOrders,menu:vMenu,wallet:vWallet,prof:vProf})[tab]($('#view'));
 document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));$('#tg').checked=RS().online;$('#tl').textContent=RS().online?'ONLINE':'OFFLINE';$('#sn').textContent=RS().name}
function shrink(f,max,key){if(!f)return;if(!f.type.startsWith('image/'))return toast('Choose an image file','bad');const r=new FileReader();r.onload=e=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,max/i.width);c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);pending[key]=c.toDataURL('image/jpeg',.7);toast('Image ready','ok')};i.src=e.target.result};r.readAsDataURL(f)}
/* ---------- analytics ---------- */
function vDash(v){const L=LG(),m=mine(),today=new Date().toDateString(),cnt={};
 const ts=m.filter(o=>o.status===7&&!o.cancelled&&new Date(o.deliveredAt||o.time).toDateString()===today).reduce((s,o)=>s+tot(o),0);
 m.filter(o=>!o.cancelled).forEach(o=>its(o).forEach(i=>cnt[i.n]=(cnt[i.n]||0)+i.q));const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,5),mx=top.length?top[0][1]:1;
 v.innerHTML=`<div class="stats"><div class="st s1"><span>📦</span>Total orders<b>${m.length}</b></div><div class="st s2"><span>🆕</span>New orders<b>${m.filter(TABS.New).length}</b></div><div class="st s3"><span>📅</span>Today's sales<b>${inr(ts)}</b></div><div class="st s4"><span>💹</span>Total revenue<b>${inr(L.sales)}</b></div><div class="st s4"><span>👛</span>Wallet balance<b>${inr(L.bal)}</b></div><div class="st s3"><span>✂️</span>Commission<b>${inr(L.comm)}</b></div></div>
 <div class="card"><b>🔥 Popular food items</b>${top.length?top.map(([n,q])=>`<div class="bar"><span>${n}</span><i style="width:${q/mx*100}%"></i><b>${q}</b></div>`).join(''):'<p class="mut">No orders yet</p>'}<p class="mut" style="text-align:left;padding:6px 0 0">Commission rate: ${DB.get('settings').restaurantCommission}% (set by INSTAA admin)</p></div>
 <div class="card"><b>Recent transactions</b>${L.tx.length?L.tx.slice(0,5).map(txRow).join(''):'<p class="mut">Wallet updates after each delivered order, net of commission.</p>'}</div>`}
const txRow=t=>`<div class="tx"><span>${t.d}<br><small class="mut" style="padding:0">${new Date(t.t).toLocaleString()}</small></span><b class="${t.a>0?'pos':'neg'}">${t.a>0?'+':'−'}${inr(Math.abs(t.a))}</b></div>`;
/* ---------- orders ---------- */
function vOrders(v){const m=mine(),L=m.filter(TABS[ot]);
 v.innerHTML=`<div class="chips">${Object.keys(TABS).map(t=>`<button class="${t===ot?'on':''}" onclick="ot='${t}';render()">${t} (${m.filter(TABS[t]).length})</button>`).join('')}</div>`+
 (L.length?L.map(o=>`<div class="job"><div class="r"><b>${o.id}</b><span class="badge">${o.cancelled?'Cancelled':o.status===4?'Ready for Pickup':STATUS[o.status]}</span></div><div>${its(o).map(i=>i.n+' ×'+i.q).join(', ')}</div><div class="r"><span>${new Date(o.time).toLocaleString()}</span><b>${inr(tot(o))}</b></div><div class="two"><button class="btn btn-ghost" onclick="detail('${o.id}')">View details</button>${actions(o)}</div></div>`).join(''):'<p class="mut">No orders in this list</p>')+retBlock(rid)+
 `<button class="btn btn-ghost" onclick="demoOrder()">＋ Create demo order</button>`}
function actions(o){if(o.cancelled||o.status>=7)return '<span></span>';
 if(o.status<=1)return `<div class="two" style="margin:0"><button class="btn rej" onclick="reject('${o.id}')">Reject</button><button class="btn btn-green" onclick="act('${o.id}',2,'accepted')">Accept</button></div>`;
 if(o.status===2)return `<button class="btn btn-green" onclick="act('${o.id}',3,'is being prepared')">Start preparing</button>`;
 if(o.status===3)return `<button class="btn btn-green" onclick="act('${o.id}',4,'is ready for pickup')">Ready for pickup</button>`;
 if(o.status===4)return '<span class="mut">Waiting for rider…</span>';
 return o.handedOver?'<span class="mut">✅ Handed to rider</span>':`<button class="btn btn-green" onclick="handover('${o.id}')">Hand over to rider</button>`}
function act(id,st,txt){const o=Orders.update(id,x=>{x.status=st});Orders.notify(o.mobile,'Order '+id+' '+txt);toast('Order '+txt,'ok');render()}
function handover(id){const o=Orders.get(id);Orders.update(id,x=>{x.handedOver=true});Orders.notify('rider','Order '+id+' handed over to '+(o.riderName||'rider'));toast('Marked as handed over','ok');render()}
function reject(id){const r=prompt('Reason for rejecting this order?');if(r===null)return;if(r.trim().length<3)return toast('Please enter a reason','bad');
 const o=Orders.update(id,x=>{x.cancelled=true;x.cancelReason=r.trim()});Orders.notify(o.mobile,'Order '+id+' was cancelled by the restaurant. Refund in 1–2 days.');Orders.notify('admin','Order '+id+' cancelled by restaurant');toast('Order rejected');render()}
function detail(id){const o=Orders.get(id);modal(`<h3>Order ${id}</h3><div class="rt"><span>Customer</span><b>${o.name}</b></div><div class="rt"><span>Order time</span><b>${new Date(o.time).toLocaleString()}</b></div><div class="rt"><span>Payment status</span><b>${stat(o)}</b></div><div class="rt"><span>Assigned rider</span><b>${o.riderName||'Not assigned yet'}</b></div><div class="rt"><span>Status</span><b>${o.cancelled?'Cancelled: '+o.cancelReason:STATUS[o.status]}</b></div>
 <b style="display:block;margin-top:8px">Items</b>${its(o).map(i=>`<div class="rt"><span>${i.n} × ${i.q}</span><b>${inr(i.price*i.q)}</b></div>`).join('')}<div class="rt"><span><b>Your total</b></span><b>${inr(tot(o))}</b></div><p class="mut" style="text-align:left">🔒 Customer location is not shared with restaurants.</p><button class="btn btn-green" onclick="modal()">Close</button>`)}
function demoOrder(){const F=foods().filter(Prods.avail).slice(0,2);if(!F.length)return toast('Add an available menu item first','bad');const L=F.map((p,i)=>({p,q:i+1})),o=Orders.create({mobile:'9876500001',name:'Priya',lines:L,totals:Orders.totals(L),addr:'25/12, Eden Garden Street, Erode',forWho:'Myself',instr:'',pay:'UPI',familyOf:null});toast('Demo order '+o.id+' created','ok');render()}
/* ---------- menu ---------- */
function vMenu(v){const L=foods();v.innerHTML=`<button class="btn btn-green" onclick="fform()">＋ Add food item</button>`+(L.length?L.map(p=>`<div class="prow"><div class="th">${p.img?`<img src="${p.img}" alt="">`:p.e}</div><div><b><span class="vd ${p.veg?'v':'n'}"></span>${p.n}</b><small>${p.cat} · ${inr(p.price)} <s>${inr(p.mrp)}</s> · ⏱ ${p.prep||15} min</small><small>${p.desc||''}</small></div><div class="pa"><label class="sw"><input type="checkbox" ${p.on!==false?'checked':''} onchange="avl('${p.id}',this.checked)"><span></span></label><button onclick="fform('${p.id}')">✏️</button><button onclick="del('${p.id}')">🗑️</button></div></div>`).join(''):'<p class="mut">No food items yet</p>')}
function avl(id,v){const a=DB.get('foods');a.find(x=>x.id===id).on=v;DB.set('foods',a);toast(v?'Item available':'Item hidden from customers')}
function del(id){if(!confirm('Delete this food item?'))return;DB.set('foods',DB.get('foods').filter(f=>f.id!==id));toast('Item deleted');render()}
function fform(id){pending={};const p=id?DB.get('foods').find(f=>f.id===id):{veg:true};modal(`<h3>${id?'Edit':'Add'} food item</h3><label>Item name</label><input id="fn" value="${p.n||''}"><label>Food category</label><select id="fc">${FC.map(c=>`<option ${p.cat===c?'selected':''}>${c}</option>`).join('')}</select><label>Description</label><input id="fd" value="${p.desc||''}">
 <label>Price ₹</label><input id="fp" type="number" value="${p.mrp||''}"><label>Discount price ₹ (optional)</label><input id="fx" type="number" value="${p.price&&p.price<p.mrp?p.price:''}"><label>Preparation time (minutes)</label><input id="ft" type="number" value="${p.prep||''}">
 <label><input type="radio" name="vg" value="1" style="width:auto" ${p.veg!==false?'checked':''}> 🟢 Veg</label><label><input type="radio" name="vg" value="0" style="width:auto" ${p.veg===false?'checked':''}> 🔴 Non-Veg</label>
 <label>Food image</label><input type="file" accept="image/*" onchange="shrink(this.files[0],200,'food')"><label><input type="checkbox" id="fa" style="width:auto" ${p.on!==false?'checked':''}> Available</label><div class="err" id="fe"></div><button class="btn btn-green" onclick="fsave('${id||''}')">Save item</button><button class="link" onclick="modal()">Cancel</button>`)}
function fsave(id){const n=$('#fn').value.trim(),m=+$('#fp').value,d=$('#fx').value===''?m:+$('#fx').value,t=Number($('#ft').value),e=$('#fe');
 if(n.length<2)return e.textContent='Enter item name';if(!(m>0))return e.textContent='Enter a valid price';if(!(d>0&&d<=m))return e.textContent='Discount price must be above 0 and not more than the price';if(!(t>0))return e.textContent='Enter preparation time in minutes';
 const a=DB.get('foods',[]),c=$('#fc').value,f={n,cat:c,desc:$('#fd').value.trim(),mrp:m,price:d,prep:t,veg:document.querySelector('[name=vg]:checked').value==='1',on:$('#fa').checked};
 if(id){const x=a.find(y=>y.id===id);Object.assign(x,f);if(pending.food)x.img=pending.food}else a.push({id:'f'+Date.now(),shop:rid,e:'🍽️',stock:999,unit:'1 plate',rest:1,...f,...(pending.food?{img:pending.food}:{})});
 DB.set('foods',a);modal();toast(id?'Item updated':'Item added','ok');render()}
/* ---------- wallet ---------- */
function vWallet(v){const L=LG();
 v.innerHTML=`<div class="stats"><div class="st s4"><span>👛</span>Wallet balance<b>${inr(L.bal)}</b></div><div class="st s3"><span>✂️</span>Commission deducted<b>${inr(L.comm)}</b></div><div class="st s2"><span>💹</span>Total sales<b>${inr(L.sales)}</b></div></div>
 <div class="card"><b>Withdrawal request</b><input id="wa" type="number" placeholder="Amount (min ₹100)" style="margin:8px 0"><div class="err" id="we"></div><button class="btn btn-green" onclick="withdraw()">Request withdrawal</button></div>
 <div class="card"><b>Bank details</b><input id="bn" placeholder="Account holder" value="${L.bank.name||''}" style="margin:8px 0"><input id="ba" placeholder="Account number" value="${L.bank.acc||''}"><input id="bi" placeholder="IFSC" value="${L.bank.ifsc||''}" style="margin-top:8px"><div class="err" id="be"></div><button class="btn btn-ghost" onclick="bank()">Save bank details</button></div>
 <div class="card"><b>Transaction history</b>${L.tx.length?L.tx.slice(0,20).map(txRow).join(''):'<p class="mut">No transactions yet</p>'}</div>`}
function bank(){const n=$('#bn').value.trim(),a=$('#ba').value.trim(),i=$('#bi').value.trim().toUpperCase();if(n.length<2||!/^\d{9,18}$/.test(a)||!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(i))return $('#be').textContent='Enter valid name, 9–18 digit account number and IFSC';const l=LG();l.bank={name:n,acc:a,ifsc:i};saveLG(l);toast('Bank details saved','ok')}
function withdraw(){const a=+$('#wa').value,l=LG(),e=$('#we');if(!(a>=100))return e.textContent='Minimum withdrawal is ₹100';if(a>l.bal)return e.textContent='Amount exceeds wallet balance';if(!l.bank.acc)return e.textContent='Save bank details first';
 l.bal-=a;l.tx.unshift({t:Date.now(),d:'Withdrawal requested (pending admin approval)',a:-a});saveLG(l);DB.set('withdrawals',[{id:'W'+Date.now(),role:'restaurant',uid:rid,name:RS().name,amt:a,status:'Pending',t:Date.now()},...DB.get('withdrawals',[])]);Orders.notify('admin','Withdrawal request '+inr(a)+' from '+RS().name);toast('Withdrawal request sent','ok');render()}
/* ---------- profile ---------- */
function vProf(v){pending={};const s=RS(),h=s.hours||{},n=DB.get('notifs',[]).filter(x=>x.to===rid).slice(0,6);
 v.innerHTML=`<div class="ban2" style="${s.banner?`background-image:url(${s.banner})`:''}"><div class="lo">${s.logo?`<img src="${s.logo}" alt="">`:'🍽️'}</div></div><div class="card"><b>Restaurant profile</b>
 <label>Restaurant name</label><input id="rn" value="${s.name}"><label>Address</label><input id="ra" value="${s.address||''}"><label>Contact number</label><input id="rc" type="tel" maxlength="10" value="${s.phone||user.mobile}">
 <label>Opening time</label><input id="ro" type="time" value="${h.open||'09:00'}"><label>Closing time</label><input id="rx" type="time" value="${h.close||'22:00'}">
 <label>Logo</label><input type="file" accept="image/*" onchange="shrink(this.files[0],120,'logo')"><label>Banner image</label><input type="file" accept="image/*" onchange="shrink(this.files[0],480,'banner')"><div class="err" id="re"></div><button class="btn btn-green" onclick="saveProf()">Save profile</button></div>
 <div class="card"><b>🔔 Notifications</b>${n.length?n.map(x=>`<div class="tx"><span>${x.msg}</span><small>${new Date(x.t).toLocaleTimeString()}</small></div>`).join(''):'<p class="mut">No notifications</p>'}</div><button class="btn btn-pink" onclick="logout()">⏻ Logout</button>`}
function saveProf(){const n=$('#rn').value.trim(),a=$('#ra').value.trim(),c=$('#rc').value.trim(),o=$('#ro').value,x=$('#rx').value;
 if(n.length<3||a.length<5||!/^[6-9]\d{9}$/.test(c))return $('#re').textContent='Enter name, full address and valid 10-digit contact';if(!o||!x||o>=x)return $('#re').textContent='Closing time must be after opening time';
 upd(s=>{Object.assign(s,{name:n,address:a,phone:c,hours:{open:o,close:x}});if(pending.logo)s.logo=pending.logo;if(pending.banner)s.banner=pending.banner});toast('Profile saved','ok');render()}
setInterval(()=>{const n=mine().filter(TABS.New).length;if(lastNew>=0&&n>lastNew)toast('🔔 New order received!','ok');lastNew=n;
 if(!$('#modal').classList.contains('on')&&!/INPUT|SELECT/.test(document.activeElement.tagName)&&sig()!==last)render()},2000);
Orders.settleAll();lastNew=mine().filter(TABS.New).length;render();
