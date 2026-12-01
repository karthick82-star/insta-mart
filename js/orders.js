const STATUS=['Order Placed','Payment Successful','Shop Accepted','Preparing Order','Packed','Rider Assigned','Out for Delivery','Delivered'];
const COUPONS={INSTAA10:{pct:10},FIRST50:{flat:50}};
const Orders={
 all:()=>DB.get('orders',[]),get(id){return this.all().find(o=>o.id===id)},
 notify(to,msg){const n=DB.get('notifs',[]);n.unshift({to,msg,t:Date.now()});DB.set('notifs',n.slice(0,100))},
 totals(L,c){const sub=L.reduce((s,l)=>s+l.p.price*l.q,0),fee=sub&&sub<299?25:0,disc=c?(c.pct?sub*c.pct/100:Math.min(c.flat,sub)):0;return{sub,fee,disc,total:sub+fee-disc}},
 commission(L){const cm=DB.get('settings').commission,by={};let total=0;L.forEach(l=>{const g=l.p.rest?'Restaurant':COMM[l.p.cat],x=l.p.price*l.q*(l.p.rest?(DB.get('settings').restaurantCommission||15):cm[g])/100;by[g]=(by[g]||0)+x;total+=x});return{by,total}},
 create(d){const id='IN'+Math.floor(100000+Math.random()*900000);
  const o={id,mobile:d.mobile,name:d.name,items:d.lines.map(l=>({id:l.p.id,n:l.p.n,shop:l.p.shop,cat:l.p.cat,rest:l.p.rest,price:l.p.price,q:l.q})),totals:d.totals,commission:this.commission(d.lines),addr:d.addr,forWho:d.forWho,instr:d.instr,pay:d.pay,familyOf:d.familyOf,status:d.pay==='Cash on Delivery'?0:1,otp:String(1000+Math.floor(Math.random()*9000)),time:Date.now()};
  const ps=DB.get('products');d.lines.forEach(l=>{const q=ps.find(x=>x.id===l.p.id);if(q)q.stock-=l.q});DB.set('products',ps);
  DB.set('orders',[o,...this.all()]);this.notify(d.mobile,'Order '+id+' confirmed');if(o.status)this.notify(d.mobile,'Payment confirmed for '+id);
  [...new Set(d.lines.map(l=>l.p.shop))].forEach(s=>this.notify(s,'New order '+id));this.notify('rider','New delivery job '+id);this.notify('admin','New order '+id);return o},
 advance(id){const a=this.all(),o=a.find(x=>x.id===id);if(!o||o.status>=7)return;o.status++;DB.set('orders',a);
  this.notify(o.mobile,'Order '+id+': '+STATUS[o.status]);if(o.status===6)this.notify(o.mobile,'Delivery OTP for '+id+': '+o.otp)}};
/* ---- rider workflow helpers (Stage 3) ---- */
Object.assign(Orders,{
 jobs:rid=>Orders.all().filter(o=>o.status<=4&&!o.riderId&&!(o.rejectedBy||[]).includes(rid)&&!(o.timedOut||[]).includes(rid)),
 mine:rid=>Orders.all().filter(o=>o.riderId===rid&&o.status>=5&&o.status<7),
 update(id,fn){const a=Orders.all(),o=a.find(x=>x.id===id);if(o){fn(o);DB.set('orders',a)}return o},
 timeoutMs:()=>DB.get('settings').riderTimeoutMin*60000,
 km:o=>1+(parseInt(o.id.slice(2))%40)/10,
 earn:o=>30+Math.round(Orders.km(o)*6),
 checkTimeouts(){const hit=[];Orders.all().forEach(o=>{if(o.riderId&&o.status===5&&Date.now()-o.assignedAt>Orders.timeoutMs()){hit.push(o);
  Orders.update(o.id,x=>{x.timedOut=[...(x.timedOut||[]),x.riderId];x.riderId=null;x.riderName=null;x.status=4;x.rstage=null});
  Orders.notify('rider','Order '+o.id+' timed out and was reassigned');Orders.notify('admin','Order '+o.id+' reassigned: rider idle')}});return hit}
});
/* ---- shop settlement (Stage 4): credit shop ledger after commission, only on delivery ---- */
Object.assign(Orders,{
 settle(o){const set=DB.get('settings').commission,by={};
  o.items.forEach(i=>{const a=i.price*i.q,c=a*(i.rest?(DB.get('settings').restaurantCommission||15):set[COMM[i.cat]])/100;by[i.shop]=by[i.shop]||{s:0,c:0};by[i.shop].s+=a;by[i.shop].c+=c});
  Object.entries(by).forEach(([sh,v])=>{const k='ledger_'+sh,l=DB.get(k,{sales:0,comm:0,bal:0,tx:[],bank:{}});
   l.sales+=v.s;l.comm+=v.c;l.bal+=v.s-v.c;l.tx.unshift({t:Date.now(),d:'Order '+o.id+' · sales '+Math.round(v.s)+', commission −'+v.c.toFixed(2),a:v.s-v.c});DB.set(k,l);
   const g=DB.get('ledger_instaa',{comm:0});g.comm+=v.c;DB.set('ledger_instaa',g)})},
 settleAll(){const a=Orders.all();let ch=0;a.forEach(o=>{if(o.status===7&&!o.settled&&!o.cancelled){Orders.settle(o);o.settled=true;ch=1}});if(ch)DB.set('orders',a)}});
['update','advance'].forEach(f=>{const g=Orders[f];Orders[f]=function(...a){const r=g.apply(this,a);Orders.settleAll();return r}});
/* ---- damaged-return helpers shared by shop & restaurant dashboards (Stage 7) ---- */
function retBlock(pid){const L=DB.get('returns',[]).filter(r=>r.items.some(i=>i.shop===pid));if(!L.length)return '';
 return `<div class="card"><b>↩️ Damaged returns</b>${L.map(r=>`<div class="rt"><span>${r.id} · order ${r.orderId}<br><small>${r.items.map(i=>i.n+' ×'+i.q).join(', ')} · ${r.status}</small></span>${r.status==='Collected'&&!r.shopVerified?`<button class="btn btn-green" style="padding:6px 10px" onclick="retVerify('${r.id}')">Verify return</button>`:r.shopVerified&&r.status==='Collected'?`<b>OTP ${r.otp}</b>`:'<span></span>'}</div>`).join('')}</div>`}
function retVerify(id){if(!confirm('Confirm the returned product has arrived and is verified?'))return;const a=DB.get('returns');a.find(x=>x.id===id).shopVerified=true;DB.set('returns',a);Orders.notify('rider','Shop verified return '+id+'. Collect the return OTP from the shop.');toast('Verified. Give this OTP to the rider.','ok');render()}
