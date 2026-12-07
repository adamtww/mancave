/* ---------------- Report for agent ----------------
   One form with everything a leasing agent needs to find the right building. Fields the plan can answer are
   filled in for you (marked "From plan") and can be changed; fields only you can answer are highlighted until
   they're filled. Saved with the plan as P.ag:
     v: {key: your wording, where it differs from the plan}   rows: {key: 'must' | 'nice' | ''}
     use: {key: true/false} for the Use tick boxes            loc: {label, lat, lng, r} the search area
     move, term, rent, lease, park, hours, notes
   The area map is drawn here from files shipped with the app (geo/), so searching and the map send nothing anywhere. */
function AG(){var a=P.ag||(P.ag={});a.rows=a.rows||{};a.v=a.v||{};a.use=a.use||{};['roll','layout','slab','heavy','drain','cut','flok','rest','water','hot','gas','exhaust'].forEach(function(k){if(a.v[k]!=null){delete a.v[k];if(a.vb)delete a.vb[k]}});return a}
function agShort(n){return String(n||'').replace(/ —.*| \(.*\)/,'')}
function agList(a,max){a=a.filter(function(v,i){return a.indexOf(v)===i});return a.length>max?a.slice(0,max).join(', ')+' and '+(a.length-max)+' more':a.join(', ')}
var AGI={qs:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',space:'<rect x="4" y="4" width="16" height="16" rx="2"/>',power:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',access:'<path d="M3 21V5h18v16"/><path d="M3 9h18M3 13h18M3 17h18"/>',
 util:'<path d="M12 2.7s6 6.3 6 11.3a6 6 0 0 1-12 0c0-5 6-11.3 6-11.3z"/>',floor:'<path d="M3 17h18M3 21h18M6 13l6-9 6 9"/>',where:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 money:'<path d="M12 3v18M17 7.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.8 5 3.4 5 1.6 5 3.6-2.2 3-5 3-5-1.1-5-3"/>',use:'<path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z"/>',note:'<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'};

// what the plan says, field by field
function agPlan(){var f=function(n){return Math.round(n).toLocaleString()},L=P.items.map(function(it){return defOf(it)}).filter(Boolean),fl=L.filter(function(c){return !c.ceiling}),
  nm=function(re,src){return (src||L).filter(function(c){return re.test(c.n)})},has=function(t){return L.filter(function(c){return hasTag(c,t)})},o={};
 var sq=P.room.w*P.room.d,ht=0,why='';fl.forEach(function(c){var n=needs(c),v=Math.max(topOf(c),n.ceil||0);if(v>ht){ht=v;why=c.n}});
 o.size={val:f(sq)+' sq ft',src:'The plan is '+f(sq)+' sq ft. Give a range so the agent has room to look.'};
 if(ht)o.height={val:Math.max(10,Math.ceil(ht+1))+' ft or more',src:'Set by the '+agShort(why).toLowerCase(),low:Math.round(ht*10)/10,lowN:agShort(why)};
 var RMS=RM(),ra=RMS.reduce(function(s2,r){return s2+r.w*r.d},0),rn=RMS.map(function(r){return (r.n||'').trim()}).filter(function(n){return n&&!/^room(\s*\d+)?$/i.test(n)}).map(function(n){return n.toLowerCase()});
 o.layout=RMS.length?{val:f(ra)+' sq ft office ('+Math.round(ra/sq*100)+'%), '+f(Math.max(0,sq-ra))+' sq ft warehouse',src:'Built-out rooms in the plan'+(rn.length?': '+agList(rn,5):''),ra:ra,sq:sq,n:RMS.length,names:RMS.map(function(r){return (r.n||'').trim()}).filter(function(n){return n&&!/^room(\s*\d+)?$/i.test(n)})}:{val:'All open warehouse, no office',src:'No rooms in the plan',ra:0,sq:sq,n:0,names:[]};
 if(EW().length)o.windows={val:'Some natural light',src:EW().length+' window'+(EW().length>1?'s':'')+' in the plan'};
 var sv=P.pw&&P.pw.circ&&P.pw.circ.length?svcCalc():null,W=0,three=false,hv=false,big=[],three3=[];L.forEach(function(c){if(!c.p)return;W+=+c.p[1]||0;if(pspec(c).ph===3){three=true;three3.push(agShort(c.n))}if(c.p[0]>=208&&(c.p[3]||(+c.p[1]||0)>=2000))big.push(agShort(c.n));if(c.p[0]>=440)hv=true});
 var svc=sv?sv.svc:(SVC.filter(function(v){return v>=W*1.25/240})[0]||Math.ceil(W*1.25/240/100)*100);
 var pvs=hv?[480]:three?[208,240]:[240,208];if(W)o.service={val:'About '+agSvcTxt(svc,three||hv?3:1,pvs),src:(Math.round(W/100)/10)+' kW of equipment, with 25% headroom',amp:svc,ph:three||hv?3:1,vs:pvs,gear:big};
 o.ph3={val:three?'Needed':'Not needed',src:three?agList(three3,3)+' run on it':''};
 if(big.length)o.bigload={val:agList(big,4),src:'Each needs its own 240 V circuit'};
 var rolls=ED().filter(function(d){return d.k==='roll'}),veh=fl.filter(function(c){return /parking bay|motorcycle|car lift|post .*lift|scissor lift|\bboat\b|\btrailer\b/i.test(c.n)||/\bRV\b/.test(c.n)}),
  big1=rolls.slice().sort(function(a,b){return b.len*eH(b)-a.len*eH(a)})[0];
 var WALL={n:'North wall',s:'South wall',e:'East wall',w:'West wall'},NUM=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'],
  dl=rolls.map(function(d){return {w:+fmt(d.len),h:+fmt(eH(d)),wall:WALL[d.s]||''}}).sort(function(a,b){return b.w*b.h-a.w*a.h}),sz=function(d){return d.w+' × '+d.h+' ft'};
 o.roll=dl.length?{val:(NUM[dl.length]||dl.length)+' grade-level (drive-in) roll-up door'+(dl.length>1?'s':'')+(dl.length===1?', at least '+sz(dl[0]):': '+agList(dl.map(sz),9)),src:veh.length?'Vehicles inside need to drive in':'',doors:dl}:
  {val:'None in the plan',src:veh.length?'Your plan has vehicles inside. Add a roll-up door in Build so the agent knows what size.':'Add one in Build if anything needs to drive in.',doors:[]};
 if(veh.length)o.veh={val:agList(veh.map(function(c){return c.n.replace(/^Parking bay — /,'').replace(/ \(.*\)/,'')}),4),src:'In the plan'};
 var wc=nm(/toilet|urinal/i,fl),sh=nm(/shower|tub/i,fl),wet=fl.filter(function(c){return needs(c).water&&!/toilet|urinal|shower|tub|sink —|vanity|pedestal sink|bidet/i.test(c.n)}),
  gas=L.filter(function(c){return /\bgas\b|propane/i.test(c.n)&&!/shield|cylinder|bottle|compressed|gas cage/i.test(c.n)}),
  exh=L.filter(function(c){return hasTag(c,'weld')||hasTag(c,'duct')||hasTag(c,'fume')||/spray booth|type i hood|kiln|dust collector/i.test(c.n)});
 // restrooms: each room with a toilet is one; a toilet out on the open floor is one of its own
 var inR=function(it){var c=defOf(it),dm=dims(it),cx=it.x+dm.w/2,cy=it.y+dm.d/2;return RM().filter(function(r){return cx>=r.x&&cx<=r.x+r.w&&cy>=r.y&&cy<=r.y+r.d})[0]||null},RR={},loose=[];
 P.items.forEach(function(it){var c=defOf(it);if(!c||c.ceiling)return;var isT=/toilet|urinal/i.test(c.n),isS=/shower|bathtub|\btub\b/i.test(c.n)&&!/hot tub/i.test(c.n);if(!isT&&!isS)return;var r=inR(it);
  if(r){var e=RR[r.id]||(RR[r.id]={n:r.n||'Room',t:0,s:0});if(isT)e.t++;if(isS)e.s++}else loose.push({n:'Open floor',t:isT?1:0,s:isS?1:0})});
 RM().forEach(function(r){if(/bath|rest|wash ?room|\bwc\b|toilet/i.test(r.n||'')&&!RR[r.id])RR[r.id]={n:r.n,t:1,s:0,empty:1}});
 var rr=Object.keys(RR).map(function(k){return RR[k]}).concat(loose.filter(function(x){return x.t})),nr=rr.filter(function(x){return x.t}).length,ns=rr.filter(function(x){return x.s}).length+loose.filter(function(x){return x.s&&!x.t}).length;
 o.rest=nr?{val:nr+' restroom'+(nr>1?'s':'')+(ns?', '+(nr===1?'with a shower':ns+' with a shower'):''),src:rr.filter(function(x){return x.t}).map(function(x){return x.n+(x.empty?'':' ('+(x.t>1?x.t+' toilets':'toilet')+(x.s?', shower':'')+')')}).join(', ')}:
  {val:'None in the plan',src:'Most buildings come with at least one. Add a toilet in Build if you need a certain number.'};
 o.water=wet.length?{val:(wet.length===1?'One fixture':'About '+wet.length+' fixtures')+' out in the warehouse',src:agList(wet.map(function(c){return agShort(c.n)}),4)+'. Not just the restrooms.',n:wet.length}:{val:'Restrooms only',src:'Nothing else in the plan needs water'};
 var hotw=nm(/shower|bathtub|dishwasher|three.compartment|3.compartment|type i hood|fryer/i,fl).filter(function(c){return !/hot tub/i.test(c.n)});
 if(hotw.length)o.hot={val:'A bigger water heater',src:'For the '+agList(hotw.map(function(c){return agShort(c.n).toLowerCase()}),3)};
 o.gas=gas.length?{val:'Gas service at the building',src:'For the '+agList(gas.map(function(c){return agShort(c.n).toLowerCase()}),3),need:1}:{val:'Not needed',src:''};
 o.exhaust=exh.length?{val:'Allowed to vent through the wall or roof',src:agList(exh.map(function(c){return agShort(c.n)}),3)+': fumes, smoke or dust',need:1}:{val:'Not needed',src:''};
 var lift=nm(/lift/i,fl).filter(function(c){return c.c==='Workshop'}),anch=nm(/pallet rack|squat rack|power rack|rig\b/i,fl),heavy=nm(/press|pallet rack|safe|hot tub|kiln|lathe|\bmill\b|aquarium/i,fl),
  drn=fl.filter(function(c){return /wash|detail|hose|grow|mop sink|floor drain|pressure washer|dish|fryer|type i hood/i.test(c.n)||c.c==='Grow Room'}),plumb=fl.filter(function(c){return needs(c).water});
 if(lift.length||anch.length)o.slab={val:lift.length?'At least 4–6 in reinforced concrete where the lift goes':'Thick enough to bolt down racks',src:(function(l){return agList(l,3)+(l.length>1?' get':' gets')+' bolted to the floor'})(lift.concat(anch).map(function(c){return agShort(c.n)}))};
 if(heavy.length)o.heavy={val:'Rated for heavy loads',src:(function(l){return agList(l,3)+(l.length>1?' put':' puts')+' a lot of weight on a small spot'})(heavy.map(function(c){return agShort(c.n)}))};
 if(drn.length)o.drain={val:'Floor drains where the wet work happens',src:agList(drn.map(function(c){return agShort(c.n)}),3)};
 if(plumb.length)o.cut={val:'May need to cut the slab for new drain lines',src:'For the '+agList(plumb.map(function(c){return agShort(c.n).toLowerCase()}),3)+', if the building has no plumbing there already'};
 if(!o.slab&&!o.heavy&&!o.drain&&!o.cut)o.flok={val:'A standard concrete slab is fine',src:'Nothing in the plan needs more'};
 // Use: what the plan suggests, ticked by default
 o.$use={guests:L.filter(function(c){return c.c==='Lounge'||c.c==='Game Room'}).length>=3,sleep:nm(/\bbed\b|bunk|murphy/i,fl).length>0||RM().some(function(r){return /bed/i.test(r.n)}),
  hot:has('spark').length>0,flam:has('flam').length+has('vapor').length>0,kitchen:nm(/type i hood|commercial|fryer|charbroiler|deck pizza/i,fl).some(function(c){return c.c==='Kitchen'}),noise:has('noise').length>0||nm(/drum|amp|subwoofer/i,fl).length>0,alcohol:false};
 return o}

// the form's fields, in order. t: kind of field; need: only you can answer it; def: default Must / Nice
var AGU=[['guests','Hosting guests','Bar, lounge or games. A large guest count can change the building\'s occupancy type, which brings exit and sprinkler rules.'],
 ['sleep','Sleeping on site','Many industrial and flex zones don\'t allow living quarters.'],['hot','Welding or hot work','Some leases forbid it; the landlord\'s insurance may need to approve it.'],
 ['flam','Flammable liquids','Fuel, solvents or finishes stored or used. The fire marshal limits how much a building can hold.'],['kitchen','Commercial kitchen','Needs a Type I hood with fire suppression and usually a grease trap.'],
 ['noise','Noise','Drums, machines or music. Check the neighbours and the lease\'s quiet hours.'],['alcohol','Alcohol served or sold','Needs a liquor licence and may affect zoning. Unticked means private use only.']];
function agForm(pl){var S=[['where','Where, when and budget','#8a867c',[{k:'loc',lab:'Search area',t:'loc',need:1,full:1},{k:'move',lab:'Move in by',t:'date',need:1},{k:'term',lab:'Lease length',t:'sel',opts:['Not sure','1–2 years','3–5 years','5–10 years','Buy instead']},
   {k:'rent',lab:'Rent budget',t:'sel',need:1,full:1,opts:['Choose a budget','Up to $5,000 / mo','Up to $10,000 / mo','Up to $15,000 / mo','Up to $20,000 / mo','Up to $25,000 / mo','Up to $30,000 / mo']}]],
  ['space','Space','#2f7de1',['size','height','layout']],['power','Power','#e0a400',['service','bigload']],['util','Utilities','#5aa7c9',['rest','water','hot','gas','exhaust']],
  ['access','Access and parking','#e5533d',['roll',{k:'park',lab:'Guest parking',t:'sel',need:1,opts:['Choose','None needed'].concat(Array.from({length:20},function(_,i){return (i+1)+' space'+(i?'s':'')})).concat(['More than 20'])}]],['floor','Floor','#7a5af5',['slab','heavy','drain','cut','flok']],
  ['use','Use','#c2410c',[{k:'$use',t:'use',full:1}]],['qs','Questions to ask the agent','#2f7de1',[{k:'$qs',t:'qs',full:1}]],['note','Notes','#8a867c',[{k:'notes',lab:'Anything else the agent should know',t:'area',full:1,ph:'Lots of natural light or windows, a fenced yard for the trailer, would consider buying…'}]]],
  LAB={size:'Square footage',height:'Clear height',layout:'Office / warehouse',windows:'Windows',service:'Electrical service',ph3:'Three-phase power',bigload:'Big 240 V loads',roll:'Ground-level roll-up doors',veh:'Vehicles inside',rest:'Restrooms',water:'Water on the floor',hot:'Hot water',gas:'Natural gas',exhaust:'Vent to outside',slab:'Slab thickness',heavy:'Floor load',drain:'Floor drains',cut:'Plumbing lines',flok:'Concrete slab'},
  DEF={size:'must',height:'must',layout:'nice',windows:'nice',service:'must',ph3:'must',roll:'must',rest:'must',water:'nice',gas:'nice',exhaust:'must',slab:'must',park:'nice'};
 return S.map(function(s){return {id:s[0],t:s[1],col:s[2],f:s[3].map(function(x){if(typeof x!=='string')return Object.assign({def:DEF[x.k]||''},x);var p=pl[x];if(!p)return null;
  if(x==='ph3'&&p.val==='Not needed'||(x==='gas'||x==='exhaust')&&p.val==='Not needed')return {k:x,lab:LAB[x],t:'plan',plan:p.val,src:p.src,pl:p,def:''};return {k:x,lab:LAB[x],t:'plan',plan:p.val,src:p.src,pl:p,check:p.check,def:DEF[x]||''}}).filter(Boolean)}}).filter(function(s){return s.f.length})}
function agVal(f){var A=AG();if(f.t==='plan')return A.v[f.k]!=null?A.v[f.k]:f.plan;if(f.t==='loc')return A.loc?agLocTxt(A.loc):'';if(f.t==='sel'){var v=A[f.k]||'';return v===f.opts[0]?'':v}if(f.t==='date')return agDate(A[f.k]);return A[f.k]||''}
// a picked date, written out: 2027-06-15 → June 15, 2027 (older free-text answers are shown as typed)
function agDate(v){if(!v)return '';var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);if(!m)return v;var d=new Date(+m[1],+m[2]-1,+m[3]);return d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}
// a field you edited whose plan value has changed since: flag it so the two don't quietly disagree
function agDrift(f){var A=AG();A.vb=A.vb||{};if(f.t!=='plan'||A.v[f.k]==null)return false;if(A.vb[f.k]==null){A.vb[f.k]=f.plan;return false}return A.vb[f.k]!==f.plan}
function agChk(f){var A=AG();return !!((f.check&&A.v[f.k]==null)||(f.k==='size'&&A.v.size==null)||agDrift(f))}
function agUse(pl){var A=AG(),u={};AGU.forEach(function(q){u[q[0]]=A.use[q[0]]!=null?A.use[q[0]]:!!pl.$use[q[0]]});return u}
function agLocTxt(l){return 'Within '+l.r+' mile'+(l.r==1?'':'s')+' of '+l.label}
// what's left to do: empty "only you" fields, and plan fields that look wrong
function agTodo(F){var t=[],n=0,done=0;F.forEach(function(s){s.f.forEach(function(f){if(f.t==='use'||f.t==='qs')return;n++;var v=agVal(f);if(v&&!agChk(f))done++;
  if(f.need&&!v)t.push({k:f.k,lab:f.lab,c:'need'});else if(agDrift(f))t.push({k:f.k,lab:'Check: '+f.lab.toLowerCase()+' (the plan changed)',c:'chk'});else if(f.k==='size'&&AG().v.size==null)t.push({k:f.k,lab:'Square footage: give a range',c:'chk'});else if(f.check&&AG().v[f.k]==null)t.push({k:f.k,lab:'Check: '+f.lab.toLowerCase(),c:'chk'})})});return {t:t,n:n,done:done}}
function agBrief(F,pl){var A=AG(),g=function(k){for(var i=0;i<F.length;i++)for(var j=0;j<F[i].f.length;j++){var f=F[i].f[j];if(f.k===k){var v=agVal(f);return v&&v!=='None in the plan'&&v!=='Not needed'?v:''}}return ''};
 var w=[],ht=g('height'),rl=g('roll'),sv=g('service'),rs=g('rest'),gs=g('gas'),ph=g('ph3');if(ht)w.push(ht.replace(' or more','+')+' clear height');
 var dl=pl.roll&&pl.roll.doors||[];if(dl.length)w.push(dl.length===1?'a '+dl[0].w+' × '+dl[0].h+' ft grade-level roll-up door':dl.length+' grade-level roll-up doors ('+agList(dl.map(function(d){return d.w+' × '+d.h}),9)+' ft)');
 if(sv)w.push(sv.replace('About ','')+' power');if(rs){var nr=parseInt(rs,10)||1;w.push(nr===1?'a restroom'+(/shower/.test(rs)?' with a shower':''):rs.replace(/, (.*)$/,' ($1)'))}if(gs)w.push('natural gas');
 var term=agVal({k:'term',t:'sel',opts:['Not sure']}),lease='';
 return 'Looking for '+(g('size')||'space')+' of flex / light industrial space'+(A.loc?' '+agLocTxt(A.loc).replace(/^W/,'w'):'')+(w.length?', with '+w.join(', '):'')+'.'+(A.rent?' Budget '+A.rent.replace(/^Up to/,'up to')+(lease?' ('+lease+')':'')+'.':'')+(A.move?' Move in by '+agDate(A.move)+'.':'')+(term&&term!=='Buy instead'?' Lease length '+term+'.':term?' Would consider buying.':'')}

// boilerplate questions for the agent; all on unless you untick them, plus any you add
var AGQ=[['Cost',[['leasetype','Can you explain the lease types (gross, modified gross, NNN) and what each one adds on top of the rent?'],['allin','What\'s the all-in monthly cost: base rent plus the estimated NNN or CAM charges, as one number?'],['raise','How much does the rent go up each year?'],['deposit','What security deposit is needed, and will the landlord want a personal guarantee?'],['free','Are there any move-in incentives, like free months of rent?'],['utilcost','Are the utilities separately metered, and what do they usually cost here?']]],
 ['Repairs and condition',[['repairs','Who repairs and replaces what: HVAC, roof, parking lot, plumbing and electrical?'],['cond','What shape are the roof, HVAC and electrical service in? Any known problems?'],['elec','What is the exact electrical service to this unit (amps, voltage and single or three-phase), and is it shared with other tenants?'],['ada','Who is responsible for accessibility (ADA) upgrades if they\'re needed?']]],
 ['Building it out',[['slabcut','Can the slab be cut or trenched for plumbing, like a new bathroom, sink or bar?'],['anchor','Can we bolt equipment (a car lift, racks) to the floor?'],['ti','Is there a tenant improvement allowance, or do we pay for the build-out (walls, restrooms, power upgrades)?'],['permits','Who handles permits for the build-out, and how long do they usually take here?'],['restore','Do we have to remove our improvements when we leave?']]],
 ['Use and rules',[['useclause','Do the lease\'s use clause and the zoning allow everything we plan to do there?'],['access','Can we get in 24/7, and are there quiet hours or noise rules?'],['outside','Can we park or store things outside (vehicles, a trailer, equipment)?'],['insure','What insurance will we need to carry?']]],
 ['Flexibility',[['renew','Are there options to renew, expand, or buy the building later?'],['exit','Can we end the lease early, or sublease if plans change?']]],
 ['Working together',[['fee','Who pays your commission: the landlord or us?']]]];
function agQs(){var A=AG();A.q=A.q||{};A.qx=A.qx||[];if(A.askl===false&&A.q.leasetype==null)A.q.leasetype=false;var on=[];AGQ.forEach(function(g){g[1].forEach(function(q){if(A.q[q[0]]!==false)on.push(q[1])})});return on.concat(A.qx.filter(Boolean))}
function agQsField(){var A=AG();agQs();if(!A.qopen)return '<div class="agqsum">'+agQs().length+' questions will go in the report: lease types, all-in cost, repairs, build-out, use and more. <button type="button" class="lnk" data-qopen="1">Show and edit them</button></div>';return '<div class="agf full agqs">'+AGQ.map(function(g){return '<div class="agqg"><b>'+g[0]+'</b>'+g[1].map(function(q){return '<label class="aguse"><input type="checkbox" data-q="'+q[0]+'"'+(A.q[q[0]]===false?'':' checked')+'><span>'+esc(q[1])+'</span></label>'}).join('')+'</div>'}).join('')+
  '<div class="agqg"><b>Your own questions</b>'+A.qx.map(function(q,i){return '<div class="agqx"><span>'+esc(q)+'</span><button type="button" class="lnk red" data-qx="'+i+'">Remove</button></div>'}).join('')+
  '<div class="agin agqadd"><input id="ag-qnew" placeholder="Add a question" autocomplete="off"><button type="button" class="btn" id="ag-qadd">Add</button></div></div></div>'}
function agQsWire(){var A=AG();document.querySelectorAll('#agdoc [data-q]').forEach(function(c){c.onchange=function(){if(c.checked)delete A.q[c.dataset.q];else A.q[c.dataset.q]=false;persist();var em=document.querySelector('#agdoc .agqn');if(em)em.textContent=agQs().length+' included'}});
 document.querySelectorAll('#agdoc [data-qx]').forEach(function(b){b.onclick=function(){A.qx.splice(+b.dataset.qx,1);persist();agStage(true)}});
 var inp=$('#ag-qnew'),add=function(){var v=(inp.value||'').trim();if(!v){inp.focus();return}A.qx.push(v.slice(0,300));persist();agStage(true);var n=$('#ag-qnew');if(n)n.focus()};if(inp){$('#ag-qadd').onclick=add;inp.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();add()}}}}

// ---- the page ----
function agField(f,stk){if(f.k==='layout')return agOW(f);if(AGRO[f.k])return agRO(f);var A=AG(),v=agVal(f),ed=f.t==='plan'&&A.v[f.k]!=null,dr=agDrift(f),cls='agf'+(stk?' stk':'')+(f.full?' full':'')+(f.need&&!v?' need':'')+(agChk(f)?' chk':'');
 var lab='<label for="ag-'+f.k+'">'+f.lab+(f.t==='plan'?(ed?'<span class="aged">Edited</span>':'<span class="agauto" title="Filled in from the plan"></span>'):'')+'</label>';
 if(f.t==='loc')return '<div class="'+cls+'" data-f="loc">'+lab+agLocBox()+'</div>';
 var odd=f.t==='sel'&&A[f.k]&&f.opts.indexOf(A[f.k])<0,inp=f.t==='sel'?'<select id="ag-'+f.k+'" data-ag="'+f.k+'">'+f.opts.map(function(o,i){return '<option value="'+(i?esc(o):'')+'"'+((A[f.k]||'')===(i?o:'')||(odd&&!i)?' selected':'')+'>'+esc(o)+'</option>'}).join('')+'</select>':
  f.t==='date'?'<input id="ag-'+f.k+'" data-ag="'+f.k+'" type="date" value="'+(/^\d{4}-\d{2}-\d{2}$/.test(A[f.k]||'')?A[f.k]:'')+'" min="'+new Date().toISOString().slice(0,10)+'">':
  f.t==='area'?'<textarea id="ag-'+f.k+'" data-ag="'+f.k+'" rows="3" placeholder="'+esc(f.ph||'')+'">'+esc(v)+'</textarea>':
  '<input id="ag-'+f.k+'" data-ag="'+f.k+'"'+(f.t==='plan'?' data-plan="1"':'')+' value="'+esc(v)+'" placeholder="'+esc(f.ph||'')+'" autocomplete="off">';
 var old=odd||(f.t==='date'&&A[f.k]&&!/^\d{4}-/.test(A[f.k]))?'<small class="agsh">You wrote "'+esc(A[f.k])+'" before. '+(f.t==='date'?'Pick a date':'Choose one')+' to replace it.</small>':'';
 var note=f.src||ed?'<small class="agsrc">'+(f.src?esc(f.src):'')+(ed&&!dr?(f.src?' · ':'')+'<button type="button" class="lnk agrs" data-k="'+f.k+'">Use the plan\'s value</button>':'')+'</small>':'';
 var drl=dr?'<div class="agdr">The plan changed to <b>'+esc(f.plan)+'</b> since you edited this. <button type="button" class="lnk" data-dru="'+f.k+'">Use that</button> · <button type="button" class="lnk" data-drk="'+f.k+'">Keep mine</button></div>':'';
 return '<div class="'+cls+'" data-f="'+f.k+'">'+lab+'<div class="agcell"><div class="agin">'+inp+'</div>'+old+note+drl+'</div></div>'}
// the first section: fields stacked on the left, the map filling the right
function agWhere(s){var by={};s.f.forEach(function(f){by[f.k]=f});return '<div class="agwb"><div class="agwl">'+agField(by.loc,1)+'<div class="agw2">'+agField(by.move,1)+agField(by.term,1)+'</div>'+agField(by.rent,1)+'</div><div class="agmap" id="ag-map">'+(AG().loc?'':'<p>Search for a ZIP code or city to see the area on a map.</p>')+'</div></div>'}
// Use: tick boxes in two columns, busiest hours beside them
function agUseBlock(s){var pl=agPlan(),u=agUse(pl),hrs=s.f.filter(function(f){return f.k==='hours'})[0];return '<div class="agub"><div class="agusef">'+AGU.map(function(q){var p=!!pl.$use[q[0]];return '<label class="aguse" title="'+esc(q[2])+'"><input type="checkbox" data-use="'+q[0]+'"'+(u[q[0]]?' checked':'')+'><span>'+q[1]+(p&&q[0]!=='alcohol'?'<i class="agauto" title="Ticked from the plan"></i>':'')+'</span></label>'}).join('')+'</div>'+(hrs?agField(hrs,1):'')+'</div>'}
function agDoc(){var pl=agPlan(),F=agForm(pl),T=agTodo(F);
 return '<div class="agw"><div class="aghd"><h2>Report for agent</h2><p>Fill in the highlighted fields. <i class="agauto"></i> Green dots are filled in from your plan; change anything.</p></div>'+
  '<div class="agprog"><b id="ag-pn">'+T.done+' of '+T.n+' answered</b><div class="agbar"><i id="ag-pb" style="width:'+Math.round(100*T.done/Math.max(1,T.n))+'%"></i></div><span id="ag-pl">'+(T.t.length?T.t.length+' need you':'All set')+'</span></div>'+
  '<div class="agtwo"><div class="agcol">'+agPair(F.map(function(s){var need=s.f.filter(function(f){return f.need&&!agVal(f)}).length,qn=s.id==='qs'?agQs().length:0;
   return '<section class="agsec" data-s="'+s.id+'"><h3><i style="background:'+s.col+'"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+AGI[s.id]+'</svg></i>'+s.t+(s.id==='qs'?'<em class="agsn agqn">'+qn+' included</em>':'<em class="agsn"'+(need?'':' hidden')+'>'+need+' to answer</em>')+(s.id==='qs'?'<button type="button" class="lnk agqt" data-qopen="'+(AG().qopen?0:1)+'">'+(AG().qopen?'Hide':'Show')+'</button>':'')+'</h3>'+(s.id==='where'?agWhere(s):s.id==='use'?agUseBlock(s):s.id==='qs'?'<div class="agqwrap">'+agQsField()+'</div>':s.id==='note'?'<div class="agnb">'+s.f.map(function(f){return agField(f,1)}).join('')+'</div>':agGrid(s))+'</section>'}),F)+'</div>'+
  '<aside class="agrail">'+
  '<div class="card"><span class="lab" id="ag-tl">'+(T.t.length?'To finish · '+T.t.length+' left':'Ready to send')+'</span><ul class="agtodo" id="ag-todo">'+agTodoH(T)+'</ul></div>'+
  '<div class="agouts"><button type="button" class="agt" id="ag-copy" title="Copy the report to paste into an email"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>Email</button><button type="button" class="agt" id="ag-print" title="Print the one-page report"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>Print</button><button type="button" class="agt" id="ag-pdf" title="Download the one-page report as a PDF file"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9.5 14.5L12 17l2.5-2.5"/></svg>PDF</button></div></aside></div></div>'}
function agTodoH(T){return T.t.length?T.t.map(function(x){return '<li class="'+x.c+'"><button type="button" data-go="'+x.k+'"><i></i>'+esc(x.lab)+'</button></li>'}).join(''):'<li class="ok"><i></i>Everything is answered</li>'}
// light refresh while typing: the brief, the progress and the list, without redrawing the form
function agLive(){var pl=agPlan(),F=agForm(pl),T=agTodo(F),g=function(id){return document.getElementById(id)};if(!g('ag-pn'))return;
 g('ag-pn').textContent=T.done+' of '+T.n+' answered';g('ag-pb').style.width=Math.round(100*T.done/Math.max(1,T.n))+'%';g('ag-pl').textContent=T.t.length?T.t.length+' need you':'All set';
 g('ag-tl').textContent=T.t.length?'To finish · '+T.t.length+' left':'Ready to send';g('ag-todo').innerHTML=agTodoH(T);agTodoWire();
 F.forEach(function(s){var need=0;s.f.forEach(function(f){var el=document.querySelector('#agdoc .agf[data-f="'+f.k+'"]');if(!el)return;var v=agVal(f);if(f.need&&!v)need++;el.classList.toggle('need',!!(f.need&&!v));
   el.classList.toggle('chk',agChk(f));if(AGCARD[f.k]&&!AGDRAG)agPicDraw(f,v)});var em=document.querySelector('#agdoc .agsec[data-s="'+s.id+'"] .agsn');if(em){em.hidden=!need;em.textContent=need+' to answer'}})}
var agTm=0;function agSaveSoon(){clearTimeout(agTm);agTm=setTimeout(persist,500)}
function agStage(force){var st=document.querySelector('.stage'),d=$('#agdoc'),mn=document.querySelector('.main'),on=SUM&&SUMP==='agent'&&st;if(mn)mn.classList.toggle('agwide',!!on);
 if(!on){if(d)d.remove();return}var sig=JSON.stringify(agPlan())+JSON.stringify(AG().use)+JSON.stringify(AG().loc||0)+JSON.stringify(AG().vb||0)+(AG().qopen?1:0);
 if(d&&d.dataset.sig===sig&&!force)return;if(!d){d=document.createElement('div');d.id='agdoc';d.className='agdoc';st.appendChild(d)}var top=d.scrollTop;d.dataset.sig=sig;d.innerHTML=agDoc();d.scrollTop=top;agWire()}
function agTodoWire(){document.querySelectorAll('#agdoc [data-go]').forEach(function(b){b.onclick=function(){var el=document.querySelector('#agdoc .agf[data-f="'+b.dataset.go+'"]');if(!el)return;el.scrollIntoView({behavior:'smooth',block:'center'});var i=el.querySelector('input,select,textarea');if(i)setTimeout(function(){i.focus({preventScroll:true})},350)}})}
function agWire(){var A=AG();
 document.querySelectorAll('#agdoc [data-ag]').forEach(function(el){var k=el.dataset.ag,h=function(){var v=el.tagName==='SELECT'?el.value:el.value.replace(/\s+$/,'');
   if(el.dataset.plan){var pl=agPlan()[k];A.vb=A.vb||{};if(pl&&v.trim()===pl.val){delete A.v[k];delete A.vb[k]}else{if(A.v[k]==null&&pl)A.vb[k]=pl.val;A.v[k]=v.trim()}}else A[k]=el.tagName==='TEXTAREA'?v:v.trim();agSaveSoon();agLive()};
  if(el.tagName==='SELECT'||el.type==='date')el.onchange=h;else{el.oninput=h;el.onblur=function(){if(el.dataset.plan)agStage(true)}}});
 document.querySelectorAll('#agdoc .agrs,#agdoc [data-dru]').forEach(function(b){b.onclick=function(){var k=b.dataset.k||b.dataset.dru;delete A.v[k];if(A.vb)delete A.vb[k];persist();agStage(true)}});
 document.querySelectorAll('#agdoc [data-drk]').forEach(function(b){b.onclick=function(){var k=b.dataset.drk,p=agPlan()[k];A.vb=A.vb||{};if(p)A.vb[k]=p.val;persist();agStage(true)}});
 document.querySelectorAll('#agdoc [data-qopen]').forEach(function(b){b.onclick=function(){A.qopen=b.dataset.qopen==='1';persist();agStage(true)}});
 document.querySelectorAll('#agdoc [data-use]').forEach(function(c){c.onchange=function(){A.use[c.dataset.use]=c.checked;persist();agLive()}});
 agTodoWire();agLocWire();agQsWire();agPicWire();var tb=$('#ag-tobuild');if(tb)tb.onclick=function(){var b=$('#m-build');if(b)b.click()};
 var c=$('#ag-copy');if(c)c.onclick=function(){var t=agText();(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('Copied. Paste it into an email to the agent.')}).catch(function(){var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copied. Paste it into an email to the agent.')}catch(_){toast('Couldn\'t copy on this device')}ta.remove()})};
 var p=$('#ag-pdf');if(p)p.onclick=agPdfFile;var pr=$('#ag-print');if(pr)pr.onclick=agPrint}   // printing and the PDF use the same page; the browser's print window offers both

// ---- the report itself (email text and PDF): only fields with a value, with their Must / Nice ----
function agRows(){var pl=agPlan(),F=agForm(pl),out=[];F.forEach(function(s){if(s.id==='use'||s.id==='note')return;var r=[];s.f.forEach(function(f){var v=agVal(f);if(!v||v==='None in the plan')return;r.push({lab:f.lab,val:v})});if(r.length)out.push({t:s.t,r:r})});
 var u=agUse(pl),fl=AGU.filter(function(q){return u[q[0]]}).map(function(q){return [q[1],q[2]]});if(!u.alcohol)fl.push(['Alcohol','Private use only, so no liquor licence.']);
 return {F:F,pl:pl,S:out,flags:fl}}
function agText(){var R=agRows(),A=AG(),o=['SPACE REQUIREMENTS — '+(P.name||'plan'),'',agBrief(R.F,R.pl),''];
 R.S.forEach(function(s){o.push(s.t.toUpperCase());s.r.forEach(function(r){o.push('• '+r.lab+': '+r.val)});if(s.t==='Where and when'&&A.loc)o.push('  Map: https://www.openstreetmap.org/?mlat='+A.loc.lat.toFixed(4)+'&mlon='+A.loc.lng.toFixed(4)+'#map='+agZoom(A.loc.r)+'/'+A.loc.lat.toFixed(4)+'/'+A.loc.lng.toFixed(4));o.push('')});

 o.push('TO CHECK WITH THE LANDLORD OR CITY');R.flags.forEach(function(q){o.push('• '+q[0]+': '+q[1])});
 var Q=agQs();if(Q.length){o.push('');o.push('QUESTIONS FOR YOU');Q.forEach(function(q,i){o.push((i+1)+'. '+q)})}
 if(A.notes){o.push('');o.push('OTHER NOTES');o.push(A.notes)}return o.join('\n').trim()}
function agZoom(r){return r<=3?13:r<=7?12:r<=15?11:r<=30?10:r<=60?9:8}
// the one-page report: printed (mode 'print') or saved straight to a PDF file (mode 'file'); both draw the same page
function agPrint(){agPdf('print')}
function agPdfFile(){agPdf('file')}
var AGPDFLIB=null;
function agPdfLibs(){if(AGPDFLIB)return AGPDFLIB;var load=function(src){return new Promise(function(ok,no){var sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=function(){no(new Error('Couldn\u2019t load the PDF maker'))};document.head.appendChild(sc)})};
 AGPDFLIB=Promise.all([window.html2canvas?0:load('vendor/html2canvas-1.4.1.min.js'),window.jspdf?0:load('vendor/jspdf-2.5.2.umd.min.js')]).catch(function(e){AGPDFLIB=null;throw e});return AGPDFLIB}
function agPdf(mode){var file=mode==='file',R=agRows(),A=AG(),fr=document.createElement('iframe');
 // a letter page is 8.5 in wide; the PDF is drawn from a page-width copy, kept out of sight
 fr.style.cssText=file?'position:fixed;left:-10000px;top:0;width:'+AGPW+'px;height:20px;border:0':'position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(fr);
 var COL={where:'#8a867c',space:'#2f7de1',power:'#d69e00',util:'#3d93bb',access:'#e5533d',floor:'#7a5af5'},sid={},g=function(lab){for(var i=0;i<R.S.length;i++)for(var j=0;j<R.S[i].r.length;j++)if(R.S[i].r[j].lab===lab)return R.S[i].r[j].val;return ''};
 R.F.forEach(function(s){sid[s.t]=s.id});
 var named=P.name&&!/^untitled/i.test(P.name),title=named?P.name:'Flex / light industrial space',today=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}),
  mv=g('Move in by'),mvp=/^(.*), (\d{4})$/.exec(mv),sz=g('Square footage'),rent=g('Rent budget'),ht=g('Clear height'),
  facts=[['Size',sz.replace(/ sq ft$/,''),sz?'sq ft':''],['Area',A.loc?A.loc.r+' mi':'',A.loc?'around '+A.loc.label.split(',')[0]:''],['Budget',rent.replace(/^Up to /,'').replace(/ \/ mo$/,''),rent?'per month, max':''],
   ['Move in',mvp?mvp[1]:mv,mvp?mvp[2]:''],['Clear height',ht.replace(' or more','+'),ht?'to the lowest beam':'']].filter(function(f){return f[1]});
 var sec=function(s){return '<div class="sec"><h3><i style="background:'+(COL[sid[s.t]]||'#8a867c')+'"></i>'+esc(s.t)+'</h3><table>'+s.r.map(function(r){return '<tr><th>'+esc(r.lab)+'</th><td>'+esc(r.val)+'</td></tr>'}).join('')+'</table></div>'};
 agQs();var n=0,G=AGQ.map(function(gr){return [gr[0],gr[1].filter(function(q){return A.q[q[0]]!==false}).map(function(q){return q[1]})]});if(A.qx.filter(Boolean).length)G.push(['Your own',A.qx.filter(Boolean)]);
 var nq=G.reduce(function(s,gr){return s+gr[1].length},0),qh=G.filter(function(gr){return gr[1].length}).map(function(gr){var o='<div class="qg"><h4>'+esc(gr[0])+'</h4><ol start="'+(n+1)+'">'+gr[1].map(function(q){return '<li>'+esc(q)+'</li>'}).join('')+'</ol></div>';n+=gr[1].length;return o}).join('');
 var html='<div class="hd"><div><div class="eyebrow">SPACE REQUIREMENTS</div><h1>'+esc(title)+'</h1><div class="meta">Prepared '+esc(today)+(A.loc?' · '+esc(A.loc.label):'')+'</div></div>'+(A.loc&&GEO.ready?'<div class="map">'+agMapSvg(A.loc,460,300)+'</div>':'')+'</div>'+
  (facts.length?'<div class="facts" style="grid-template-columns:repeat('+facts.length+',1fr)">'+facts.map(function(f){return '<div><small>'+f[0]+'</small><b>'+esc(f[1])+'</b><span>'+esc(f[2])+'</span></div>'}).join('')+'</div>':'')+
  '<div class="grid">'+R.S.map(sec).join('')+
  (R.flags.length?'<div class="box warn"><h3>To check with the landlord or city</h3><ul>'+R.flags.map(function(q){return '<li><b>'+esc(q[0])+'.</b> '+esc(q[1])+'</li>'}).join('')+'</ul></div>':'')+
  (A.notes?'<div class="box note"><h3>Other notes</h3><p>'+esc(A.notes).replace(/\n/g,'<br>')+'</p></div>':'')+'</div>'+
  (nq?'<div class="qh">Questions for you <span>'+nq+' question'+(nq>1?'s':'')+'</span></div><div class="qcols">'+qh+'</div>':'');
 var css='@page{size:Letter;margin:11mm 12mm}*{box-sizing:border-box}body{font-family:"Segoe UI",Roboto,-apple-system,Helvetica,sans-serif;color:#26251f;margin:0;font-size:10px;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1,h3,h4{margin:0}p{margin:0}'+
  '.hd{display:grid;grid-template-columns:1fr 210px;gap:16px;align-items:start;padding-bottom:10px;border-bottom:2px solid #26251f}.eyebrow{font-size:9px;letter-spacing:.14em;font-weight:700;color:#2f7de1}h1{font-size:21px;letter-spacing:-.01em;margin:3px 0 4px}.meta{color:#77736b;font-size:9.5px}'+
  '.map svg{width:210px;height:auto;display:block;border-radius:6px;border:1px solid #e3dfd5}'+
  '.facts{display:grid;margin:9px 0 10px;border:1px solid #e3dfd5;border-radius:8px;overflow:hidden}.facts div{padding:7px 10px;border-left:1px solid #e3dfd5}.facts div:first-child{border-left:0}'+
  '.facts small{display:block;font-size:8px;letter-spacing:.1em;text-transform:uppercase;color:#8a867c;font-weight:700}.facts b{display:block;font-size:14px;margin-top:1px}.facts span{font-size:8.5px;color:#8a867c}'+
  '.grid{columns:2;column-gap:22px}.sec{break-inside:avoid;margin-bottom:9px}.sec h3{font-size:9.5px;text-transform:uppercase;letter-spacing:.09em;display:flex;align-items:center;gap:7px;padding-bottom:4px;border-bottom:1px solid #26251f;margin-bottom:2px}'+
  '.sec h3 i{width:9px;height:9px;border-radius:2px;display:inline-block}table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:500;color:#77736b;width:38%;vertical-align:top;padding:3px 8px 3px 0;border-bottom:1px solid #eeebe4}td{padding:3px 0;border-bottom:1px solid #eeebe4;font-weight:600;vertical-align:top}'+
  '.box{break-inside:avoid;border-radius:7px;padding:8px 11px;margin-bottom:11px}.box h3{font-size:9.5px;text-transform:uppercase;letter-spacing:.09em;margin-bottom:4px}.warn{background:#fff7e3;border:1px solid #f1dc9f}.note{background:#f5f3ee}'+
  'ul{margin:0;padding-left:14px}li{margin:2px 0}.qh{font-size:12px;font-weight:600;margin:6px 0 6px;padding-top:8px;border-top:2px solid #26251f;display:flex;justify-content:space-between;align-items:baseline;break-after:avoid}.qh span{font-size:9px;color:#8a867c;font-weight:500}'+
  '.qcols{columns:2;column-gap:22px}.qg{break-inside:avoid;margin-bottom:6px}.qg h4{font-size:8.5px;text-transform:uppercase;letter-spacing:.1em;color:#2f7de1;margin:0 0 2px}.qg ol{margin:0;padding-left:18px;font-size:9.5px;line-height:1.35}.qg li{margin:1px 0}';
 var dc=fr.contentDocument;dc.open();dc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc(title+' — space requirements')+'</title><style>'+css+'</style></head><body>'+html+'</body></html>');dc.close();
 if(!file){setTimeout(function(){try{fr.contentWindow.focus();fr.contentWindow.print()}catch(_){toast('Printing isn\'t available here')}setTimeout(function(){fr.remove()},60000)},250);return}
 var btn=$('#ag-pdf');if(btn){btn.disabled=true;btn.classList.add('busy')}toast('Making the PDF…');
 var done=function(){fr.remove();if(btn){btn.disabled=false;btn.classList.remove('busy')}};
 agPdfLibs().then(function(){return (dc.fonts&&dc.fonts.ready?dc.fonts.ready:Promise.resolve()).then(function(){return new Promise(function(r){setTimeout(r,150)})})}).then(function(){
  dc.documentElement.style.background=dc.body.style.background='#fff';var bh=Math.ceil(dc.body.getBoundingClientRect().height);
  return window.html2canvas(dc.body,{scale:2.5,backgroundColor:'#ffffff',windowWidth:AGPW,width:AGPW,height:bh,windowHeight:bh,logging:false,useCORS:true})}).then(function(cv){
  // same page as the print: Letter, margins 11 mm top and bottom, 12 mm each side; taller reports go on to more pages
  var J=new window.jspdf.jsPDF({unit:'pt',format:'letter',orientation:'portrait',compress:true}),PW=612,PH=792,mx=12/25.4*72,my=11/25.4*72,cw=PW-2*mx,ch=PH-2*my,k=cv.width/cw,sl=Math.floor(ch*k),y=0,pg=0;
  while(y<cv.height-2){var h=Math.min(sl,cv.height-y),c2=document.createElement('canvas');c2.width=cv.width;c2.height=h;var x=c2.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c2.width,h);x.drawImage(cv,0,y,cv.width,h,0,0,cv.width,h);
   if(pg)J.addPage();J.addImage(c2.toDataURL('image/jpeg',.92),'JPEG',mx,my,cw,h/k);y+=h;pg++}
  J.setProperties({title:title+' — space requirements'});J.save(title.replace(/[\\/:*?"<>|]+/g,'-')+' — space requirements.pdf');done();toast('PDF saved')}).catch(function(e){done();toast(e&&e.message||'Couldn\u2019t make the PDF')})}
// the page's content width in CSS px: 8.5 in minus 12 mm each side, at 96 px per inch
var AGPW=Math.round((8.5-2*12/25.4)*96);
// ---- the search area: ZIP or city, a radius in miles, and a map, all from files shipped with the app ----
var GEO={ready:false,loading:null,zips:null,places:null,lines:null};
function geoLoad(){if(GEO.ready)return Promise.resolve();if(GEO.loading)return GEO.loading;
 var get=function(f){return fetch('geo/'+f).then(function(r){if(!r.ok)throw new Error('map data');return f.slice(-4)==='json'?r.json():r.text()})};
 GEO.loading=Promise.all([get('zips.txt'),get('places.txt'),get('borders.json')]).then(function(x){
  GEO.zips=x[0].split('\n').map(function(l){var a=l.split('|');return {z:a[0],lat:+a[1],lng:+a[2],c:a[3],s:a[4]}});
  GEO.places=x[1].split('\n').map(function(l){var a=l.split('|');return {n:a[0],s:a[1],lat:+a[2],lng:+a[3],p:+a[4],k:a[0].toLowerCase()}});
  var dec=function(L){return L.map(function(s){var v=s.split(',').map(Number),o=[],x=0,y=0;for(var i=0;i<v.length;i+=2){x+=v[i];y+=v[i+1];o.push(x/1000,y/1000)}return o})};
  GEO.lines={c:dec(x[2].c),s:dec(x[2].s),n:dec(x[2].n)};GEO.ready=true}).catch(function(e){GEO.loading=null;throw e});return GEO.loading}
function geoFind(q){q=String(q||'').trim();if(!q||!GEO.ready)return [];var out=[],seen={};
 if(/^\d{3,5}$/.test(q)){GEO.zips.filter(function(z){return z.z.indexOf(q)===0}).slice(0,6).forEach(function(z){out.push({label:z.c+', '+z.s+' '+z.z,lat:z.lat,lng:z.lng})});return out}
 var m=q.toLowerCase().match(/^(.*?)(?:,\s*([a-z]{2}))?\s*$/),nm=m[1].trim(),st=(m[2]||'').toUpperCase();if(nm.length<2)return [];
 GEO.places.filter(function(p){return p.k.indexOf(nm)===0&&(!st||p.s===st)}).sort(function(a,b){return (b.k===nm)-(a.k===nm)||b.p-a.p}).slice(0,6).forEach(function(p){var k=p.n+'|'+p.s;if(seen[k])return;seen[k]=1;out.push({label:p.n+', '+p.s,lat:p.lat,lng:p.lng})});
 if(out.length<6){var by={};GEO.zips.forEach(function(z){if(z.c.toLowerCase().indexOf(nm)!==0||(st&&z.s!==st))return;var k=z.c+'|'+z.s;if(seen[k])return;(by[k]=by[k]||[]).push(z)});
  Object.keys(by).slice(0,6-out.length).forEach(function(k){var a=by[k],la=0,ln=0;a.forEach(function(z){la+=z.lat;ln+=z.lng});out.push({label:a[0].c.replace(/\b\w/g,function(c){return c.toUpperCase()})+', '+a[0].s,lat:la/a.length,lng:ln/a.length})})}
 return out}
function agMapSvg(l,W,H){var cos=Math.cos(l.lat*Math.PI/180),R=l.r,sc=Math.min(W*.42,H*.43)/R,cx=W/2,cy=H/2,mx=W/2/sc,my=H/2/sc,
  X=function(lng){return cx+(lng-l.lng)*cos*69.17*sc},Y=function(lat){return cy-(lat-l.lat)*69.05*sc},
  inb=function(lng,lat){var dx=(lng-l.lng)*cos*69.17,dy=(lat-l.lat)*69.05;return Math.abs(dx)<mx*1.3&&Math.abs(dy)<my*1.3};
 var path=function(L){var d='';L.forEach(function(a){var run=false;for(var i=0;i<a.length;i+=2){var ok=inb(a[i],a[i+1]);if(ok){d+=(run?'L':'M')+X(a[i]).toFixed(1)+' '+Y(a[i+1]).toFixed(1);run=true}else run=false}});return d};
 var labs=[],box=[];GEO.places.filter(function(p){return inb(p.lng,p.lat)&&Math.abs(X(p.lng)-cx)<W/2-30&&Math.abs(Y(p.lat)-cy)<H/2-12}).sort(function(a,b){return b.p-a.p}).forEach(function(p){if(labs.length>=14)return;
  var x=X(p.lng),y=Y(p.lat),w=p.n.length*6.2+8,b={x0:x-w/2,x1:x+w/2,y0:y-14,y1:y+4};if(Math.hypot(x-cx,y-cy)<14)return;if(box.some(function(q){return b.x0<q.x1&&q.x0<b.x1&&b.y0<q.y1&&q.y0<b.y1}))return;box.push(b);labs.push({x:x,y:y,n:p.n,big:p.p>=100000})});
 var sb=[1,2,5,10,20,25,50,100].filter(function(v){return v*sc<=W*.22}).pop()||1;
 return '<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(agLocTxt(l))+'"><rect width="'+W+'" height="'+H+'" fill="#f6f4ef"/>'+
  '<path d="'+path(GEO.lines.c)+'" fill="none" stroke="#d6d1c5" stroke-width="1"/><path d="'+path(GEO.lines.s)+'" fill="none" stroke="#b3ac9c" stroke-width="1.6" stroke-dasharray="5 3"/><path d="'+path(GEO.lines.n)+'" fill="none" stroke="#8fb4cf" stroke-width="2"/>'+
  '<circle cx="'+cx+'" cy="'+cy+'" r="'+(R*sc).toFixed(1)+'" fill="rgba(47,125,225,.12)" stroke="#2f7de1" stroke-width="2"/>'+
  labs.map(function(q){return '<circle cx="'+q.x.toFixed(1)+'" cy="'+q.y.toFixed(1)+'" r="'+(q.big?2.6:2)+'" fill="#57534b"/><text x="'+q.x.toFixed(1)+'" y="'+(q.y-5).toFixed(1)+'" text-anchor="middle" font-size="'+(q.big?11.5:10.5)+'" font-weight="'+(q.big?700:500)+'" fill="#3a3936" stroke="#f6f4ef" stroke-width="3" paint-order="stroke">'+esc(q.n)+'</text>'}).join('')+
  '<circle cx="'+cx+'" cy="'+cy+'" r="6" fill="#2f7de1" stroke="#fff" stroke-width="2"/>'+
  '<g transform="translate(12 '+(H-16)+')"><path d="M0 0h'+(sb*sc).toFixed(1)+'" stroke="#3a3936" stroke-width="2"/><path d="M0 -4v8M'+(sb*sc).toFixed(1)+' -4v8" stroke="#3a3936" stroke-width="1.5"/><text x="'+(sb*sc/2).toFixed(1)+'" y="-6" text-anchor="middle" font-size="10.5" fill="#3a3936">'+sb+' mi</text></g>'+
  '<text x="'+(W-8)+'" y="'+(H-7)+'" text-anchor="end" font-size="9" fill="#8a867c">Map: US Census Bureau · places: GeoNames</text></svg>'}
function agLocBox(){var l=AG().loc;return '<div class="agloc"><div class="aglq"><div class="agin agsrch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></svg><input id="ag-loc" placeholder="ZIP code or city, like 92618 or Irvine, CA" autocomplete="off" value="'+esc(l?l.label:'')+'"></div>'+
  '<div class="agr"><label for="ag-rad">Radius</label><input id="ag-rad" type="range" min="1" max="100" step="1" value="'+(l?l.r:15)+'"><b id="ag-radv">'+(l?l.r:15)+' mi</b></div><ul class="agsug" id="ag-sug" hidden></ul></div>'+
  '</div>'}
function agMapDraw(){var m=$('#ag-map'),l=AG().loc;if(!m||!l)return;if(!GEO.ready){m.innerHTML='<p>Loading the map…</p>';geoLoad().then(agMapDraw).catch(function(){m.innerHTML='<p>The map couldn\'t load.</p>'});return}var w=Math.max(200,Math.round(m.clientWidth)),h=Math.max(160,Math.round(m.clientHeight));m.innerHTML=agMapSvg(l,w,h)}
function agLocWire(){var q=$('#ag-loc'),sug=$('#ag-sug'),rad=$('#ag-rad'),A=AG(),pick=function(r){A.loc={label:r.label,lat:r.lat,lng:r.lng,r:+rad.value||15};q.value=r.label;sug.hidden=true;persist();agMapDraw();agLive()},cur=[],hi=0;
 if(!q)return;var show=function(){geoLoad().then(function(){cur=geoFind(q.value);hi=0;sug.hidden=!cur.length;sug.innerHTML=cur.map(function(r,i){return '<li><button type="button" data-i="'+i+'" class="'+(i===hi?'hi':'')+'">'+esc(r.label)+'</button></li>'}).join('');
   sug.querySelectorAll('button').forEach(function(b){b.onmousedown=function(e){e.preventDefault();pick(cur[+b.dataset.i])}})}).catch(function(){sug.hidden=true;toast('The place list couldn\'t load')})};
 q.oninput=show;q.onfocus=function(){geoLoad().catch(function(){})};q.onblur=function(){setTimeout(function(){sug.hidden=true},120)};
 q.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();if(cur.length)pick(cur[hi]);else show()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!cur.length)return;e.preventDefault();hi=(hi+(e.key==='ArrowDown'?1:cur.length-1))%cur.length;sug.querySelectorAll('button').forEach(function(b,i){b.classList.toggle('hi',i===hi)})}};
 rad.oninput=function(){$('#ag-radv').textContent=rad.value+' mi';if(A.loc){A.loc.r=+rad.value;agMapDraw();agLive();agSaveSoon()}};
 if(A.loc)agMapDraw()}

// ---- scales: some fields are set with a picture (drag or tap); the text under it is what goes in the report ----
var AGCARD={size:1,height:1,service:1,ph3:1},AGNOTXT={ph3:1,size:1,service:1,height:1},AGDRAG=null,AGINK='#2b2a27',AGMUT='#8a867c';
function agGrid(s){var c=s.f.filter(function(f){return AGCARD[f.k]||f.k==='roll'}),r=s.f.filter(function(f){return !AGCARD[f.k]&&f.k!=='roll'}),cd=function(f){return f.k==='roll'?agRoll(f):agCard(f)};
 if(c.length%2===1&&r.length&&s.id!=='access')return '<div class="agcards">'+c.map(cd).join('')+'<div class="agside">'+r.map(function(f){return agField(f,1)}).join('')+'</div></div>';
 return (c.length?'<div class="agcards">'+c.map(cd).join('')+'</div>':'')+(r.length?'<div class="aggrid">'+r.map(function(f){return agField(f)}).join('')+'</div>':'')}
function agCard(f){var A=AG(),v=agVal(f),ed=f.t==='plan'&&A.v[f.k]!=null,dr=agDrift(f),cls='agf agcd'+(f.need&&!v?' need':'')+(agChk(f)?' chk':'');
 var dot=f.t==='plan'?(ed?'<span class="aged">Edited</span>':'<span class="agauto" title="Filled in from the plan"></span>'):'';
 var note=f.src||ed?'<small class="agsrc">'+(f.src?esc(f.src):'')+(ed&&!dr?(f.src?' · ':'')+'<button type="button" class="lnk agrs" data-k="'+f.k+'">Use the plan\'s value</button>':'')+'</small>':'';
 var drl=dr?'<div class="agdr">The plan changed to <b>'+esc(f.plan)+'</b> since you edited this. <button type="button" class="lnk" data-dru="'+f.k+'">Use that</button> · <button type="button" class="lnk" data-drk="'+f.k+'">Keep mine</button></div>':'';
 return '<div class="'+cls+'" data-f="'+f.k+'"><div class="agch"><label for="ag-'+f.k+'">'+f.lab+dot+'</label><b class="agcs" id="agcs-'+f.k+'">'+esc(agPicSum(f,v))+'</b></div>'+
  '<div class="agpic" data-pic="'+f.k+'">'+agPic(f,v)+'</div>'+(AGNOTXT[f.k]?'<input type="hidden" id="ag-'+f.k+'" data-ag="'+f.k+'"'+(f.t==='plan'?' data-plan="1"':'')+' value="'+esc(v)+'">':'<div class="agin"><input id="ag-'+f.k+'" data-ag="'+f.k+'"'+(f.t==='plan'?' data-plan="1"':'')+' value="'+esc(v)+'" placeholder="'+esc(f.ph||'')+'" autocomplete="off"></div>')+note+drl+'</div>'}
function agNums(v){return (String(v||'').match(/\d[\d,]*(\.\d+)?/g)||[]).map(function(s){return parseFloat(s.replace(/,/g,''))})}
function agF(n){return Math.round(n).toLocaleString()}
// read a field's text into numbers the picture can show
function agParse(f,v){v=String(v||'');var n=agNums(v);
 if(f.k==='size'){var p=agNums(f.plan)[0]||1000;n=n.filter(function(x){return x>=100});var lo=n[0]||p,hi=n[1]||lo;if(hi<lo){var t=lo;lo=hi;hi=t}return {lo:lo,hi:hi,p:p}}
 if(f.k==='height'){var lw=f.pl&&f.pl.low||0;return {h:n[0]||Math.ceil(lw+1)||12,low:lw,lowN:f.pl&&f.pl.lowN||''}}
 if(f.k==='service'){var am=/(\d+)\s*A\b/.exec(v),pp=f.pl||{},ph=/three|3-phase/i.test(v)?3:/single/i.test(v)?1:(pp.ph||1),vs=[240,208,480].filter(function(x){return new RegExp('\\b'+x+'\\s*V').test(v)});if(ph===1)vs=vs.filter(function(x){return x!==480});if(!vs.length)vs=(pp.vs||[240]).slice();return {a:am?+am[1]:0,need:pp.amp||0,ph:ph,vs:vs,pph:pp.ph||1,pvs:pp.vs||[],gear:pp.gear||[]}}
 if(f.k==='ph3')return {o:/nice/i.test(v)?1:/^\s*needed|^yes/i.test(v)?2:/not|^no/i.test(v)?0:-1};
 if(f.k==='roll'){var m=/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)/.exec(v),c=/^\s*(\d+)/.exec(v);return {n:/none/i.test(v)||!v?0:c&&!m||c&&m&&c.index<m.index&&+c[1]!==+m[1]?+c[1]:/^\s*two/i.test(v)?2:/^\s*three/i.test(v)?3:1,w:m?+m[1]:12,h:m?+m[2]:12}}
 if(f.k==='park')return {n:/none/i.test(v)?0:n[0]!=null?n[0]:-1};return {}}
function agPicSum(f,v){var q=agParse(f,v);if(!v)return '';
 if(f.k==='size')return q.lo===q.hi?agF(q.lo)+' sq ft':agF(q.lo)+' – '+agF(q.hi);if(f.k==='height')return q.h+' ft +';if(f.k==='service')return q.a?q.a+' A · '+(q.ph===3?'3-phase · ':'')+q.vs.join(' / ')+' V':'';
 if(f.k==='ph3')return ['Not needed','Nice to have','Needed'][q.o]||'';if(f.k==='roll')return q.n?(q.n>1?q.n+' × ':'')+fmt(q.w)+' × '+fmt(q.h)+' ft':'None';if(f.k==='park')return q.n<0?'':q.n?q.n+' space'+(q.n>1?'s':''):'None';return ''}
// …and numbers back into the words the report uses
function agFmt(f,q){if(f.k==='size')return q.lo===q.hi?agF(q.lo)+' sq ft':agF(q.lo)+'–'+agF(q.hi)+' sq ft';if(f.k==='height')return q.h+' ft or more';
 if(f.k==='service'){var t1=agSvcTxt(q.a,q.ph,q.vs);return f.pl&&('About '+t1)===f.plan&&q.a===f.pl.amp?f.plan:t1}if(f.k==='ph3')return ['Not needed','Nice to have','Needed'][q.o];
 if(f.k==='roll')return q.n?(q.n===1?'One':q.n+', the biggest')+' at least '+fmt(q.w)+' × '+fmt(q.h)+' ft, grade level (drive-in)':'None needed';
 if(f.k==='park')return q.n?q.n+' space'+(q.n>1?'s':''):'None needed';return ''}
var AGSV=[100,200,300,400,600,800,1200];
function agPic(f,v){var q=agParse(f,v),C={size:'#2f7de1',height:'#2f7de1',service:'#c99200',ph3:'#c99200',roll:'#e5533d',park:'#e5533d'}[f.k],o='';
 if(f.k==='size'){var M=20000;q.lo=Math.min(q.lo,M);q.hi=Math.min(q.hi,M);q.p=Math.min(q.p,M);var W=300,x=function(s){return 16+s/M*(W-32)},y=30,stp=M>20000?10000:5000;
  for(var s=0;s<=M;s+=stp/2)o+='<line x1="'+x(s)+'" y1="'+(y+8)+'" x2="'+x(s)+'" y2="'+(y+12)+'" stroke="'+AGMUT+'"/>'+(s%stp?'':'<text x="'+x(s)+'" y="'+(y+24)+'" font-size="10" text-anchor="middle" fill="'+AGMUT+'">'+(s/1000)+'k</text>');
  var hd=function(s){return '<circle cx="'+x(s)+'" cy="'+y+'" r="9" fill="#fff" stroke="'+C+'" stroke-width="2.5"/><path d="M'+(x(s)-2)+' '+(y-3.5)+'v7M'+(x(s)+2)+' '+(y-3.5)+'v7" stroke="'+C+'" stroke-width="1.5"/>'};
  return '<svg viewBox="0 0 '+W+' 62" data-m="'+M+'"><rect x="16" y="'+(y-3)+'" width="'+(W-32)+'" height="6" rx="3" fill="#ece9e2"/><rect x="'+x(q.lo)+'" y="'+(y-3)+'" width="'+Math.max(0,x(q.hi)-x(q.lo))+'" height="6" fill="'+C+'"/>'+o+
   '<line x1="'+x(q.p)+'" y1="'+(y-15)+'" x2="'+x(q.p)+'" y2="'+(y+3)+'" stroke="#d63031" stroke-width="1.6"/><text x="'+Math.min(W-30,Math.max(30,x(q.p)))+'" y="'+(y-18)+'" font-size="10" text-anchor="middle" fill="#d63031">plan '+agF(q.p)+'</text>'+hd(q.lo)+(q.hi!==q.lo?hd(q.hi):'')+'</svg>'}
 if(f.k==='height'){var M2=Math.max(20,Math.ceil((Math.max(q.h,q.low)+5)/4)*4),W2=300,H2=112,fl=H2-10,tp=16,Y=function(h){return fl-h/M2*(fl-tp)},yy=Y(q.h),sc=(fl-tp)/M2,ly=Y(q.low);
  o='<line x1="4" y1="'+tp+'" x2="'+(W2-4)+'" y2="'+tp+'" stroke="'+AGMUT+'" stroke-dasharray="4 3"/><text x="'+(W2-6)+'" y="'+(tp-4)+'" font-size="9.5" text-anchor="end" fill="'+AGMUT+'">'+M2+' ft</text>'+
   '<rect x="60" y="'+yy+'" width="200" height="'+(fl-yy)+'" fill="'+C+'" fill-opacity=".14"/>';
  if(q.low)o+='<rect x="150" y="'+ly+'" width="70" height="'+(fl-ly)+'" rx="3" fill="#f3f1ec" stroke="'+AGMUT+'"/><line x1="60" y1="'+ly+'" x2="260" y2="'+ly+'" stroke="#d63031" stroke-width="1.3" stroke-dasharray="3 3"/><text x="64" y="'+(ly+11)+'" font-size="9" fill="#d63031">'+esc(q.lowN.toLowerCase())+' '+fmt(q.low)+' ft</text>';
  o+='<line x1="2" y1="'+fl+'" x2="'+(W2-2)+'" y2="'+fl+'" stroke="#3a3936" stroke-width="2.5"/><g fill="'+AGMUT+'"><circle cx="30" cy="'+(fl-5.4*sc)+'" r="'+(.5*sc)+'"/><rect x="'+(30-.42*sc)+'" y="'+(fl-4.8*sc)+'" width="'+(.84*sc)+'" height="'+(4.8*sc)+'" rx="'+(.35*sc)+'"/></g>'+
   '<line x1="60" y1="'+yy+'" x2="260" y2="'+yy+'" stroke="'+C+'" stroke-width="3"/><circle cx="110" cy="'+yy+'" r="9" fill="#fff" stroke="'+C+'" stroke-width="2.4"/><path d="M106.5 '+(yy-1.5)+'l3.5-3.5 3.5 3.5M106.5 '+(yy+1.5)+'l3.5 3.5 3.5-3.5" stroke="'+C+'" stroke-width="1.6" fill="none"/>'+
   '<text x="266" y="'+(yy+4)+'" font-size="11" font-weight="700" fill="'+AGINK+'">'+q.h+' ft</text>';
  return '<svg viewBox="0 0 '+W2+' '+H2+'" data-m="'+M2+'">'+o+'</svg>'}
 if(f.k==='service'){var Wd=240,cx=120,cy=104,R=82,ix=function(a){if(a<=AGSV[0])return 0;for(var i=0;i<AGSV.length-1;i++)if(a<=AGSV[i+1])return i+(a-AGSV[i])/(AGSV[i+1]-AGSV[i]);return AGSV.length-1},
  ang=function(i){return Math.PI*(1-i/(AGSV.length-1))},pt=function(i,r){return [cx+Math.cos(ang(i))*r,cy-Math.sin(ang(i))*r]},arc=function(i0,i1,col){var a=pt(i0,R),b=pt(i1,R);return i1<=i0?'':'<path d="M'+a+'A'+R+' '+R+' 0 0 1 '+b+'" fill="none" stroke="'+col+'" stroke-width="10" stroke-linecap="round"/>'};
  var vi=q.a?ix(q.a):0;o=arc(0,AGSV.length-1,'#ece9e2')+(q.a?arc(0,vi,C):'');AGSV.forEach(function(s,i){var p=pt(i,R+16),on=q.a===s;o+='<text x="'+p[0]+'" y="'+(p[1]+3.5)+'" font-size="10" text-anchor="middle" fill="'+(on?AGINK:AGMUT)+'" font-weight="'+(on?700:400)+'">'+s+'</text>'});
  if(q.need){var np=pt(ix(q.need),R);o+='<circle cx="'+np[0]+'" cy="'+np[1]+'" r="4.5" fill="#d63031" stroke="#fff" stroke-width="1.5"/>'}
  if(q.a){var nd=pt(vi,R-16);o+='<line x1="'+cx+'" y1="'+cy+'" x2="'+nd[0]+'" y2="'+nd[1]+'" stroke="'+AGINK+'" stroke-width="3" stroke-linecap="round"/>'}
  return '<svg viewBox="0 0 '+Wd+' 126" class="agdial">'+o+'<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="'+AGINK+'"/>'+(q.need?'<text x="'+cx+'" y="'+(cy+19)+'" font-size="10" text-anchor="middle" fill="#d63031">● your plan needs about '+q.need+' A</text>':'')+'</svg>'+
  '<div class="agvlab">Phase</div><div class="agseg agphase">'+[1,3].map(function(n){return '<button type="button" data-ph1="'+n+'" class="'+(q.ph===n?'on':'')+'">'+(n===1?'Single-phase':'Three-phase')+(n===q.pph?'<small>plan</small>':'')+'</button>'}).join('')+'</div>'+
  '<div class="agvlab"><span>Voltages that work</span><span>tick all that are OK</span></div><div class="agvchk">'+[240,208,480].map(function(x){var dis=x===480&&q.ph===1,on=q.vs.indexOf(x)>=0&&!dis,sub=x===480?'three-phase only':x===208&&q.ph===1?'less heat / power':q.pvs.indexOf(x)>=0?'plan':'';if(x===240&&q.pvs[0]===240)sub='plan';
   return '<button type="button" data-vv="'+x+'" class="'+(on?'on':'')+(dis?' dis':'')+'"'+(dis?' disabled':'')+'><i></i><span>'+x+' V'+(sub?'<small>'+sub+'</small>':'')+'</span></button>'}).join('')+'</div>'+
  (q.ph===1&&q.gear.length?'<div class="agvnote">'+(q.vs.indexOf(208)>=0?'Your 240 V gear also runs on 208 V, just a little weaker. Ticking both widens the search.':'Your 240 V gear would also run on 208 V, just a little weaker. Tick 208 V to widen the search.')+'</div>':'')}
 if(f.k==='ph3')return '<div class="agseg">'+['No','Nice to have','Yes'].map(function(l,i){return '<button type="button" data-ph="'+i+'" class="'+(q.o===i?'on':'')+'">'+l+'</button>'}).join('')+'</div>';
 if(f.k==='roll'){var W3=300,H3=118,fl3=H3-8,s3=(H3-30)/18,cx3=W3/2,dw=q.w*s3,dh=q.h*s3,x0=cx3-dw/2,t0=fl3-dh,on3=q.n>0;
  o='<rect x="'+x0+'" y="'+t0+'" width="'+dw+'" height="'+dh+'" fill="'+(on3?C:'#fff')+'" fill-opacity="'+(on3?.12:1)+'" stroke="'+(on3?C:AGMUT)+'" stroke-width="2"'+(on3?'':' stroke-dasharray="5 4"')+'/>';
  if(on3)for(var i3=1.5;i3<q.h;i3+=1.5)o+='<line x1="'+x0+'" y1="'+(t0+i3*s3)+'" x2="'+(x0+dw)+'" y2="'+(t0+i3*s3)+'" stroke="'+C+'" stroke-opacity=".3"/>';
  o+='<g fill="#f3f1ec" stroke="'+AGMUT+'" stroke-width="1.2"><rect x="'+(cx3-3.35*s3)+'" y="'+(fl3-6.3*s3)+'" width="'+(6.7*s3)+'" height="'+(5*s3)+'" rx="'+(.6*s3)+'"/><rect x="'+(cx3-2.6*s3)+'" y="'+(fl3-5.8*s3)+'" width="'+(5.2*s3)+'" height="'+(1.7*s3)+'" rx="2"/><rect x="'+(cx3-3.2*s3)+'" y="'+(fl3-1.4*s3)+'" width="'+(1.2*s3)+'" height="'+(1.4*s3)+'" fill="'+AGMUT+'"/><rect x="'+(cx3+2*s3)+'" y="'+(fl3-1.4*s3)+'" width="'+(1.2*s3)+'" height="'+(1.4*s3)+'" fill="'+AGMUT+'"/></g>'+
   '<line x1="2" y1="'+fl3+'" x2="'+(W3-2)+'" y2="'+fl3+'" stroke="#3a3936" stroke-width="2.5"/>'+
   '<text x="'+cx3+'" y="'+(t0-6)+'" font-size="11" font-weight="700" text-anchor="middle" fill="'+(on3?AGINK:AGMUT)+'">'+fmt(q.w)+' ft wide</text><text x="'+(x0-6)+'" y="'+(t0+dh/2+4)+'" font-size="11" font-weight="700" text-anchor="end" fill="'+(on3?AGINK:AGMUT)+'">'+fmt(q.h)+' ft</text>'+
   '<circle cx="'+(x0+dw)+'" cy="'+t0+'" r="8" fill="#fff" stroke="'+(on3?C:AGMUT)+'" stroke-width="2.3"/><path d="M'+(x0+dw-3)+' '+(t0+3)+'l6-6M'+(x0+dw+.5)+' '+(t0-3)+'h2.5v2.5M'+(x0+dw-2.5)+' '+(t0+.5)+'v2.5h2.5" stroke="'+(on3?C:AGMUT)+'" stroke-width="1.4" fill="none"/>';
  return '<svg viewBox="0 0 '+W3+' '+H3+'" data-s="'+s3+'">'+o+'</svg><div class="agstep"><button type="button" data-rn="-1" aria-label="Fewer doors"'+(q.n?'':' disabled')+'>−</button><span>'+(q.n?q.n+' door'+(q.n>1?'s':''):'No roll-up door')+'</span><button type="button" data-rn="1" aria-label="More doors">+</button></div>'}
 if(f.k==='park'){var n=Math.max(0,q.n),tot=n>=12?24:12,per=12,w=300/per,r='';for(var i=0;i<tot;i++){var X=(i%per)*w,Yc=Math.floor(i/per)*(w*1.45+4),on=i<n;
   r+='<g data-car="'+i+'" transform="translate('+(X+w*.12)+','+(Yc+2)+')" style="cursor:pointer"><rect width="'+(w*.76)+'" height="'+(w*1.3)+'" rx="'+(w*.18)+'" fill="'+(on?C:'#fff')+'" stroke="'+(on?C:'#d9d5cc')+'" stroke-width="1.5"/><rect x="'+(w*.13)+'" y="'+(w*.26)+'" width="'+(w*.5)+'" height="'+(w*.26)+'" rx="2" fill="'+(on?'#fff':'#e6e2d9')+'" fill-opacity="'+(on?.55:1)+'"/></g>'}
  return '<svg viewBox="0 0 300 '+(Math.ceil(tot/per)*(w*1.45+4))+'">'+r+'</svg><small class="aghint">Tap a car to set how many'+(tot===12?' (fill the row for more)':'')+'</small>'}
 return ''}
function agFieldK(k){var F=agForm(agPlan());for(var i=0;i<F.length;i++)for(var j=0;j<F[i].f.length;j++)if(F[i].f[j].k===k)return F[i].f[j];return null}
function agPicDraw(f,v){var d=document.querySelector('#agdoc [data-pic="'+f.k+'"]'),s=document.getElementById('agcs-'+f.k);if(d)d.innerHTML=agPic(f,v);if(s)s.textContent=agPicSum(f,v)}
// show a value while dragging; on release, send it through the field so it saves like typing does
function agPicSet(f,q,commit){var v=agFmt(f,q),inp=document.getElementById('ag-'+f.k);if(inp)inp.value=v;agPicDraw(f,v);if(commit&&inp){inp.dispatchEvent(new Event('input'));agStage(true)}}
function agPicWire(){document.querySelectorAll('#agdoc [data-pic]').forEach(function(d){var k=d.dataset.pic,f=agFieldK(k);if(!f)return;
 var pos=function(e){var s=d.querySelector('svg'),b=s.getBoundingClientRect(),vb=s.viewBox.baseVal;return {x:(e.clientX-b.left)/b.width*vb.width,y:(e.clientY-b.top)/b.height*vb.height,s:s}},cur=null,which=null;
 d.addEventListener('click',function(e){var b=e.target.closest('button'),g=e.target.closest('[data-car]'),q=agParse(f,agVal(agFieldK(k)));
  if(b&&b.dataset.ph!=null)agPicSet(f,{o:+b.dataset.ph},1);
  else if(b&&b.dataset.ph1){if(!q.a)q.a=q.need||200;q.ph=+b.dataset.ph1;if(q.ph===1)q.vs=q.vs.filter(function(x){return x!==480});if(!q.vs.length)q.vs=[240,208];agPicSet(f,q,1)}
  else if(b&&b.dataset.vv){if(!q.a)q.a=q.need||200;var x=+b.dataset.vv,k2=q.vs.indexOf(x);if(k2>=0){if(q.vs.length>1)q.vs.splice(k2,1)}else q.vs.push(x);q.vs.sort(function(a,b){return (a===240?0:a===208?1:2)-(b===240?0:b===208?1:2)});agPicSet(f,q,1)}
  else if(b&&b.dataset.rn){q.n=Math.max(0,Math.min(9,q.n+ +b.dataset.rn));agPicSet(f,q,1)}
  else if(g){var i=+g.dataset.car;q.n=q.n===i+1?i:i+1;agPicSet(f,q,1)}});
 if(!/^(size|height|service|roll)$/.test(k))return;
 var at=function(e,q){var p=pos(e),M=+p.s.dataset.m;
  if(k==='size'){var stp=M>20000?500:250,v=Math.max(stp,Math.round((p.x-16)/(300-32)*M/stp)*stp);v=Math.min(M,v);if(!which&&q.lo===q.hi){q.lo=Math.floor(q.lo/stp)*stp;q.hi=Math.ceil(q.hi/stp)*stp}if(!which)which=q.lo===q.hi?(v<q.lo?'lo':'hi'):Math.abs(v-q.lo)<=Math.abs(v-q.hi)?'lo':'hi';q[which]=v;if(q.lo>q.hi){var t=q.lo;q.lo=q.hi;q.hi=t;which=which==='lo'?'hi':'lo'}}
  if(k==='height'){var fl=102,tp=16;q.h=Math.max(8,Math.min(M,Math.round((fl-p.y)/(fl-tp)*M)))}
  if(k==='service'){var a=Math.atan2(104-p.y,p.x-120);if(a<0)a=p.x<120?Math.PI:0;var i=Math.round((1-a/Math.PI)*(AGSV.length-1));q.a=AGSV[Math.max(0,Math.min(AGSV.length-1,i))]}
  if(k==='roll'){var s3=+p.s.dataset.s;q.w=Math.max(6,Math.min(24,Math.round(Math.abs(p.x-150)*2/s3)));q.h=Math.max(6,Math.min(18,Math.round((110-p.y)/s3)));if(!q.n)q.n=1}
  return q};
 d.addEventListener('pointerdown',function(e){if(e.target.closest('button,[data-car]')||!d.querySelector('svg'))return;var q=agParse(f,agVal(agFieldK(k)));which=null;AGDRAG=k;d.setPointerCapture(e.pointerId);cur=at(e,q);agPicSet(f,cur);e.preventDefault()});
 d.addEventListener('pointermove',function(e){if(AGDRAG!==k)return;cur=at(e,cur);agPicSet(f,cur)});
 var end=function(){if(AGDRAG!==k)return;AGDRAG=null;agPicSet(f,cur,1)};d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end)})}

// roll-up doors: always what the plan has (change them in Build)
function agDoorIc(w,h){var W=Math.max(12,Math.min(26,w*1.6)),H=Math.max(12,Math.min(26,h*1.6)),r='';for(var y=4;y<H-1;y+=4)r+='<line x1="1" y1="'+y+'" x2="'+(W-1)+'" y2="'+y+'" stroke="#e5533d" stroke-opacity=".35"/>';
 return '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><g transform="translate('+(15-W/2)+','+(29-H)+')"><rect x="1" y="1" width="'+(W-2)+'" height="'+(H-2)+'" fill="#fff3f1" stroke="#e5533d" stroke-width="1.6"/>'+r+'</g><line x1="0" y1="29.5" x2="30" y2="29.5" stroke="#3a3936" stroke-width="1.5"/></svg>'}
function agRoll(f){var dl=f.pl&&f.pl.doors||[],cls='agf agcd agroll'+(agChk(f)?' chk':'');
 return '<div class="'+cls+'" data-f="roll"><div class="agch"><label>'+f.lab+'<span class="agauto" title="From the plan"></span></label><b class="agcs">'+(dl.length?dl.length+' door'+(dl.length>1?'s':''):'None')+'</b></div>'+
  '<div class="agrl">'+(dl.length?dl.map(function(d){return '<div class="agrli">'+agDoorIc(d.w,d.h)+'<b>'+d.w+' × '+d.h+' ft</b><span>ground level, drive-in</span><small>'+esc(d.wall)+'</small></div>'}).join(''):'<div class="agrlnone">No roll-up doors in the plan</div>')+
  '<div class="agrlf"><span>'+esc(dl.length?(f.src?f.src+'. ':'')+'The report asks for doors at least this size.':f.src)+'</span><button type="button" class="lnk" id="ag-tobuild">Change in Build</button></div></div></div>'}
// Access and Utilities sit side by side
function agPair(H,F){var o='',i=0,PR={power:'util',access:'floor'};for(;i<H.length;i++){if(PR[F[i].id]&&F[i+1]&&F[i+1].id===PR[F[i].id]){o+='<div class="agpair">'+H[i]+H[i+1]+'</div>';i++}else o+=H[i]}return o}
// office / warehouse: worked out from the rooms in the plan, shown as a split bar
var AGRO={slab:1,heavy:1,drain:1,cut:1,flok:1,rest:1,water:1,hot:1,gas:1,exhaust:1};
function agRO(f){return '<div class="agf agro'+(agChk(f)?' chk':'')+'" data-f="'+f.k+'"><label>'+f.lab+'<span class="agauto" title="From the plan"></span></label><div class="agcell"><div class="agrov">'+(f.pl&&f.pl.need?'<span class="agneed">Needed</span>':'')+esc(f.plan)+'</div>'+(f.src?'<small class="agrosrc">'+esc(f.src)+'</small>':'')+'</div></div>'}
function agOW(f){var p=f.pl||{},sq=p.sq||1,ra=p.ra||0,pc=Math.round(ra/sq*100),wa=Math.max(0,sq-ra),F=function(n){return Math.round(n).toLocaleString()},nm=p.names||[];
 return '<div class="agf full agow" data-f="layout"><label>'+f.lab+'<span class="agauto" title="From the plan"></span></label><div class="agcell"><div class="agowb">'+(ra?'<div class="o" style="width:'+Math.max(pc,7)+'%">'+pc+'%</div>':'')+'<div class="w">'+(100-pc)+'%</div></div>'+
  '<div class="agowl"><span><i class="o"></i>Office <b>'+F(ra)+' sq ft</b></span><span><i class="w"></i>Warehouse <b>'+F(wa)+' sq ft</b></span></div>'+
  (nm.length?'<div class="agowc">'+nm.map(function(n){return '<em>'+esc(n)+'</em>'}).join('')+(p.n>nm.length?'<em class="x">+'+(p.n-nm.length)+' more</em>':'')+'</div>':'')+
  '<small class="agowf">'+(p.n?'From the rooms in your plan.':'No rooms in your plan, so it\'s all open warehouse.')+' Change them in Build.</small></div></div>'}
function agSvcTxt(a,ph,vs){return a+' A, '+(ph===3?'three-phase':'single-phase')+', '+vs.map(function(x){return x+' V'}).join(' or ')}
