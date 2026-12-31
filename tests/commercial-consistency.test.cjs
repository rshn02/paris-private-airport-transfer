const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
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

for (const script of ['js/reservation-phone-v2.js','js/reservation.js']) {
 test(script+': eight passengers accepted, nine directed to contact, sedan retained',()=>{
  const f=fixture({script}); f.evaluate('updatePriceSummary=()=>{};');
  for(const [adults,children,expected] of [[1,0,'Premium Sedan'],[2,0,'Premium Sedan'],[7,1,'Luxury Van 7 seats'],[8,0,'Luxury Van 7 seats'],[8,1,''],[8,8,'']]){
   f.node('passengers').value=String(adults);f.node('child').value=String(children);f.evaluate('autoSelectVehicle()');
   assert.equal(f.node('vehicle-type').value,expected);
   assert.equal(f.evaluate('validatePassengerCapacity()'),adults+children<=8);
   if(adults+children>8){assert.equal(f.node('passengerContactHint').hidden,false);assert.equal(f.node('submitBtn').disabled,true);}
  }
  f.node('passengers').value='3';f.node('child').value='0';f.node('vehicle-type').value='Premium Sedan';
  assert.equal(f.evaluate('validatePassengerCapacity()'),false);
 });
}
test('capacity guard blocks a nine-person payload even if ordinary validation is bypassed',async()=>{
 const f=fixture();await f.initialize();f.evaluate('validateForm=()=>true;');
 f.node('passengers').value='8';f.node('child').value='1';await f.submit();
 assert.equal(f.requests.filter(r=>r.options.method==='POST').length,0);
 assert.equal(f.node('submitBtn').disabled,true);
});
test('eight-person payload preserves vehicle identifier, luggage and free-seat counts',async()=>{
 const f=fixture();await f.initialize();f.evaluate('validateForm=()=>true;setTripMode=()=>{};');
 f.node('passengers').value='6';f.node('child').value='2';f.node('vehicle-type').value='Luxury Van 7 seats';
 f.node('luggage').value='5+ bags';f.node('baby-seat-input').value='1';f.node('child-seat-input').value='1';await f.submit();
 const body=JSON.parse(f.requests.find(r=>r.options.method==='POST').options.body);
 assert.equal(body.passengers+body.children,8);assert.equal(body.vehicle_type,'Luxury Van 7 seats');
 assert.equal(body.luggage,5);assert.equal(body.baby_seats,1);assert.equal(body.child_seats,1);
});
test('free-seat policy, van seating and luggage caveat remain visible',()=>{
 for(const file of ['index.html','flotte.html','reservation.html','manage-booking.html','pages/cgv.html','cdg-to-paris.html','cdg-to-disneyland.html','orly-to-disneyland.html','beauvais-to-disneyland.html','paris-to-disneyland.html','beauvais-to-paris.html','disneyland-transfer.html']){
  assert.match(fs.readFileSync(path.join(root,file),'utf8'),file==='index.html' ? /Free baby and child seats on request/ : /Baby seats and child seats are available free of charge upon request/);
 }
 for(const file of ['reservation.html','manage-booking.html'])assert.match(fs.readFileSync(path.join(root,file),'utf8'),/value="Luxury Van 7 seats">\s*Private Van \(families and groups\)/);
 const fleet=fs.readFileSync(path.join(root,'flotte.html'),'utf8');assert.match(fleet,/8 large suitcases/);assert.match(fleet,/depends on passenger numbers and child-seat configuration/);
});
test('fare tables and surcharges match the pre-batch fixture; seats add no charge',()=>{
 const expected=require('./fixtures/phase2a-pricing-baseline.json');
 for(const script of ['js/pricing.js','js/reservation-phone-v2.js','js/reservation.js']){
  const f=fixture({script});const actual=JSON.parse(f.evaluate('JSON.stringify({PRICING,NIGHT_SURCHARGE})'));
  assert.deepEqual(actual,expected[script]);
 }
 const f=fixture({script:'js/pricing.js'});
 assert.equal(f.evaluate("calculatePrice({service:'cdg-paris',passengers:7,children:1,time:'12:00',baby_seats:1,child_seats:2}).total"),130);
 assert.equal(f.evaluate("calculatePrice({service:'cdg-paris',passengers:8,trip_type:'round_trip',time:'23:00',return_time:'05:00'}).total"),280);
});
test('CDG to Paris page: displayed fares equal the pricing engine, both directions, 1-8 passengers',()=>{
 const page=fs.readFileSync(path.join(root,'cdg-to-paris.html'),'utf8');
 const f=fixture({script:'js/pricing.js'});
 const shown=new Map();
 const table=page.match(/cdg-paris-price-table[\s\S]*?<\/table>/)[0];
 for(const m of table.matchAll(/<th scope="row">([\d–]+)<\/th>[\s\S]*?cdg-paris-price">€(\d+)</g)){
  const [lo,hi]=m[1].split('–').map(Number);for(let n=lo;n<=(hi||lo);n++)shown.set(n,Number(m[2]));
 }
 assert.deepEqual([...shown.keys()],[1,2,3,4,5,6,7,8]);
 for(const [n,price] of shown){
  assert.equal(f.evaluate(`calculatePrice({service:'cdg-paris',passengers:${n},children:0,time:'12:00'}).total`),price,'pax '+n);
 }
 const compare=page.match(/cdg-paris-compare-table[\s\S]*?<\/table>/)[0];
 for(const n of ['7','8'])assert.match(compare,new RegExp('<th scope="row">'+n+'</th>'));
 for(const [n,price] of shown)assert.ok(compare.includes('€'+price),'comparison lacks €'+price);
 assert.match(page,/\+€10 for pickups from 22:00 to 05:59/);
 assert.match(page,/\+€5 for 1–2 passengers travelling with 4 to 8 suitcases/);
 assert.match(page,/The same fares and supplements apply from Paris to CDG/);
 assert.equal(f.evaluate("calculatePrice({service:'cdg-paris',passengers:2,children:0,time:'23:00'}).total"),90);
});
test('CDG to Paris page: only verified commercial claims',()=>{
 const page=fs.readFileSync(path.join(root,'cdg-to-paris.html'),'utf8');
 assert.doesNotMatch(page,/flight[\s-]*(track|monitor)|tracking|monitoring/i);
 assert.doesNotMatch(page,/Luxury Van|Premium Sedan|assists with your luggage|Terminals? [123]/);
 assert.match(page,/Please provide your flight number when booking so we can prepare your pickup\./);
 assert.match(page,/Meet &amp; Greet is included in your fare/);
 assert.match(page,/Mercedes V-Class/);
 assert.match(page,/24\/7 Service/);
 assert.match(page,/up to 8 large suitcases, excluding hand luggage/);
 assert.match(page,/You pay your chauffeur by cash or card/);
 assert.match(page,/Your booking request is not final until you confirm it/);
 assert.doesNotMatch(page,/cancel|refund|AggregateRating|"Review"/i);
 assert.equal((page.match(/href="\/reservation\?route=cdg-paris"/g)||[]).length,4);
 const h1=page.match(/<h1>(.*?)<\/h1>/)[1];assert.equal(h1,'Private Transfer from CDG Airport to Paris');
 assert.match(page,/rel="canonical"\s+href="https:\/\/www\.parisprivateairporttransfer\.com\/cdg-to-paris"/);
 const cgv=fs.readFileSync(path.join(root,'pages/cgv.html'),'utf8');
 assert.match(cgv,/Meet &amp; Greet is included in the fare and is not charged separately/);
 assert.doesNotMatch(cgv,/meet-and-greet, etc\./);
});

test('public pages and scripts never present eight passengers as a maximum',()=>{
 const files=require('../scripts/public-files.json').files.filter(f=>/\.(html|js|txt)$/.test(f)&&!f.includes('libphonenumber'));
 const limit=/(?:van )?(?:for )?up to 8 (?:passengers|people)|\b[13]–8 (?:passengers|pasajeros|passeggeri)|more than 8 (?:passengers|travel)|hasta 8 (?:pasajeros|personas)|más de 8 (?:pasajeros|personas|viajan)|fino a 8 (?:passeggeri|persone)|più di 8 (?:passeggeri|persone)|van for up to 8\./i;
 for(const file of files){
  const text=fs.readFileSync(path.join(root,file),'utf8').replace(/^\s*\/\/.*$/gm,'').replace(/\s+/g,' ');
  assert.equal(text.match(limit)?.[0],undefined,file);
 }
});
