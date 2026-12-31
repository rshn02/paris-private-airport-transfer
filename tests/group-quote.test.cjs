// Online limits, quote-only groups and free administrator entry.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function fixture({script='js/reservation-phone-v2.js',session=null,authorized=true,networkError=false,delay,bookingFailure=false}={}){
 const nodes=new Map(),requests=[],alerts=[],analytics=[],timers=new Map();let callback,clock=0;
 const values={name:'Test Customer',email:'client@example.com','phone-full':'+447700900123',pickup:'CDG',destination:'Paris',date:'2026-12-01',time:'12:00',passengers:'2',child:'0',luggage:'1 bag','baby-seat-input':'0','child-seat-input':'0',service:'cdg-paris',adminPromoType:'fixed'};
 function node(id){if(!nodes.has(id)){const classes=new Set();nodes.set(id,{value:values[id]||'',textContent:'',innerHTML:'',hidden:id==='adminPanel',disabled:false,style:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),toggle:(x,on)=>on?classes.add(x):classes.delete(x),contains:x=>classes.has(x)},addEventListener(){},focus(){},scrollIntoView(){},querySelector(){return null;}});}return nodes.get(id);}
 const auth={getSession:async()=>({data:{session}}),onAuthStateChange:fn=>{callback=fn;return{data:{subscription:{unsubscribe(){}}}};},signOut:async()=>{session=null;callback?.('SIGNED_OUT',null);return{};}};
 const context=vm.createContext({console:{log(){},warn(){},error(){}},AbortSignal,Date,URLSearchParams,
  setTimeout:(fn,ms)=>{timers.set(++clock,{fn,ms});return clock;},clearTimeout:id=>timers.delete(id),
  document:{documentElement:{lang:"en"},getElementById:node,addEventListener(){},querySelector:()=>({value:'cash'}),querySelectorAll:()=>[]},
  window:{ppatSupabase:{auth},location:{pathname:'/reservation'},PPATEmailOperations:{headers:async()=>({}),complete(){}},PPATMarketing:{getAttribution:()=>({source:'test'}),trackEvent:(name)=>{analytics.push(name);return true;}}},
  alert:msg=>alerts.push(msg),fetch:async(url,options)=>{
   requests.push({url,options});if(url.endsWith('/session')){if(delay)await delay;if(networkError)throw Error('private transport data');return{ok:authorized};}
   return{ok:!bookingFailure,text:async()=>JSON.stringify({success:!bookingFailure,booking_number:'TEST'})};
  }});
 vm.runInContext(fs.readFileSync(path.join(root,script),'utf8'),context);
 const evaluate=code=>vm.runInContext(code,context);
 return{node,requests,alerts,analytics,auth,evaluate,timers,async initialize(){evaluate('initializeAdminSession()');await evaluate('adminInitialization');},event(event,value){session=value;callback(event,value);},submit:()=>evaluate("handleFormSubmit({preventDefault(){},target:{reset(){}}})")};
}
const choices=['No bags','1 bag','2 bags','3 bags','4 bags','5+ bags','6','7','8','more-than-8'];
const adminSession=()=>({user:{id:'admin-id'},access_token:'synthetic-admin-token',expires_at:Math.floor(Date.now()/1000)+3600});
const posts=f=>f.requests.filter(r=>r.options.method==='POST');
const hiddenInputs=f=>['adminPassengers','adminChildren','adminLuggage'].forEach(id=>{f.node(id).hidden=true;});
function choose(f,adults,children,bags){f.node('passengers').value=String(adults);f.node('child').value=String(children);f.node('luggage').value=choices[bags];f.evaluate('autoSelectVehicle()');}
function type(f,adults,children,bags){for(const [id,v] of [['adminPassengers',adults],['adminChildren',children],['adminLuggage',bags]]){f.node(id).value=String(v);f.evaluate(`syncAdminQuantity('${id}')`);}}

for(const script of ['js/reservation-phone-v2.js','js/reservation.js']){
 for(const [adults,children,bags,price] of [[6,0,6,110],[6,0,8,110],[7,0,7,120],[8,0,7,130],[5,3,7,130]])test(`${script}: ${adults}+${children} passengers / ${bags} suitcases book online at the grid price`,async()=>{
  const f=fixture({script});await f.initialize();f.evaluate('validateForm=()=>true;setTripMode=()=>{};');choose(f,adults,children,bags);
  for(const id of ['passengerContactHint','luggageContactHint','quotePanel'])assert.equal(f.node(id).hidden,true);
  for(const id of ['priceSummary','submitBtn','bookingFinalSteps'])assert.equal(f.node(id).hidden,false);
  assert.equal(f.node('summaryTotal').textContent,price+'€');
  await f.submit();assert.equal(posts(f).length,1);const body=JSON.parse(posts(f)[0].options.body);assert.equal(body.passengers+body.children,adults+children);assert.equal(body.luggage,bags);assert.equal(body.admin_override,undefined);
 });
 for(const [adults,children,bags,message] of [[7,0,8,/7 or 8 passengers with 8 or more/],[8,0,8,/7 or 8 passengers with 8 or more/],[6,2,8,/7 or 8 passengers with 8 or more/],[7,0,9,/7 or 8 passengers with 8 or more/],[9,0,1,/several vehicles/],[16,0,8,/several vehicles/],[8,8,0,/several vehicles/],[2,0,9,/more than 8 large suitcases/]])test(`${script}: ${adults}+${children} passengers / ${bags>8?'more than 8':bags} suitcases are quote-only`,async()=>{
  const f=fixture({script});await f.initialize();f.evaluate('validateForm=()=>true;setTripMode=()=>{};');choose(f,adults,children,bags);
  for(const id of ['priceSummary','submitBtn','bookingFinalSteps'])assert.equal(f.node(id).hidden,true);
  assert.equal(f.node('submitBtn').disabled,true);assert.equal(f.node('quotePanel').hidden,false);assert.match(f.node('quotePanelText').textContent,message);
  for(const id of ['summaryBaseVal','summaryTotal'])assert.doesNotMatch(f.node(id).textContent,/\d/);
  await f.submit();assert.equal(posts(f).length,0);
  const url=new URL(f.node('quoteWhatsApp').href);assert.equal(url.origin+url.pathname,'https://wa.me/33767737309');
  const text=url.searchParams.get('text');assert.match(text,/CDG → Paris/);assert.match(text,/2026-12-01 12:00/);assert.ok(text.includes('Passengers: '+(adults+children)));assert.ok(text.includes('Large suitcases: '+(bags>8?'more than 8':bags)));
  for(const secret of ['Test Customer','client@example.com','447700900123'])assert.ok(!text.includes(secret));
 });
 test(script+': admin types 20 passengers, 12 suitcases and a manual price',async()=>{
  const f=fixture({script,session:adminSession()});hiddenInputs(f);await f.initialize();f.evaluate('validateForm=()=>true;setTripMode=()=>{};');
  for(const [input,select] of [['adminPassengers','passengers'],['adminChildren','child'],['adminLuggage','luggage']]){assert.equal(f.node(input).hidden,false);assert.equal(f.node(select).hidden,true);}
  assert.equal(f.node('adminPassengers').value,'2');assert.equal(f.node('adminLuggage').value,'1');
  type(f,20,0,12);assert.equal(f.node('quotePanel').hidden,true);assert.equal(f.node('submitBtn').disabled,false);assert.equal(f.node('summaryTotal').textContent,'Custom price required');assert.match(f.node('adminCalculatedPrice').textContent,/No automatic fare/);
  await f.submit();assert.equal(posts(f).length,0,'a large group needs a manual price');
  f.node('adminCustomPrice').value='900';f.evaluate('syncAdminPrice()');assert.equal(f.node('summaryTotal').textContent,'900€');
  await f.submit();assert.equal(posts(f).length,1);const post=posts(f)[0],body=JSON.parse(post.options.body);
  assert.ok(post.url.endsWith('/api/bookings/admin'));assert.equal(post.options.headers.Authorization,'Bearer synthetic-admin-token');
  assert.equal(body.passengers,20);assert.equal(body.luggage,12);assert.equal(body.admin_override.custom_price,900);assert.equal(body.vehicle_type,'Luxury Van 7 seats');
 });
 test(script+': indicative grid fare stays visible to the admin when it exists',async()=>{
  const f=fixture({script,session:adminSession()});hiddenInputs(f);await f.initialize();type(f,10,2,12);assert.equal(f.node('adminCalculatedPrice').textContent,'220€');assert.equal(f.node('summaryTotal').textContent,'Custom price required');
 });
 for(const bad of ['1.5','-3','abc','2e1'])test(script+': admin quantity '+bad+' is refused',async()=>{
  for(const id of ['adminPassengers','adminLuggage']){const f=fixture({script,session:adminSession()});hiddenInputs(f);await f.initialize();f.evaluate('validateForm=()=>true;');f.evaluate('state.customPrice=900');f.node(id).value=bad;f.evaluate(`syncAdminQuantity('${id}')`);await f.submit();assert.equal(posts(f).length,0,id);}
 });
 test(script+': emptied admin field never reuses the previous quantity',async()=>{
  const f=fixture({script,session:adminSession()});hiddenInputs(f);await f.initialize();f.evaluate('validateForm=()=>true;');f.node('adminPassengers').value='';f.evaluate("syncAdminQuantity('adminPassengers')");await f.submit();assert.equal(posts(f).length,0);
 });
 test(script+': a customer never sends a manual price or free quantities',async()=>{
  const f=fixture({script});hiddenInputs(f);await f.initialize();f.evaluate('validateForm=()=>true;setTripMode=()=>{};');
  f.node('adminCustomPrice').value='1';f.node('adminPassengers').value='20';f.node('adminLuggage').value='12';
  f.evaluate("applyAdminPrice();syncAdminPrice();syncAdminQuantity('adminPassengers');autoSelectVehicle();");
  assert.equal(f.evaluate('state.customPrice'),null);assert.equal(f.evaluate('reservationCapacity().total'),2);
  await f.submit();const post=posts(f)[0],body=JSON.parse(post.options.body);assert.ok(post.url.endsWith('/api/bookings'));assert.equal(body.admin_override,undefined);assert.equal(body.passengers,2);assert.equal(body.luggage,1);
 });
 test(script+': signing out restores the customer block at once',async()=>{
  const f=fixture({script,session:adminSession()});hiddenInputs(f);await f.initialize();f.evaluate('validateForm=()=>true;');type(f,9,0,2);assert.equal(f.node('submitBtn').disabled,false);
  await f.evaluate('toggleAdminMode()');assert.equal(f.node('adminPassengers').value,'');assert.equal(f.node('adminPassengers').hidden,true);assert.equal(f.node('passengers').hidden,false);assert.equal(f.node('submitBtn').disabled,true);assert.equal(f.node('quotePanel').hidden,false);
  await f.submit();assert.equal(posts(f).length,0);
 });
}

const forms=[['reservation.html','/contact'],['es/reserva.html','/es/contacto'],['it/prenotazione.html','/it/contatti']];
test('the three forms offer 16 passengers, both quote buttons and hidden admin quantities',()=>{
 for(const [file,contact] of forms){const html=read(file);
  const values=id=>[...html.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`))[1].matchAll(/value="([^"]*)"/g)].map(m=>m[1]);
  assert.deepEqual(values('passengers'),['',...Array.from({length:16},(_,i)=>String(i+1))],file);assert.equal(values('calc-passengers').at(-1),'16');assert.equal(values('child').at(-1),'15');
  for(const id of ['adminPassengers','adminChildren','adminLuggage'])assert.match(html,new RegExp(`<input type="number" id="${id}"[^>]* hidden />`));
  for(const id of ['passengerContactHint','luggageContactHint','quotePanel']){const block=html.slice(html.indexOf(`id="${id}"`)).split(/<\/div>\s*<\/div>/)[0];assert.match(block,/quote-whatsapp/);assert.ok(block.includes(`class="quote-contact" href="${contact}"`),file+' '+id);}
 }
});
test('every quote message of both scripts is translated in Spanish and Italian',()=>{
 for(const [script,name,helper] of [['js/reservation-phone-v2.js','RES_TEXT','resT'],['js/manage-booking.js','MANAGE_TEXT','mbT']]){
  const source=read(script),c=vm.createContext({});vm.runInContext(source.match(new RegExp(`const ${name} = \\{[\\s\\S]*?\\n\\};`))[0].replace('const ','var '),c);
  const used=[...source.matchAll(new RegExp(`\\b${helper}\\((['"])(.+?)\\1[,)]`,'g'))].map(m=>m[2]);assert.ok(used.length>15);
  for(const key of used)for(const lang of ['es','it'])assert.ok(c[name][lang][key],`${script} ${lang}: ${key}`);
 }
});
test('public pages no longer promise two vehicles and state both quote cases',()=>{
 const pages=require('../scripts/public-files.json').files.filter(f=>f.endsWith('.html'));
 for(const file of pages)assert.doesNotMatch(read(file),/two vehicles|dos veh[ií]culos|due veicoli/i,file);
 for(const [file,several,quote] of [['cdg-to-paris.html',/Larger groups travel in several vehicles, on quote/,/with 7 large suitcases or fewer; beyond that, on quote/g],['es/traslado-aeropuerto-cdg-paris.html',/Los grupos más grandes viajan en varios vehículos, con presupuesto/,/con 7 maletas grandes o menos; a partir de ahí, con presupuesto/g],['it/transfer-aeroporto-cdg-parigi.html',/I gruppi più numerosi viaggiano in più veicoli, su preventivo/,/con 7 valigie grandi o meno; oltre, su preventivo/g]]){
  const html=read(file);assert.match(html,several);assert.ok(html.match(quote).length>=4,file+' table notes, visible FAQ and JSON-LD');
 }
});

function manage(booking){
 const nodes=new Map(),requests=[];
 const node=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',innerHTML:'',hidden:false,style:{},options:[],add(o){this.options.push(o);},classList:{add(){},remove(){},toggle(){}},addEventListener(){},focus(){},scrollIntoView(){}});return nodes.get(id);};
 const c=vm.createContext({console,Option:function(text,value){this.text=text;this.value=value;},document:{documentElement:{lang:'en'},getElementById:node,querySelector:()=>null,addEventListener(){}},window:{PPATEmailOperations:{headers:async()=>({}),complete(){}}},
  fetch:async(url,options)=>{requests.push(JSON.parse(options.body));return{ok:true,json:async()=>({success:true,booking})};}});
 vm.runInContext(read('js/pricing.js'),c);vm.runInContext(read('js/manage-booking.js'),c);c.booking=booking;vm.runInContext('currentBooking=booking;renderBooking(booking);fillModifyForm(booking);updateManagePriceSummary();',c);
 return{node,requests,change(id,v){node(id).value=v;vm.runInContext('autoSelectManageVehicle();updateManagePriceSummary();',c);},save:()=>vm.runInContext('saveModification({preventDefault(){}})',c)};
}
const stored={booking_number:'TEST',customer_email:'client@example.com',service_type:'cdg-paris',trip_type:'one_way',booking_date:'2027-12-01',booking_time:'23:00',vehicle_type:'Luxury Van 7 seats',children:0,status:'confirmed'};
test('manage-booking shows and keeps the quantities and price agreed with the admin',async()=>{
 const m=manage({...stored,passengers:20,luggage:12,price:900,original_price:120,night_surcharge:10,has_agreed_total:true});
 assert.match(m.node('bookingDetails').innerHTML,/20 adult\(s\)/);assert.match(m.node('bookingDetails').innerHTML,/<span>Suitcases<\/span>12/);assert.match(m.node('bookingDetails').innerHTML,/900/);assert.doesNotMatch(m.node('bookingDetails').innerHTML,/Private van \(families and groups\)/);
 assert.equal(String(m.node('modPassengers').value),'20');assert.equal(String(m.node('modLuggage').value),'12');
 for(const id of ['manageSummaryBase','manageSummaryTotal'])assert.match(m.node(id).textContent,/900/);assert.equal(m.node('manageSummaryNightRow').style.display,'none');
 await m.save();assert.equal(m.requests.length,1);assert.equal(m.requests[0].passengers,20);assert.equal(m.requests[0].luggage,12);assert.equal(m.requests[0].price,undefined);
 m.change('modPassengers','21');assert.equal(m.node('manageSummaryTotal').textContent,'Contact us');await m.save();assert.equal(m.requests.length,1);
});
test('manage-booking blocks a change to 7–8 passengers with 8 suitcases but keeps earlier 8/8 bookings editable',async()=>{
 const change=manage({...stored,passengers:8,luggage:7,price:140,original_price:130});change.change('modLuggage','8');assert.equal(change.node('manageSummaryTotal').textContent,'Contact us');await change.save();assert.equal(change.requests.length,0);
 const earlier=manage({...stored,passengers:8,luggage:8,price:140,original_price:130,has_agreed_total:false});assert.match(earlier.node('manageSummaryTotal').textContent,/140/);await earlier.save();assert.equal(earlier.requests.length,1);
});
