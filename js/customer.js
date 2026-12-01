const user=guard('customer');if(!user)throw new Error('auth');
const M=user.mobile,$=s=>document.querySelector(s),inr=n=>'₹'+Math.round(n);
let S={cat:'All',q:'',shop:null,coupon:null,re:null,track:null,mode:'cart'},fam=null;
(function demoFamily(){const u=DB.get('users');if(!u.some(x=>x.mobile==='9876500006')){u.push({id:'U6',name:'Arun',mobile:'9876500006',role:'customer'});DB.set('users',u);DB.set('saved_9876500006',{p1:2,p5:1,p9:1})}})();
const cart=()=>DB.get('cart_'+M,{}),setCart=c=>{DB.set('cart_'+M,c);bar()};
const lines=o=>Object.entries(o).map(([id,q])=>({p:Prods.get(id),q})).filter(l=>l.p&&l.q>0);
const famL=()=>[...lines(fam.base),...lines(fam.extra)];
const town=()=>DB.get('town_'+M,'Erode, TN');
/* ---------- home ---------- */
const BAN=[['Eat Fresh, Stay Healthy','100% handpicked fruits & veggies'],['Use INSTAA10','10% off your order'],['Free delivery above ₹299','From nearby town shops']];let bi=0;
function ban(){const b=BAN[bi++%3];$('#ban').innerHTML=`${b[0]}<small>${b[1]}</small>`}
function cats(){const RS=S.shop&&S.shop[0]==='R',CL=RS?[['All','🍽️'],...[...new Set(DB.get('foods',[]).filter(f=>f.shop===S.shop).map(f=>f.cat))].map(c=>[c,'🍴'])]:CATS;$('#cats').innerHTML=CL.map(([c,e])=>`<button class="${S.cat===c?'on':''}" onclick="S.cat='${c}';cats();grid()"><span>${e}</span>${c}</button>`).join('')}
function shopsRow(){$('#shops').innerHTML=DB.get('shops').map(s=>`<button class="${S.shop===s.id?'on':''}" onclick="S.shop=S.shop==='${s.id}'?null:'${s.id}';S.cat='All';cats();shopsRow();grid()">${s.online?'🟢':'⚫'} ${s.name}</button>`).join('')+DB.get('rests',[]).map(r=>`<button class="${S.shop===r.id?'on':''}" onclick="S.shop=S.shop==='${r.id}'?null:'${r.id}';S.cat='All';cats();shopsRow();grid()">${r.online?'🍽️':'⚫'} ${r.name}</button>`).join('')}
function card(p){const c=cart()[p.id]||0,ok=Prods.avail(p),sh=Prods.shop(p.shop),off=Math.round((1-p.price/p.mrp)*100);
 return `<div class="pc ${ok?'':'na'}"><div class="em">${p.img?`<img src="${p.img}" alt="" style="width:100%;height:56px;object-fit:cover;border-radius:10px">`:p.e}</div><b>${p.n}</b><small>${p.unit} · ${sh.name}</small><div class="pr"><b>${inr(p.price)}</b><s>${inr(p.mrp)}</s><i>${off}% off</i></div><small class="st">${!sh.online?'Shop offline':p.on===false?'Currently unavailable':p.stock<1?'Out of stock':p.stock<10?'Only '+p.stock+' left':'<span style="color:#666">'+p.stock+' in stock</span>'}</small>${ok?(c?`<div class="q"><button onclick="chg('${p.id}',-1)">−</button><span>${c}</span><button onclick="chg('${p.id}',1)">+</button></div>`:`<button class="add" onclick="chg('${p.id}',1)">ADD +</button>`):'<button class="add" disabled>Unavailable</button>'}</div>`}
function grid(){const q=S.q.toLowerCase(),RS=S.shop&&S.shop[0]==='R',L=(RS?DB.get('foods',[]):Prods.all()).filter(p=>(S.cat==='All'||p.cat===S.cat)&&(!S.shop||p.shop===S.shop)&&p.n.toLowerCase().includes(q));
 $('#grid').innerHTML=L.length?L.map(card).join(''):'<div class="empty" style="grid-column:1/3">🔍<p>No products found</p></div>'}
function chg(id,d){const c=cart(),p=Prods.get(id),n=(c[id]||0)+d;if(n>p.stock)return toast('Only '+p.stock+' in stock','bad');n<=0?delete c[id]:c[id]=n;setCart(c);grid()}
function bar(){const L=lines(cart()),n=L.reduce((s,l)=>s+l.q,0),t=L.reduce((s,l)=>s+l.q*l.p.price,0),b=$('#bar');b.hidden=!n;b.innerHTML=`<span>🧺 ${n} item${n>1?'s':''} in Cart</span><b>${inr(t)} →</b>`}
function unread(){$('#nb').hidden=!DB.get('notifs',[]).some(n=>n.to===M&&!n.r)}
/* ---------- sheet ---------- */
function sheet(title,body,re){$('#sheet').innerHTML=`<header><button onclick="closeSheet()">‹</button><h3>${title}</h3></header><div class="sb fade">${body}</div>`;$('#sheet').classList.add('on');S.re=re||null}
function closeSheet(){$('#sheet').classList.remove('on');S.track=null;S.re=null;grid();bar()}
function sum(t){return `<div class="sum"><div><span>Subtotal</span>${inr(t.sub)}</div><div><span>Delivery fee</span>${t.fee?inr(t.fee):'FREE'}</div><div><span>Discount</span>−${inr(t.disc)}</div><div class="t"><span>Total</span>${inr(t.total)}</div></div>`}
function applyCoupon(){const c=$('#cc').value.trim().toUpperCase();if(!COUPONS[c])return toast('Invalid coupon','bad');S.coupon=COUPONS[c];toast(c+' applied','ok');S.re&&S.re()}
/* ---------- cart ---------- */
function cq(id,d){chg(id,d);viewCart()}
function viewCart(){const L=lines(cart());if(!L.length)return sheet('Your Cart','<div class="empty">🛒<p>Your cart is empty</p></div>');
 sheet('Order Details',L.map(l=>`<div class="li"><span>${l.p.e} ${l.p.n}<small>${inr(l.p.price)} · ${Prods.shop(l.p.shop).name}</small></span><div class="q"><button onclick="cq('${l.p.id}',-1)">−</button><span>${l.q}</span><button onclick="cq('${l.p.id}',1)">+</button></div><b>${inr(l.p.price*l.q)}</b><button class="x" onclick="cq('${l.p.id}',-99)">✕</button></div>`).join('')+
 `<div class="cp"><input id="cc" placeholder="Coupon: INSTAA10 / FIRST50"><button class="btn btn-pink" onclick="applyCoupon()">Apply</button></div>${sum(Orders.totals(L,S.coupon))}<button class="btn btn-ghost" onclick="saveCart()">💾 Save cart for family</button><button class="btn btn-green" onclick="viewCheckout('cart')">PROCEED TO PAY</button>`,viewCart)}
function saveCart(){DB.set('saved_'+M,cart());toast('Cart saved under '+M+'. Family can pay via Pay for Family','ok')}
/* ---------- pay for family ---------- */
function viewFamily(){fam=null;sheet('Pay for Family',`<p class="mut">Enter your family member's registered mobile number to see their saved cart. (Demo: 9876500006)</p><input id="fm" type="tel" maxlength="10" placeholder="Mobile number"><div class="err" id="fe"></div><button class="btn btn-green" onclick="loadFam()">Find saved cart</button>`)}
function loadFam(){const m=$('#fm').value.trim(),u=DB.get('users').find(x=>x.mobile===m&&x.role==='customer'),e=$('#fe');
 if(!u)return e.textContent='No registered customer with this number';if(m===M)return e.textContent='That is your own number';
 const b=DB.get('saved_'+m);if(!b||!lines(b).length)return e.textContent=u.name+' has no saved cart';fam={mobile:m,name:u.name,base:b,extra:{}};viewFam()}
function famChg(id,d){const p=Prods.get(id),n=(fam.extra[id]||0)+d;if(n>p.stock)return toast('Only '+p.stock+' in stock','bad');n<=0?delete fam.extra[id]:fam.extra[id]=n;viewFam()}
function viewFam(){const B=lines(fam.base),X=lines(fam.extra),t=Orders.totals(famL(),null);
 sheet(fam.name+"'s Saved Cart",`<p class="mut">🔒 Saved items can't be removed. You can add more items.</p>`+B.map(l=>`<div class="li" style="grid-template-columns:1fr auto auto"><span>🔒 ${l.p.e} ${l.p.n}</span><span>×${l.q}</span><b>${inr(l.p.price*l.q)}</b></div>`).join('')+
 X.map(l=>`<div class="li" style="grid-template-columns:1fr auto auto"><span>${l.p.e} ${l.p.n} (added)</span><div class="q"><button onclick="famChg('${l.p.id}',-1)">−</button><span>${l.q}</span><button onclick="famChg('${l.p.id}',1)">+</button></div><b>${inr(l.p.price*l.q)}</b></div>`).join('')+
 `<b style="font-size:.85rem">Add more items</b><div class="shops" style="padding:0">${Prods.all().filter(Prods.avail).slice(0,12).map(p=>`<button onclick="famChg('${p.id}',1)">${p.e} ${p.n} +</button>`).join('')}</div>${sum(t)}<button class="btn btn-green" onclick="viewCheckout('fam')">PROCEED TO PAY</button>`,viewFam)}
/* ---------- checkout ---------- */
function viewCheckout(mode){S.mode=mode;const L=mode==='fam'?famL():lines(cart());if(!L.length)return toast('Cart is empty','bad');
 const t=Orders.totals(L,mode==='fam'?null:S.coupon),ad=DB.get('addr_'+M,[user.address||'Erode, TN']),cod=DB.get('settings').codEnabled;
 sheet('Checkout',`<label>Delivery address</label><select id="ad">${ad.map(a=>`<option>${a}</option>`).join('')}<option value="new">+ New address</option></select><input id="na" placeholder="New address" hidden>
 <button class="btn btn-ghost" onclick="toast('Google Maps picker needs an API key (placeholder)')">📍 Pick on map</button>
 <div class="opt"><label style="margin:0"><input type="radio" name="w" value="me" checked onchange="$('#oth').hidden=1"> Order for myself</label></div><div class="opt"><label style="margin:0"><input type="radio" name="w" value="other" onchange="$('#oth').hidden=0"> Order for someone else</label></div>
 <div id="oth" hidden><input id="on" placeholder="Receiver name"><input id="op" type="tel" maxlength="10" placeholder="Receiver mobile" style="margin-top:6px"></div>
 <input id="ins" placeholder="Delivery instructions (optional)"><b style="font-size:.85rem">Payment method</b>${PAY_METHODS.filter(m=>m!=='Cash on Delivery'||cod).map((m,i)=>`<label class="opt" style="margin:0"><input type="radio" name="pm" value="${m}" ${i?'':'checked'}> ${m}</label>`).join('')}
 <div class="err" id="ce"></div>${sum(t)}<button class="btn btn-green" onclick="place('${mode}')">PAY ${inr(t.total)}</button>`,()=>viewCheckout(mode));
 $('#ad').onchange=e=>$('#na').hidden=e.target.value!=='new'}
function place(mode){const L=mode==='fam'?famL():lines(cart()),t=Orders.totals(L,mode==='fam'?null:S.coupon),e=$('#ce');let addr=$('#ad').value;
 if(addr==='new'){addr=$('#na').value.trim();if(addr.length<5)return e.textContent='Enter a complete address';const a=DB.get('addr_'+M,[user.address||'Erode, TN']);a.push(addr);DB.set('addr_'+M,a)}
 const other=document.querySelector('[name=w]:checked').value==='other',on=$('#on').value.trim(),op=$('#op').value.trim();
 if(other&&(on.length<2||!/^[6-9]\d{9}$/.test(op)))return e.textContent='Enter receiver name and valid mobile';
 if(L.some(l=>!Prods.avail(l.p)||l.q>l.p.stock))return e.textContent='Some items are no longer available. Update your cart.';
 const pm=document.querySelector('[name=pm]:checked').value;
 if(!Pay.simulate(pm,t.total)){Orders.notify('admin','Payment failure for '+M);DB.set('smslog',[{t:Date.now(),to:DB.get('settings').adminPhone||'(not set)',m:'Payment failure for '+M},...DB.get('smslog',[])]);return toast('Payment failed. Please try again','bad')}
 const o=Orders.create({mobile:M,name:user.name,lines:L,totals:t,addr,forWho:other?on+' ('+op+')':'Myself',instr:$('#ins').value.trim(),pay:pm,familyOf:mode==='fam'?fam.mobile:null});
 if(mode==='fam'){DB.del('saved_'+fam.mobile);Orders.notify(fam.mobile,user.name+' paid for your saved cart (order '+o.id+')');fam=null}else{setCart({});S.coupon=null}
 toast('Order placed!','ok');unread();viewTrack(o.id)}
/* ---------- tracking & orders ---------- */
function viewTrack(id){S.track=id;const o=Orders.get(id);if(!o)return;
 sheet('Order '+id,`<div class="tl">${STATUS.map((s,i)=>`<div class="${i<=o.status?'d':''}">${s}</div>`).join('')}</div>${o.status===6?`<div class="otpbox">${o.otp}<small style="display:block;font-size:.7rem;letter-spacing:0">Share this Delivery OTP with the rider</small></div>`:''}
 <div class="sum"><div><span>Deliver to</span><span>${o.forWho}</span></div><div><span>Address</span><span style="text-align:right">${o.addr}</span></div><div><span>Payment</span>${o.pay}</div>${o.items.map(i=>`<div><span>${i.n} ×${i.q}</span>${inr(i.price*i.q)}</div>`).join('')}<div class="t"><span>Total</span>${inr(o.totals.total)}</div></div>
 <p class="mut">Live GPS is visible to the rider and admin only. You see status updates here.</p>${retCust(o)}${o.status<7?`<button class="btn btn-ghost" onclick="Orders.advance('${id}');viewTrack('${id}');unread()">⏭ Simulate next status (demo)</button>`:''}`)}
setInterval(()=>{if(S.track&&$('#sheet').classList.contains('on'))viewTrack(S.track);unread()},4000);
function viewOrders(){const L=Orders.all().filter(o=>o.mobile===M);sheet('My Orders',L.length?L.map(o=>`<div class="li" style="grid-template-columns:1fr auto" onclick="viewTrack('${o.id}')"><span><b>${o.id}</b><small>${new Date(o.time).toLocaleString()} · ${o.items.length} items</small></span><span><b>${inr(o.totals.total)}</b><small>${STATUS[o.status]}</small></span></div>`).join(''):'<div class="empty">📦<p>No orders yet</p></div>')}
/* ---------- misc views ---------- */
function viewNotifs(){const n=DB.get('notifs',[]);DB.set('notifs',n.map(x=>x.to===M?{...x,r:1}:x));unread();const L=n.filter(x=>x.to===M);
 sheet('Notifications',(`<div class="li" style="grid-template-columns:1fr">👋 Welcome to INSTAA, ${user.name}!</div>`)+L.map(x=>`<div class="li" style="grid-template-columns:1fr"><span>${x.msg}<small>${new Date(x.t).toLocaleTimeString()}</small></span></div>`).join(''))}
function viewAddr(){const a=DB.get('addr_'+M,[user.address||'Erode, TN']);sheet('Saved Locations',a.map(x=>`<div class="li" style="grid-template-columns:1fr">📍 ${x}</div>`).join('')+`<input id="nad" placeholder="Add new address"><button class="btn btn-green" onclick="const v=$('#nad').value.trim();if(v.length<5)return toast('Enter full address','bad');DB.set('addr_${M}',[...DB.get('addr_${M}',['${user.address||'Erode, TN'}']),v]);viewAddr()">Add address</button>`)}
function viewLoc(){sheet('Select your town',['Erode, TN','Kodumudi, TN','Perundurai, TN','Bhavani, TN'].map(t=>`<button class="btn btn-ghost" onclick="DB.set('town_${M}','${t}');$('#loc').textContent='📍 ${t}';closeSheet()">${t}</button>`).join(''))}
function viewText(t,x){sheet(t,`<div class="card mut">${x}</div>`)}
function drawer(o){$('#drw').classList.toggle('on',!!o);$('#shade').classList.toggle('on',!!o);if(o)$('#drw').innerHTML=`<div style="display:flex;gap:10px;align-items:center;margin-bottom:14px"><span style="font-size:2.2rem">👤</span><div><b>${user.name}</b><br><small>${M}</small></div></div>`+
 [['📦 My Orders','viewOrders()'],['📍 Saved location','viewAddr()'],['💾 Saved Cart','viewSaved()'],['💗 Pay for family','viewFamily()'],['👛 Wallet',"viewWallet()"],['🎧 Help & Support',"viewText('Help & Support','Call 1800-000-INSTAA or email help@instaa.demo')"],['📄 Terms & Conditions',"viewText('Terms','Demo build. No real payments are processed.')"]].map(([l,f])=>`<button class="m" onclick="drawer(0);${f}">${l}</button>`).join('')+`<button class="btn btn-pink" style="margin-top:auto" onclick="logout()">⏻ Log out</button>`}
function viewSaved(){const L=lines(DB.get('saved_'+M,{}));sheet('Saved Cart',L.length?L.map(l=>`<div class="li" style="grid-template-columns:1fr auto">${l.p.e} ${l.p.n}<b>×${l.q}</b></div>`).join('')+'<button class="btn btn-ghost" onclick="DB.del(\'saved_'+M+'\');viewSaved();toast(\'Saved cart cleared\')">Clear saved cart</button>':'<div class="empty">💾<p>No saved cart. Save one from your cart.</p></div>')}
$('#loc').textContent='📍 '+town();cats();S.cat='All';cats();shopsRow();grid();bar();unread();ban();setInterval(ban,4000);
/* ---- damaged product & wallet (Stage 7) ---- */
function retCust(o){const r=DB.get('returns',[]).find(x=>x.orderId===o.id);
 if(r)return `<div class="sum"><b>↩️ Damaged item return ${r.id}</b><div><span>Status</span>${r.status==='Reported'?'Reported · rider notified':r.status}</div><div><span>Refund</span>${inr(r.amount)} within 1–2 days of verification</div></div>`;
 return o.status===7&&!o.cancelled?`<button class="btn btn-ghost" onclick="viewDamage('${o.id}')">⚠️ Report damaged item</button>`:''}
function viewDamage(id){S.track=null;const o=Orders.get(id);sheet('Report damaged item',`<p class="mut">Select the damaged item(s)</p>${o.items.map((i,x)=>`<label class="opt" style="margin:0"><input type="checkbox" class="dm" value="${x}"> ${i.n} ×${i.q} · ${inr(i.price*i.q)}</label>`).join('')}<input id="dr" placeholder="What is wrong? (e.g. packet torn, item spoiled)"><div class="err" id="de"></div><button class="btn btn-green" onclick="submitDamage('${id}')">Submit complaint</button>`)}
function submitDamage(id){const o=Orders.get(id),ix=[...document.querySelectorAll('.dm:checked')].map(c=>+c.value),rs=$('#dr').value.trim();
 if(!ix.length)return $('#de').textContent='Select at least one damaged item';if(rs.length<5)return $('#de').textContent='Please describe the damage';
 const items=ix.map(i=>o.items[i]),amount=items.reduce((s,i)=>s+i.price*i.q,0),rid='RT'+Math.floor(1000+Math.random()*9000),earn=Orders.earn(o);
 DB.set('returns',[{id:rid,orderId:id,mobile:M,name:user.name,items,amount,reason:rs,status:'Reported',otp:String(1000+Math.floor(Math.random()*9000)),riderId:o.riderId||null,riderName:o.riderName||null,held:o.riderId?earn:0,t:Date.now()},...DB.get('returns',[])]);
 if(o.riderId){const rr=DB.get('rider_'+o.riderId);if(rr){rr.wallet-=earn;rr.tx.unshift({t:Date.now(),d:'Payment withheld – damaged return '+rid,a:-earn});DB.set('rider_'+o.riderId,rr)}}
 Orders.notify('rider','Return job '+rid+': collect the damaged item of order '+id);Orders.notify('admin','Damage complaint '+rid+' for order '+id);items.forEach(i=>Orders.notify(i.shop,'Damage complaint for order '+id));Orders.notify(M,'Complaint '+rid+' received. Refund within 1–2 days after verification.');
 toast('Complaint submitted','ok');viewTrack(id)}
function viewWallet(){const w=DB.get('wallet_'+M,{bal:0,tx:[]});sheet('Wallet',`<div class="sum"><div class="t"><span>Balance</span>${inr(w.bal)}</div></div>`+(w.tx.length?w.tx.map(t=>`<div class="li" style="grid-template-columns:1fr auto"><span>${t.d}<small>${new Date(t.t).toLocaleString()}</small></span><b style="color:var(--green)">+${inr(t.a)}</b></div>`).join(''):'<p class="mut">Refunds for damaged items appear here.</p>'))}
