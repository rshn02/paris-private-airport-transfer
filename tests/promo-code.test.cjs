// Customer promo code field: preview, refusals and booking payload.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const PROMO={success:true,code:'WELCOME10',type:'percent',value:10};
function fixture({lang='en',check={status:200,body:PROMO},booking={status:200,body:{success:true,booking_number:'TEST'}}}={}){
 const nodes=new Map(),posts=[],alerts=[];
 const values={name:'Test',email:'client@example.com','phone-full':'+447700900123',pickup:'CDG',destination:'Paris',date:'2027-12-01',time:'12:00',passengers:'2',child:'0',luggage:'1 bag',service:'cdg-paris',adminPromoType:'fixed'};
 const node=id=>{if(!nodes.has(id)){const c=new Set();nodes.set(id,{value:values[id]||'',textContent:'',innerHTML:'',hidden:false,disabled:false,style:{},classList:{add:x=>c.add(x),remove:x=>c.delete(x),toggle:(x,on)=>on?c.add(x):c.delete(x),contains:x=>c.has(x)},addEventListener(){},focus(){},scrollIntoView(){},querySelector:()=>null});}return nodes.get(id);};
 const context=vm.createContext({console:{log(){},warn(){},error(){}},AbortSignal,Date,URLSearchParams,setTimeout:()=>0,clearTimeout(){},alert:m=>alerts.push(m),
  document:{documentElement:{lang},getElementById:node,addEventListener(){},querySelector:()=>({value:'cash'}),querySelectorAll:()=>[]},
  window:{location:{pathname:'/reservation'},PPATEmailOperations:{headers:async()=>({}),complete(){}}},
  fetch:async(url,options)=>{posts.push({url,body:JSON.parse(options.body)});const r=url.endsWith('/promo/check')?check:booking;if(!r)throw Error('network');return{ok:r.status<300,status:r.status,json:async()=>r.body,text:async()=>JSON.stringify(r.body)};}});
 vm.runInContext(read('js/reservation-phone-v2.js'),context);
 const run=code=>vm.runInContext(code,context);
 run('validateForm=()=>true;setTripMode=()=>{};setAdminUi(false);');
 return{node,posts,alerts,run,bookings:()=>posts.filter(p=>p.url.endsWith('/api/bookings')),submit:()=>run('handleFormSubmit({preventDefault(){},target:{reset(){}}})')};
}
test('applied code updates the total, follows price changes and is sent without any amount',async()=>{
 const f=fixture();f.node('promoCode').value=' welcome10 ';assert.equal(await f.run('applyPromoCode()'),true);
 assert.equal(f.node('summaryTotal').textContent,'72€');assert.equal(f.node('summaryDiscountVal').textContent,'−8€');assert.match(f.node('summaryDiscountLabel').textContent,/WELCOME10/);assert.equal(f.node('promoCode').readOnly,true);
 f.node('passengers').value='4';f.run('autoSelectVehicle()');assert.equal(f.node('summaryTotal').textContent,'90€');
 await f.submit();const body=f.bookings()[0].body;assert.equal(body.promo_code,'WELCOME10');assert.equal(body.price,undefined);assert.equal(body.admin_override,undefined);assert.equal(f.run('state.promoCode'),null);
});
test('removing the code restores the fare',async()=>{
 const f=fixture();f.node('promoCode').value='WELCOME10';await f.run('applyPromoCode()');f.run('clearPromoCode()');assert.equal(f.node('summaryTotal').textContent,'80€');await f.submit();assert.equal(f.bookings()[0].body.promo_code,undefined);
});
test('a typed code is applied when booking without pressing Apply; a wrong one stops the booking',async()=>{
 const f=fixture();f.node('promoCode').value='WELCOME10';await f.submit();assert.equal(f.bookings()[0].body.promo_code,'WELCOME10');
 for(const check of [{status:400,body:{code:'PROMO_EXPIRED'}},{status:429,body:{}},null]){const g=fixture({check});g.node('promoCode').value='OLD';await g.submit();assert.equal(g.bookings().length,0);assert.ok(g.node('promoStatus').textContent);assert.equal(g.node('submitBtn').disabled,false);}
});
for(const [lang,text] of [['en',/already been used/],['es',/ya se ha utilizado/],['it',/già stato utilizzato/]])test('refusal at booking time removes the discount and explains why in '+lang,async()=>{
 const f=fixture({lang,booking:{status:409,body:{success:false,code:'PROMO_ALREADY_USED',message:'x'}}});f.node('promoCode').value='WELCOME10';await f.submit();
 assert.match(f.alerts[0],text);assert.match(f.node('promoStatus').textContent,text);assert.equal(f.node('summaryTotal').textContent,'80€');assert.equal(f.node('promoCode').readOnly,false);assert.equal(f.node('submitBtn').disabled,false);
});
test('administrators keep their own discount and never see the customer field',async()=>{
 const f=fixture();f.node('promoCode').value='WELCOME10';await f.run('applyPromoCode()');f.run('setAdminUi(true)');
 assert.equal(f.node('promoField').hidden,true);assert.equal(f.run('state.promoCode'),null);assert.equal(f.run('state.promoAmount'),0);assert.equal(f.node('promoCode').value,'');
});
test('changed bookings show the promo discount once',()=>{
 const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,style:{},options:[],add(){},classList:{add(){},remove(){},toggle(){}},addEventListener(){},scrollIntoView(){}});return nodes.get(id);};
 const c=vm.createContext({console,Option:function(){},document:{documentElement:{lang:'en'},getElementById:node,querySelector:()=>null,addEventListener(){}},window:{}});
 vm.runInContext(read('js/pricing.js'),c);vm.runInContext(read('js/manage-booking.js'),c);
 c.booking={booking_number:'T',service_type:'cdg-paris',trip_type:'one_way',booking_time:'12:00',vehicle_type:'Premium Sedan',passengers:2,children:0,luggage:1,price:72,original_price:80,discount_amount:8,has_agreed_total:false,promo:{type:'percent',value:10}};
 vm.runInContext('currentBooking=booking;renderBooking(booking);fillModifyForm(booking);updateManagePriceSummary();',c);
 assert.equal(node('manageSummaryTotal').textContent,'72€');assert.equal(node('manageSummaryDiscount').textContent,'−8€');
 node('modPassengers').value='4';vm.runInContext('updateManagePriceSummary()',c);assert.equal(node('manageSummaryTotal').textContent,'90€');assert.equal(node('manageSummaryDiscount').textContent,'−10€');
 // Administrator discount: same euros on the new fare, never on an agreed total.
 c.booking={...c.booking,promo:undefined,passengers:4,price:80,original_price:100,discount_amount:20};
 vm.runInContext('currentBooking=booking;renderBooking(booking);fillModifyForm(booking);updateManagePriceSummary();',c);
 assert.equal(node('manageSummaryTotal').textContent,'80€');assert.equal(node('manageSummaryDiscount').textContent,'−20€');assert.match(node('bookingDetails').innerHTML,/Discount<\/span>−20€/);
 node('modPassengers').value='7';vm.runInContext('updateManagePriceSummary()',c);assert.equal(node('manageSummaryTotal').textContent,'100€');assert.equal(node('manageSummaryDiscount').textContent,'−20€');
 c.booking={...c.booking,has_agreed_total:true};vm.runInContext('currentBooking=booking;renderBooking(booking);updateManagePriceSummary();',c);
 assert.equal(node('manageSummaryTotal').textContent,'80€');assert.doesNotMatch(node('bookingDetails').innerHTML,/Discount<\/span>/);
});
test('every language has the field and the admin page stays private',()=>{
 for(const file of ['reservation.html','es/reserva.html','it/prenotazione.html'])for(const id of ['promoField','promoCode','promoApplyBtn','promoRemoveBtn','promoStatus'])assert.equal(read(file).split(`id="${id}"`).length,2,file+id);
 assert.match(read('admin-promo.html'),/noindex, nofollow/);assert.doesNotMatch(read('sitemap.xml')+read('robots.txt')+read('llms.txt'),/admin-promo/);
});
