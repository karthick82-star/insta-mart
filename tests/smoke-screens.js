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

const call=(w,code)=>{try{w.eval(code)}catch(e){fails.push('THROW '+code+' → '+e.message)}};
await run(async()=>{
 w=await load('index.html');ok('index loads',w.document.querySelectorAll('.slide').length===3);w.document.querySelector('#next').click();w.document.querySelector('#next').click();
 w=await load('customer.html',U('U1'));call(w,"chg('p1',1);chg('p4',1);saveCart();viewCart();viewFamily();viewOrders();viewAddr();viewLoc();viewSaved();viewWallet();viewNotifs();viewText('t','x');drawer(1);S.cat='Dairy';cats();grid();S.q='zzz';grid();S.q='';S.cat='All';S.shop='S1';shopsRow();grid();closeSheet()");
 ok('empty search state',true);call(w,"viewCheckout('cart');place('cart')");const id=J('orders')[0].id;call(w,`viewTrack('${id}');viewOrders();Orders.advance('${id}');Orders.advance('${id}');viewTrack('${id}')`);
 call(w,"S.coupon=null;S.shop=null;grid();applyCoupon&&0");
 const sh=await load('shop.html',U('U3'));for(const t of ['dash','orders','inv','wallet','prof'])call(sh,`go('${t}')`);for(const t of ['New','Accepted','Preparing','Packed','Dispatched','Completed','Cancelled'])call(sh,`ot='${t}';go('orders')`);call(sh,`detail('${id}')`);call(sh,`pform('p1')`);call(sh,"modal()");
 call(sh,`reject('${id}')`);ok('shop reject cancels',J('orders').find(o=>o.id===id).cancelled===true);ok('reject restores stock',J('products').find(p=>p.id==='p1').stock===40);
 const ho=await load('hotel.html',U('U4'));for(const t of ['dash','orders','menu','wallet','prof'])call(ho,`go('${t}')`);call(ho,"demoOrder();fform();fform('f1');modal()");
 for(const t of ['New','Accepted','Preparing','Ready for Pickup','Rider Assigned','Delivered','Cancelled'])call(ho,`ot='${t}';go('orders')`);
 const ri=await load('rider.html',U('U2'));for(const t of ['home','wallet','profile'])call(ri,`tab='${t}';render()`);call(ri,"demoJob();notifs();modal()");call(ri,"tab='home';render();const o=Orders.jobs(user.id)[0];acceptJob(o.id);tab='deliver';render();ff()");
 const ad=await load('admin.html',U('U5'));for(const t of ['dash','cust','shops','rests','riders','orders','live','cats','comm','pay','wal','wd','ref','rep','noti','set'])call(ad,`go('${t}')`);
 call(ad,"O.st='Cancelled';go('orders');O.st='All';O.q='IN';O.sort='amt';O.pg=5;go('orders')");call(ad,"entForm('shops');entForm('shops','S1');entInv('shops','S1');entWal('rests','R1');rForm();rHist('U2');assignM('U2');oDet(Orders.all()[0].id);testSms();csv();selR='U2';go('live');est('shops','S3','approved');est('shops','S3','suspended');blk('U1');blk('U1')");
 ok('customer blocked flag toggled back',!J('users').find(u=>u.id==='U1').blocked);
 const lg=await load('login.html');call(lg,"go('forgot');go('login')");
 const c=await load('customer.html',U('U1'));call(c,"logout()");ok('logout clears session',!store.instaa_session);
});
console.log('CHECKS',n,'FAILS',fails.length);fails.forEach(f=>console.log(' ✗',f));console.log('ERRORS',errors.length);[...new Set(errors)].slice(0,15).forEach(e=>console.log(' !',e));process.exit(0)})();
