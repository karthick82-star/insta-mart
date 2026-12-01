const user=guard('shop');if(!user)throw new Error('auth');
const $=s=>document.querySelector(s),inr=n=>'₹'+Math.round(n);
(function(){const a=DB.get('shops');let s=a.find(x=>x.owner===user.id)||(user.id==='U3'?a.find(x=>x.id==='S1'):null);
 if(!s){s={id:'S'+Date.now(),name:user.name,online:true,owner:user.id};a.push(s)}else s.owner=user.id;DB.set('shops',a)})();
const sid=DB.get('shops').find(s=>s.owner===user.id).id,SH=()=>DB.get('shops').find(s=>s.id===sid);
const LG=()=>DB.get('ledger_'+sid,{sales:0,comm:0,bal:0,tx:[],bank:{}}),saveLG=l=>DB.set('ledger_'+sid,l);
const mine=()=>Orders.all().filter(o=>o.items.some(i=>i.shop===sid)),its=o=>o.items.filter(i=>i.shop===sid),tot=o=>its(o).reduce((s,i)=>s+i.price*i.q,0);
const TABS={New:o=>!o.cancelled&&o.status<=1,Accepted:o=>!o.cancelled&&o.status===2,Preparing:o=>!o.cancelled&&o.status===3,Packed:o=>!o.cancelled&&o.status===4,Dispatched:o=>!o.cancelled&&o.status>=5&&o.status<=6,Completed:o=>o.status===7&&!o.cancelled,Cancelled:o=>!!o.cancelled};
let tab='dash',ot='New',pq='',img=null,last='',lastNew=-1;
const sig=()=>JSON.stringify([mine().map(o=>o.id+o.status+(o.cancelled?1:0)+(o.riderId||'')+(o.handedOver?1:0)),SH().online,tab,ot,Prods.all().length,DB.get('returns',[]).map(r=>r.id+r.status+(r.shopVerified?1:0))]);
const stat=o=>o.pay==='Cash on Delivery'?'COD – collect on delivery':(o.status>=1?'Paid':'Pending');
function modal(h){$('#mb').innerHTML=h||'';$('#modal').classList.toggle('on',!!h)}
function go(t){tab=t;render()}
function setOnline(v){const a=DB.get('shops');a.find(s=>s.id===sid).online=v;DB.set('shops',a);toast(v?'Shop is ONLINE – products visible to customers':'Shop is OFFLINE – all products hidden from customers',v?'ok':'');render()}
function render(){last=sig();({dash:vDash,orders:vOrders,inv:vInv,wallet:vWallet,prof:vProf})[tab]($('#view'));
 document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));$('#tg').checked=SH().online;$('#tl').textContent=SH().online?'ONLINE':'OFFLINE';$('#sn').textContent=SH().name}
/* ---------- dashboard ---------- */
function pend(){return mine().filter(o=>!o.cancelled&&o.status<7).reduce((s,o)=>s+its(o).reduce((a,i)=>a+i.price*i.q*(1-DB.get('settings').commission[COMM[i.cat]]/100),0),0)}
function vDash(v){const L=LG(),m=mine(),cm=DB.get('settings').commission;
 v.innerHTML=`<div class="card"><b>Welcome ${SH().name}</b><p class="mut" style="padding:2px 0;text-align:left">${SH().online?'🟢 Online · visible to customers':'⚫ Offline · products hidden'}</p></div>
 <div class="stats"><div class="st s1"><span>📦</span>Total orders<b>${m.length}</b></div><div class="st s2"><span>🆕</span>New orders<b>${m.filter(TABS.New).length}</b></div><div class="st s4"><span>✅</span>Completed<b>${m.filter(TABS.Completed).length}</b></div><div class="st s3"><span>🧺</span>Grocery products<b>${Prods.all().filter(p=>p.shop===sid).length}</b></div><div class="st s4"><span>👛</span>Wallet balance<b>${inr(L.bal)}</b></div><div class="st s2"><span>💹</span>Revenue<b>${inr(L.sales)}</b></div></div>
 <div class="card"><b>Commission rates (set by INSTAA admin)</b>${Object.entries(cm).map(([k,r])=>`<div class="rt"><span>${k}</span><b>${r}%</b></div>`).join('')}<p class="mut" style="text-align:left;padding:6px 0 0">Total commission deducted so far: ${inr(L.comm)}</p></div>`}
/* ---------- orders ---------- */
function vOrders(v){const m=mine(),L=m.filter(TABS[ot]);
 v.innerHTML=`<div class="chips">${Object.keys(TABS).map(t=>`<button class="${t===ot?'on':''}" onclick="ot='${t}';render()">${t} (${m.filter(TABS[t]).length})</button>`).join('')}</div>`+
 (L.length?L.map(o=>`<div class="job"><div class="r"><b>${o.id}</b><span class="badge">${o.cancelled?'Cancelled':STATUS[o.status]}</span></div><div>${its(o).map(i=>i.n+' ×'+i.q).join(', ')}</div><div class="r"><span>${new Date(o.time).toLocaleString()}</span><b>${inr(tot(o))}</b></div><div class="two"><button class="btn btn-ghost" onclick="detail('${o.id}')">View details</button>${actions(o)}</div></div>`).join(''):'<p class="mut">No orders in this list</p>')+retBlock(sid)}
function actions(o){if(o.cancelled||o.status>=7)return '<span></span>';
 if(o.status<=1)return `<div class="two" style="margin:0"><button class="btn rej" onclick="reject('${o.id}')">Reject</button><button class="btn btn-green" onclick="act('${o.id}',2,'accepted')">Accept</button></div>`;
 if(o.status===2)return `<button class="btn btn-green" onclick="act('${o.id}',3,'being prepared')">Start preparing</button>`;
 if(o.status===3)return `<button class="btn btn-green" onclick="act('${o.id}',4,'packed')">Mark Packed</button>`;
 if(o.status===4)return '<span class="mut">Waiting for rider…</span>';
 return o.handedOver?'<span class="mut">✅ Handed to rider</span>':`<button class="btn btn-green" onclick="handover('${o.id}')">Hand over to rider</button>`}
function act(id,st,txt){const o=Orders.update(id,x=>{x.status=st});Orders.notify(o.mobile,'Order '+id+' '+txt);toast('Order '+txt,'ok');render()}
function handover(id){const o=Orders.get(id);Orders.update(id,x=>{x.handedOver=true});Orders.notify('rider','Order '+id+' handed over to '+(o.riderName||'rider'));toast('Marked as handed over','ok');render()}
function reject(id){const r=prompt('Reason for rejecting this order?');if(r===null)return;if(r.trim().length<3)return toast('Please enter a reason','bad');
 const o=Orders.update(id,x=>{x.cancelled=true;x.cancelReason=r.trim()});const ps=DB.get('products');o.items.forEach(i=>{const p=ps.find(x=>x.id===i.id);if(p)p.stock+=i.q});DB.set('products',ps);
 Orders.notify(o.mobile,'Order '+id+' was cancelled by the shop. Refund in 1–2 days.');Orders.notify('admin','Order '+id+' cancelled by shop');toast('Order rejected','');render()}
function detail(id){const o=Orders.get(id);modal(`<h3>Order ${id}</h3><div class="rt"><span>Customer</span><b>${o.forWho==='Myself'?o.name:o.name+' → '+o.forWho}</b></div><div class="rt"><span>Mobile</span><b>${o.mobile}</b></div><div class="rt"><span>Order time</span><b>${new Date(o.time).toLocaleString()}</b></div><div class="rt"><span>Payment status</span><b>${stat(o)}</b></div><div class="rt"><span>Assigned rider</span><b>${o.riderName||'Not assigned yet'}</b></div><div class="rt"><span>Status</span><b>${o.cancelled?'Cancelled: '+o.cancelReason:STATUS[o.status]}</b></div>
 <b style="display:block;margin-top:8px">Your items</b>${its(o).map(i=>`<div class="rt"><span>${i.n} × ${i.q}</span><b>${inr(i.price*i.q)}</b></div>`).join('')}<div class="rt"><span><b>Your total</b></span><b>${inr(tot(o))}</b></div><p class="mut" style="text-align:left">🔒 Customer location is not shared with shops.</p><button class="btn btn-green" onclick="modal()">Close</button>`)}
/* ---------- inventory ---------- */
function vInv(v){const L=Prods.all().filter(p=>p.shop===sid&&p.n.toLowerCase().includes(pq.toLowerCase()));
 v.innerHTML=`<div style="display:flex;gap:8px"><input placeholder="Search products…" value="${pq}" oninput="pq=this.value;clearTimeout(window._t);window._t=setTimeout(render,300)"><button class="btn btn-green" style="width:auto" onclick="pform()">＋ Add</button></div>`+
 (L.length?L.map(p=>`<div class="prow"><div class="th">${p.img?`<img src="${p.img}" alt="">`:p.e}</div><div><b>${p.n}</b><small>${p.cat} · ${inr(p.price)} <s>${inr(p.mrp)}</s></small><div class="stk">Stock <button onclick="stk('${p.id}',-1)">−</button><b>${p.stock}</b><button onclick="stk('${p.id}',1)">+</button></div></div><div class="pa"><label class="sw" title="Available"><input type="checkbox" ${p.on!==false?'checked':''} onchange="avl('${p.id}',this.checked)"><span></span></label><button onclick="pform('${p.id}')">✏️</button><button onclick="del('${p.id}')">🗑️</button></div></div>`).join(''):'<p class="mut">No products yet. Add your first product.</p>')}
function stk(id,d){const ps=DB.get('products'),p=ps.find(x=>x.id===id);p.stock=Math.max(0,p.stock+d);DB.set('products',ps);render()}
function avl(id,v){const ps=DB.get('products');ps.find(x=>x.id===id).on=v;DB.set('products',ps);toast(v?'Product available':'Product hidden from customers')}
function del(id){if(!confirm('Delete this product permanently?'))return;DB.set('products',Prods.all().filter(p=>p.id!==id));toast('Product deleted');render()}
function pform(id){img=null;const p=id?Prods.get(id):{};modal(`<h3>${id?'Edit':'Add'} product</h3><label>Product name</label><input id="pn" value="${p.n||''}"><label>Category</label><select id="pc">${CATS.slice(1).map(c=>`<option ${p.cat===c[0]?'selected':''}>${c[0]}</option>`).join('')}</select>
 <label>Price (MRP ₹)</label><input id="pm" type="number" value="${p.mrp||''}"><label>Discount price ₹ (optional)</label><input id="pd" type="number" value="${p.price&&p.price<p.mrp?p.price:''}"><label>Quantity in stock</label><input id="pq" type="number" value="${p.stock??''}"><label>Unit (e.g. 1 kg)</label><input id="pu" value="${p.unit||''}">
 <label>Product image</label><input id="pi" type="file" accept="image/*" onchange="shrink(this.files[0])"><label style="margin-top:6px"><input type="checkbox" id="pa" style="width:auto" ${p.on!==false?'checked':''}> Available to customers</label><div class="err" id="pe"></div><button class="btn btn-green" onclick="psave('${id||''}')">Save product</button><button class="link" onclick="modal()">Cancel</button>`)}
function shrink(f){if(!f)return;if(!f.type.startsWith('image/'))return toast('Choose an image file','bad');const r=new FileReader();r.onload=e=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,200/i.width);c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);img=c.toDataURL('image/jpeg',.7);toast('Image ready','ok')};i.src=e.target.result};r.readAsDataURL(f)}
function psave(id){const n=$('#pn').value.trim(),c=$('#pc').value,m=+$('#pm').value,d=$('#pd').value===''?m:+$('#pd').value,q=Number($('#pq').value),e=$('#pe');
 if(n.length<2)return e.textContent='Enter product name';if(!(m>0))return e.textContent='Enter a valid price';if(!(d>0&&d<=m))return e.textContent='Discount price must be above 0 and not more than the price';if($('#pq').value===''||!Number.isInteger(q)||q<0)return e.textContent='Enter a valid stock quantity';
 const ps=DB.get('products'),f={n,cat:c,mrp:m,price:d,stock:q,unit:$('#pu').value.trim()||'1 pc',on:$('#pa').checked};
 if(id){Object.assign(ps.find(x=>x.id===id),f);if(img)ps.find(x=>x.id===id).img=img}else ps.push({id:'p'+Date.now(),shop:sid,e:CATS.find(x=>x[0]===c)[1],...f,...(img?{img}:{})});
 DB.set('products',ps);modal();toast(id?'Product updated':'Product added','ok');render()}
/* ---------- wallet ---------- */
function vWallet(v){const L=LG();
 v.innerHTML=`<div class="stats"><div class="st s2"><span>💹</span>Total sales<b>${inr(L.sales)}</b></div><div class="st s3"><span>✂️</span>Commission deducted<b>${inr(L.comm)}</b></div><div class="st s4"><span>👛</span>Available balance<b>${inr(L.bal)}</b></div><div class="st s1"><span>⏳</span>Pending amount<b>${inr(pend())}</b></div></div>
 <div class="card"><b>Withdrawal request</b><input id="wa" type="number" placeholder="Amount (min ₹100)" style="margin:8px 0"><div class="err" id="we"></div><button class="btn btn-green" onclick="withdraw()">Request withdrawal</button></div>
 <div class="card"><b>Bank details</b><input id="bn" placeholder="Account holder" value="${L.bank.name||''}" style="margin:8px 0"><input id="ba" placeholder="Account number" value="${L.bank.acc||''}"><input id="bi" placeholder="IFSC" value="${L.bank.ifsc||''}" style="margin-top:8px"><div class="err" id="be"></div><button class="btn btn-ghost" onclick="bank()">Save bank details</button></div>
 <div class="card"><b>Transaction history</b>${L.tx.length?L.tx.slice(0,20).map(t=>`<div class="tx"><span>${t.d}<br><small class="mut" style="padding:0">${new Date(t.t).toLocaleString()}</small></span><b class="${t.a>0?'pos':'neg'}">${t.a>0?'+':'−'}${inr(Math.abs(t.a))}</b></div>`).join(''):'<p class="mut">Wallet updates after each delivered order, net of commission.</p>'}</div>`}
function bank(){const n=$('#bn').value.trim(),a=$('#ba').value.trim(),i=$('#bi').value.trim().toUpperCase();if(n.length<2||!/^\d{9,18}$/.test(a)||!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(i))return $('#be').textContent='Enter valid name, 9–18 digit account number and IFSC';const l=LG();l.bank={name:n,acc:a,ifsc:i};saveLG(l);toast('Bank details saved','ok')}
function withdraw(){const a=+$('#wa').value,l=LG(),e=$('#we');if(!(a>=100))return e.textContent='Minimum withdrawal is ₹100';if(a>l.bal)return e.textContent='Amount exceeds available balance';if(!l.bank.acc)return e.textContent='Save bank details first';
 l.bal-=a;l.tx.unshift({t:Date.now(),d:'Withdrawal requested (pending admin approval)',a:-a});saveLG(l);DB.set('withdrawals',[{id:'W'+Date.now(),role:'shop',uid:sid,name:SH().name,amt:a,status:'Pending',t:Date.now()},...DB.get('withdrawals',[])]);Orders.notify('admin','Withdrawal request '+inr(a)+' from '+SH().name);toast('Withdrawal request sent','ok');render()}
/* ---------- profile ---------- */
function vProf(v){const s=SH(),n=DB.get('notifs',[]).filter(x=>x.to===sid).slice(0,8);
 v.innerHTML=`<div class="card"><b>Shop profile</b><label>Shop name</label><input id="sf" value="${s.name}"><label>Address</label><input id="sa" value="${s.address||''}"><label>Contact number</label><input id="sc" type="tel" maxlength="10" value="${s.phone||user.mobile}"><div class="err" id="se"></div><button class="btn btn-green" onclick="saveShop()">Save</button></div>
 <div class="card"><b>🔔 Notifications</b>${n.length?n.map(x=>`<div class="tx"><span>${x.msg}</span><small>${new Date(x.t).toLocaleTimeString()}</small></div>`).join(''):'<p class="mut">No notifications</p>'}</div><button class="btn btn-pink" onclick="logout()">⏻ Logout</button>`}
function saveShop(){const n=$('#sf').value.trim(),a=$('#sa').value.trim(),c=$('#sc').value.trim();if(n.length<3||a.length<5||!/^[6-9]\d{9}$/.test(c))return $('#se').textContent='Enter shop name, full address and valid 10-digit contact';
 const all=DB.get('shops'),s=all.find(x=>x.id===sid);Object.assign(s,{name:n,address:a,phone:c});DB.set('shops',all);toast('Shop profile saved','ok');render()}
/* ---------- poll ---------- */
setInterval(()=>{const n=mine().filter(TABS.New).length;if(lastNew>=0&&n>lastNew)toast('🔔 New order received!','ok');lastNew=n;
 if(!$('#modal').classList.contains('on')&&!/INPUT|SELECT/.test(document.activeElement.tagName)&&sig()!==last)render()},2000);
Orders.settleAll();lastNew=mine().filter(TABS.New).length;render();
