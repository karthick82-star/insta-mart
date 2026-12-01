const {JSDOM,VirtualConsole}=require('jsdom');const P=require('path').resolve(__dirname,'..')+'/';
const store={};const ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]},clear(){},key:i=>Object.keys(store)[i],get length(){return Object.keys(store).length}};
const errors=[],fails=[];let n=0;const ok=(m,c)=>{n++;if(!c)fails.push(m)};
const J=k=>JSON.parse(store['instaa_'+k]||'null');
async function load(page,sess){if(sess)store.instaa_session=JSON.stringify(sess);else delete store.instaa_session;
 const vc=new VirtualConsole();vc.on('jsdomError',e=>{const m=(e.detail&&e.detail.message)||e.message;if(!/Not implemented/.test(m))errors.push(page+': '+m+' '+(e.detail&&e.detail.stack?e.detail.stack.split('\n')[1]:''))});
 const d=await JSDOM.fromFile(P+page,{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){Object.defineProperty(w,'localStorage',{value:ls});w.confirm=()=>true;w.prompt=()=>'network issue reason';w.URL.createObjectURL=()=>'blob:x'}});
 await new Promise(r=>d.window.addEventListener('load',r));await new Promise(r=>setTimeout(r,80));return d.window}
const run=(fn)=>fn().catch(e=>fails.push('CRASH: '+e.stack.split('\n').slice(0,3).join(' | ')));
(async()=>{
let w=await load('login.html');const U=id=>J('users').find(u=>u.id===id);
ok('login: 5 role cards',w.document.querySelectorAll('.role').length===5);
for(const [p,r] of [['rider.html','U2'],['shop.html','U3'],['hotel.html','U4'],['admin.html','U5'],['customer.html','U1']]){await run(async()=>{const x=await load(p,U(r));ok(p+' renders',x.document.body.textContent.length>100)})}
/* customer order */
await run(async()=>{w=await load('customer.html',U('U1'));w.eval("chg('p1',1);chg('p2',2);chg('p9',1)");ok('cart bar',!w.document.querySelector('#bar').hidden);
 w.eval("viewCart()");w.document.querySelector('#cc').value='INSTAA10';w.eval('applyCoupon()');w.eval("viewCheckout('cart')");w.eval("place('cart')");
 const o=J('orders');ok('order created',o&&o.length===1);if(o){ok('order total 388.8',Math.abs(o[0].totals.total-388.8)<.01);ok('status Payment Successful',o[0].status===1)}
 ok('stock reduced',J('products').find(p=>p.id==='p1').stock===39);ok('offline shop item unavailable',!w.eval("Prods.avail(Prods.get('p20'))"))});
/* pay for family */
await run(async()=>{w=await load('customer.html',U('U1'));w.eval("viewFamily()");w.document.querySelector('#fm').value='9876500006';w.eval('loadFam()');ok('family cart loaded',w.eval("fam&&fam.name")==='Arun');
 ok('base items locked (no remove)',w.document.body.innerHTML.includes('🔒')&&!/famChg\('p1',-1\)/.test(w.document.body.innerHTML.split('Add more items')[0]));
 w.eval("famChg('p3',1)");w.eval("viewCheckout('fam')");w.eval("place('fam')");ok('family order placed',J('orders').length===2);ok('saved cart cleared',!J('saved_9876500006'))});
const O1=()=>J('orders')[1].id,O2=()=>J('orders')[0].id;
/* shop */
await run(async()=>{w=await load('shop.html',U('U3'));const id=O1();w.eval(`act('${id}',2,'accepted');act('${id}',3,'prep');act('${id}',4,'packed')`);ok('shop packed',J('orders').find(o=>o.id===id).status===4);
 w.eval("go('inv');pform()");w.document.querySelector('#pn').value='Test Item';w.document.querySelector('#pm').value='100';w.document.querySelector('#pd').value='90';w.document.querySelector('#pq').value='5';w.eval("psave('')");ok('product added',J('products').some(p=>p.n==='Test Item'&&p.shop==='S1'&&p.price===90));
 w.eval("setOnline(false)");ok('offline hides products',!w.eval("Prods.avail(Prods.get('p1'))"));w.eval("setOnline(true)")});
/* rider full flow */
await run(async()=>{w=await load('rider.html',U('U2'));const id=O1();w.eval(`acceptJob('${id}')`);ok('rider accepted',J('orders').find(o=>o.id===id).status===5);
 w.eval("stage('atshop')");w.document.querySelector('#vn').value=id;w.eval('verify()');w.eval('pickup()');const o=J('orders').find(x=>x.id===id);ok('picked',o.status===6);
 w.eval('otpModal()');const ins=[...w.document.querySelectorAll('.otp input')];o.otp.split('').forEach((c,i)=>ins[i].value=c);w.eval('submitOtp()');
 const o2=J('orders').find(x=>x.id===id);ok('delivered',o2.status===7);ok('rider wallet credited',J('rider_U2').wallet===3500+Orders_earn(o2));
 const l=J('ledger_S1');ok('shop ledger after commission ≈415.87',l&&Math.abs(l.bal-415.87)<.02)});
function Orders_earn(o){const km=1+(parseInt(o.id.slice(2))%40)/10;return 30+Math.round(km*6)}
/* timeout */
await run(async()=>{w=await load('rider.html',U('U2'));const id=O2();w.eval(`acceptJob('${id}')`);w.eval(`Orders.update('${id}',x=>x.assignedAt-=999999)`);w.eval('Orders.checkTimeouts()');const o=J('orders').find(x=>x.id===id);ok('timeout reassigns',o.status===4&&!o.riderId&&o.timedOut.includes('U2'))});
/* damage flow */
let RT;
await run(async()=>{w=await load('customer.html',U('U1'));const id=O1();w.eval(`viewTrack('${id}')`);ok('report button shown',w.document.body.innerHTML.includes('Report damaged item'));w.eval(`viewDamage('${id}')`);w.document.querySelector('.dm').checked=true;w.document.querySelector('#dr').value='packet torn';w.eval(`submitDamage('${id}')`);
 RT=J('returns')&&J('returns')[0];ok('return created',!!RT);ok('rider pay withheld',J('rider_U2').wallet===3500)});
await run(async()=>{w=await load('rider.html',U('U2'));w.eval(`retStep('${RT.id}')`);let b=w.document.querySelector('.ro');b.value=RT.otp;w.eval(`retOtp('${RT.id}',document.querySelector('.ro').nextElementSibling)`);ok('rider blocked before shop verify',J('returns')[0].status==='Collected')});
await run(async()=>{w=await load('shop.html',U('U3'));w.eval("go('orders')");ok('shop sees return',w.document.body.innerHTML.includes('Verify return'));w.eval(`retVerify('${RT.id}')`);ok('shop verified',J('returns')[0].shopVerified)});
await run(async()=>{w=await load('rider.html',U('U2'));w.eval('render()');w.document.querySelector('.ro').value=RT.otp;w.eval(`retOtp('${RT.id}',document.querySelector('.ro').nextElementSibling)`);ok('return verified',J('returns')[0].status==='Verified')});
await run(async()=>{w=await load('admin.html',U('U5'));const before=J('ledger_S1').bal;w.eval(`retRefund('${RT.id}')`);ok('refund processed',J('returns')[0].status==='Refunded');ok('customer wallet credited',J('wallet_9876500001').bal>0);ok('shop wallet deducted',J('ledger_S1').bal<before);ok('rider pay released',J('rider_U2').wallet>3500)});
/* restaurant */
await run(async()=>{w=await load('customer.html',U('U1'));w.eval("S.shop='R1';shopsRow();grid()");ok('restaurant menu shows food',w.document.querySelector('#grid').innerHTML.includes('Masala Dosa'));w.eval("chg('f1',2)");w.eval("viewCheckout('cart')");w.eval("place('cart')");
 const o=J('orders')[0];ok('food order created',o.items[0].rest===1);const id=o.id;
 const h=await load('hotel.html',U('U4'));h.eval(`act('${id}',2,'a');act('${id}',3,'b');act('${id}',4,'c')`);
 const r=await load('rider.html',U('U2'));r.eval(`acceptJob('${id}')`);r.eval("stage('atshop')");r.document.querySelector('#vn').value=id;r.eval('verify()');r.eval('pickup()');r.eval('otpModal()');const ins=[...r.document.querySelectorAll('.otp input')];J('orders').find(x=>x.id===id).otp.split('').forEach((c,i)=>ins[i].value=c);r.eval('submitOtp()');
 const l=J('ledger_R1');ok('restaurant wallet = 120 − 15% = 102',l&&Math.abs(l.bal-102)<.01)});
/* admin */
await run(async()=>{w=await load('admin.html',U('U5'));for(const t of ['dash','cust','shops','rests','riders','orders','live','cats','comm','pay','wal','wd','ref','rep','noti','set']){w.eval(`go('${t}')`);ok('admin tab '+t,w.document.querySelector('#view').innerHTML.length>40)}
 for(const p of ['day','week','month','year'])w.eval(`RP='${p}';go('rep')`);
 w.eval("const o=Orders.create({mobile:'9876500001',name:'Priya',lines:[{p:Prods.get('p3'),q:1}],totals:Orders.totals([{p:Prods.get('p3'),q:1}]),addr:'x',forWho:'Myself',instr:'',pay:'UPI',familyOf:null});window._id=o.id");const id=w.eval('_id');
 w.eval(`assign('${id}','U7')`);ok('manual assign',J('orders').find(o=>o.id===id).riderId==='U7');w.eval(`reassign('${id}')`);ok('reassign',!J('orders').find(o=>o.id===id).riderId);
 w.eval(`Orders.update('${id}',x=>x.status=6)`);w.eval(`bypass('${id}')`);ok('otp bypass logged',J('orders').find(o=>o.id===id).otpBypass&&J('audit').length>0);
 w.eval("const s=SET();s.riderTimeoutMin=5;DB.set('settings',s)");w.document.querySelector('#view');w.eval("go('set')");w.document.querySelector('#st').value='3';w.eval('saveSet()');ok('timeout setting saved',J('settings').riderTimeoutMin===3);
 w.eval("go('comm')");w.document.querySelectorAll('.cr')[0].value='4';w.eval('saveComm()');ok('commission saved',J('settings').commission['Kitchen Staples']===4)});
/* withdrawals */
await run(async()=>{w=await load('rider.html',U('U2'));w.eval("const r=R();r.bank={name:'A B',acc:'123456789012',ifsc:'SBIN0001234'};saveR(r);tab='wallet';render()");const b=J('rider_U2').wallet;w.document.querySelector('#wa').value='200';w.eval('withdraw()');ok('withdraw deducts',J('rider_U2').wallet===b-200);
 const a=await load('admin.html',U('U5'));const wd=J('withdrawals')[0];a.eval(`wdAct('${wd.id}',0)`);ok('reject refunds wallet',J('rider_U2').wallet===b)});
/* registration gating */
await run(async()=>{w=await load('login.html');w.document.querySelector('.role[data-r=shop]').click();w.eval("go('register')");w.document.querySelector('#rn').value='Test Mart';w.document.querySelector('#rm').value='9123456780';w.document.querySelector('#regBtn').click();
 const otp=w.eval('otp');[...w.document.querySelectorAll('.otp input')].forEach((i,x)=>i.value=otp[x]);w.document.querySelector('#verify').click();w.document.querySelector('#sa').value='Erode Main Road';w.document.querySelector('#finish').click();
 const u=J('users').find(x=>x.mobile==='9123456780');ok('new shop user pending',u&&u.approved===false);ok('shop entity pending',J('shops').some(s=>s.owner===u.id&&s.status==='pending'));ok('login blocked until approval',!store.instaa_session)});
console.log('CHECKS',n,'FAILS',fails.length);fails.forEach(f=>console.log(' ✗',f));console.log('ERRORS',errors.length);[...new Set(errors)].slice(0,15).forEach(e=>console.log(' !',e));process.exit(0)})();
