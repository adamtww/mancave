/* ---------------- Report for agent ----------------
   What a leasing agent needs to find the right building: worked out from the plan where it can be, plus the
   search details only your dad knows (area, budget, dates…), which are saved with the plan in P.ag.
   Each row can be marked Must, Nice or hidden; hidden rows stay out of the email text and the PDF. */
var AGF=[['area','Areas or towns','Orange County, within 25 min of Irvine'],['rent','Rent budget','$6,000–8,500 / mo'],['size','Size range','5,000–7,500 sq ft'],['move','Move in by','June 2027'],['park','Guest parking','8 spaces'],['hours','Busiest hours','Evenings and weekends']];
function AG(){return P.ag||(P.ag={rows:{}})}
function agShort(n){return String(n||'').replace(/ —.*| \(.*\)/,'')}
function agList(a,max){a=a.filter(function(v,i){return a.indexOf(v)===i});return a.length>max?a.slice(0,max).join(', ')+' and '+(a.length-max)+' more':a.join(', ')}
function agData(){var A=AG(),f=function(n){return Math.round(n).toLocaleString()},L=P.items.map(function(it){return defOf(it)}).filter(Boolean),fl=L.filter(function(c){return !c.ceiling}),
  has=function(t){return L.filter(function(c){return hasTag(c,t)})},nm=function(re,src){return (src||L).filter(function(c){return re.test(c.n)})},S=[],F=[];
 var sec=function(id,t,col,ic,rows){rows=rows.filter(Boolean);if(rows.length)S.push({id:id,t:t,col:col,ic:ic,rows:rows})},
  row=function(k,lab,val,src,def){var m=A.rows[k]||def||'';return {k:k,lab:lab,val:val,src:src,m:m}};
 // space
 var sq=P.room.w*P.room.d,ht=0,why='';fl.forEach(function(c){var n=needs(c),v=Math.max(c.h||0,n.ceil||0);if(v>ht){ht=v;why=c.n}});var clear=Math.max(10,Math.ceil(ht+1));
 var rooms=RM().map(function(r){return (r.n||'room').toLowerCase()});
 sec('space','Space','#2f7de1','<rect x="4" y="4" width="16" height="16" rx="2"/>',[
  row('size','Size',A.size?A.size+' (the plan is '+f(sq)+' sq ft)':f(sq)+' sq ft',A.size?'Your size range':'The building in the plan','must'),
  ht?row('height','Clear height',clear+' ft or more','Set by the '+agShort(why),'must'):null,
  row('layout','Layout',rooms.length?'Mostly open floor, with '+agList(rooms,5):'Open floor','Rooms in the plan','nice'),
  EW().length?row('windows','Windows','Some natural light',EW().length+' window'+(EW().length>1?'s':'')+' in the plan','nice'):null]);
 // power
 var sv=P.pw&&P.pw.circ&&P.pw.circ.length?svcCalc():null,W=0,three=false,big=[];L.forEach(function(c){if(!c.p)return;W+=+c.p[1]||0;if(pspec(c).ph===3)three=true;if(c.p[0]>=208&&(c.p[3]||(+c.p[1]||0)>=2000))big.push(agShort(c.n))});
 if(sv){three=three||sv.three}var svc=sv?sv.svc:(SVC.filter(function(v){return v>=W*1.25/240})[0]||Math.ceil(W*1.25/240/100)*100);
 sec('power','Power','#e0a400','<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',[
  W?row('service','Electrical service','About '+svc+' A at 240 V'+(three?', 3-phase':''),f(W/100)/10>0?(Math.round(W/100)/10)+' kW of equipment, with 25% headroom':'','must'):null,
  three?row('3ph','Three-phase power','Needed',agList(L.filter(function(c){return pspec(c).ph===3}).map(function(c){return agShort(c.n)}),3)+' run on it','must'):null,
  big.length?row('bigload','Big 240 V loads',agList(big,4),'Each needs its own circuit'):null]);
 // access
 var rolls=ED().filter(function(d){return d.k==='roll'}),veh=fl.filter(function(c){return /parking bay|motorcycle|car lift|post .*lift|scissor lift|\bboat\b|\btrailer\b/i.test(c.n)||/\bRV\b/.test(c.n)});
 var biggest=rolls.slice().sort(function(a,b){return b.len*eH(b)-a.len*eH(a)})[0];
 sec('access','Access and parking','#e5533d','<path d="M3 21V5h18v16"/><path d="M3 9h18M3 13h18M3 17h18"/>',[
  rolls.length?row('roll','Roll-up doors',(rolls.length===1?'One':rolls.length+', the biggest')+' at least '+fmt(biggest.len)+' × '+fmt(eH(biggest))+' ft, grade level (drive-in)',veh.length?'Vehicles inside need to drive in':'Roll-up doors in the plan','must'):null,
  veh.length?row('veh','Vehicles inside',agList(veh.map(function(c){return c.n.replace(/^Parking bay — /,'').replace(/ \(.*\)/,'')}),4),'In the plan'):null,
  A.park?row('park','Guest parking',A.park,'Your search details','nice'):null]);
 // utilities
 var wc=nm(/toilet|urinal/i,fl),sh=nm(/shower|tub/i,fl),wet=fl.filter(function(c){return needs(c).water&&!/toilet|urinal|shower|tub|sink —|vanity|pedestal sink|bidet/i.test(c.n)}),
  gas=fl.concat(L).filter(function(c){return /\bgas\b|propane/i.test(c.n)&&!/shield|cylinder|bottle|compressed|gas cage/i.test(c.n)}),
  hood=nm(/type i hood|hood/i,fl),exh=L.filter(function(c){return hasTag(c,'weld')||hasTag(c,'duct')||hasTag(c,'fume')||/spray booth|type i hood|kiln|dust collector/i.test(c.n)});
 sec('util','Utilities','#1f9d6b','<path d="M12 2.7s6 6.3 6 11.3a6 6 0 0 1-12 0c0-5 6-11.3 6-11.3z"/>',[
  wc.length||RM().some(function(r){return /bath|rest/i.test(r.n)})?row('rest','Restrooms',Math.max(1,wc.length)+(sh.length?' with a shower':''),'Bathroom fixtures in the plan','must'):null,
  wet.length?row('water','Water and drains',agList(wet.map(function(c){return agShort(c.n)}),4),'Objects that need plumbing','nice'):null,
  gas.length?row('gas','Natural gas',agList(gas.map(function(c){return agShort(c.n)}),3),'Gas appliances in the plan','nice'):null,
  exh.length?row('exhaust','Exhaust to outside',agList(exh.map(function(c){return agShort(c.n)}),4),'Fumes, smoke or dust that must be ducted out','must'):null]);
 // floor
 var lift=nm(/lift/i,fl).filter(function(c){return c.c==='Workshop'}),heavy=nm(/press|pallet rack|safe|hot tub|kiln|lathe|mill/i,fl);
 sec('floor','Floor','#7a5af5','<path d="M3 17h18M3 21h18M6 13l6-9 6 9"/>',[
  lift.length?row('slab','Concrete slab','4–6 in reinforced concrete where the lift goes',agShort(lift[0].n),'must'):null,
  heavy.length?row('heavy','Heavy point loads',agList(heavy.map(function(c){return agShort(c.n)}),3),'Check the slab rating'):null]);
 // things to check with the landlord or city
 if(nm(/\bbed\b|bunk|murphy/i,fl).length||RM().some(function(r){return /bed/i.test(r.n)}))F.push(['Sleeping on site','There\'s a bedroom in the plan. Many industrial and flex zones don\'t allow living quarters.']);
 var guests=L.filter(function(c){return c.c==='Lounge'||c.c==='Game Room'}).length;if(guests>=3)F.push(['Hosting guests','Bar, lounge and games. A large guest count can change the building\'s occupancy type, which brings exit and sprinkler rules.']);
 if(has('spark').length)F.push(['Welding and hot work',agList(has('spark').map(function(c){return agShort(c.n)}),2)+'. Some leases forbid it; the landlord\'s insurance may need to approve it.']);
 if(has('flam').length||has('vapor').length)F.push(['Flammable liquids','Fuel, solvents or finishes are stored or used. The fire marshal limits how much a building can hold.']);
 if(hood.length||nm(/commercial|fryer|charbroiler|deck pizza/i,fl).some(function(c){return c.c==='Kitchen'}))F.push(['Commercial kitchen','Needs a Type I hood with fire suppression and usually a grease trap.']);
 if(has('noise').length||nm(/drum|amp|subwoofer/i,fl).length)F.push(['Noise','Drums, machines or music'+(A.hours?' ('+A.hours.toLowerCase()+')':'')+'. Check the neighbours and the lease\'s quiet hours.']);
 F.push(['Alcohol',A.alc==='sold'?'Served or sold to guests, which needs a liquor licence and may affect zoning.':'Private use only, so no liquor licence.']);
 return {S:S,F:F}}
function agBrief(D){var A=AG(),g=function(k){for(var i=0;i<D.S.length;i++)for(var j=0;j<D.S[i].rows.length;j++){var r=D.S[i].rows[j];if(r.k===k&&r.m!=='hide')return r}return null},p=[];
 var sz=g('size'),ht=g('height'),rl=g('roll'),sv=g('service'),rs=g('rest'),gs=g('gas');
 p.push('Looking for '+(A.size||(sz?sz.val:''))+' of flex / light industrial space'+(A.area?' in '+A.area:''));
 var w=[];if(ht)w.push(ht.val.replace(' or more','+')+' clear height');if(rl){var one=/^One/.test(rl.val),dim=(rl.val.match(/at least ([^,]+?) ft/)||[])[1]||'';w.push((one?'a ':'')+dim+' ft grade-level roll-up door'+(one?'':'s'))}if(sv)w.push(sv.val.replace('About ','')+' power');if(rs){var nr=parseInt(rs.val,10)||1;w.push((nr===1?'a restroom':nr+' restrooms')+(/shower/.test(rs.val)?' with a shower':''))}if(gs)w.push('natural gas');
 return p[0]+(w.length?', with '+w.join(', '):'')+'.'+(A.rent?' Budget '+A.rent+(A.lease?' ('+A.lease+')':'')+'.':'')+(A.move?' Move in by '+A.move+'.':'')+(A.term?' Lease length '+A.term+'.':'')}
function agDoc(){var D=agData(),T=function(m){return m==='must'?'Must':m==='nice'?'Nice':m==='hide'?'Hidden':'—'};
 return '<div class="agin"><div class="aghd"><div><h2>Report for agent</h2><p>'+esc(P.name||'This plan')+' · what to look for in a building. Tap a Must / Nice tag to change it or hide the row.</p></div></div>'+
  '<div class="agbr"><b>The short version</b><p>'+esc(agBrief(D))+'</p></div>'+
  D.S.map(function(s){return '<section class="agsec"><h3><i style="background:'+s.col+'"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+s.ic+'</svg></i>'+s.t+'</h3>'+
   s.rows.map(function(r){return '<div class="agr'+(r.m==='hide'?' hid':'')+'"><span>'+r.lab+'</span><b>'+esc(r.val)+(r.src?'<small>'+esc(r.src)+'</small>':'')+'</b><button type="button" class="agm '+(r.m||'none')+'" data-k="'+r.k+'" title="Must, nice to have, or hidden">'+T(r.m)+'</button></div>'}).join('')+'</section>'}).join('')+
  (AG().notes?'<section class="agsec agnt"><h3><i style="background:#8a867c"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/></svg></i>Other notes</h3><p>'+esc(AG().notes).replace(/\n/g,'<br>')+'</p></section>':'')+
  (D.F.length?'<section class="agfl"><h3>⚠ Check with the landlord or city before signing</h3><ul>'+D.F.map(function(q){return '<li><b>'+esc(q[0])+'.</b> '+esc(q[1])+'</li>'}).join('')+'</ul></section>':'')+'</div>'}
function agText(){var D=agData(),o=['SPACE REQUIREMENTS — '+(P.name||'plan'),'',agBrief(D),''];
 D.S.forEach(function(s){var rs=s.rows.filter(function(r){return r.m!=='hide'});if(!rs.length)return;o.push(s.t.toUpperCase());rs.forEach(function(r){o.push('• '+r.lab+': '+r.val+(r.m==='must'?' (must have)':r.m==='nice'?' (nice to have)':''))});o.push('')});
 if(AG().notes){o.push('OTHER NOTES');o.push(AG().notes);o.push('')}
 if(D.F.length){o.push('TO CHECK WITH THE LANDLORD OR CITY');D.F.forEach(function(q){o.push('• '+q[0]+': '+q[1])});o.push('')}
 var A=AG(),ex=[['Areas',A.area],['Budget',A.rent&&(A.rent+(A.lease?' ('+A.lease+')':''))],['Lease length',A.term],['Move in by',A.move],['Busiest hours',A.hours]].filter(function(x){return x[1]});
 if(ex.length){o.push('SEARCH DETAILS');ex.forEach(function(x){o.push('• '+x[0]+': '+x[1])})}return o.join('\n').trim()}
function agSide(){var A=AG(),inp=function(k,lab,ph){return '<label class="fl">'+lab+'<input data-ag="'+k+'" value="'+esc(A[k]||'')+'" placeholder="'+esc(ph)+'" autocomplete="off"></label>'};
 return '<div class="card agside"><span class="lab">Search details</span><p class="muted" style="margin:2px 0 10px">What the plan can\'t tell an agent. Saved with this plan.</p>'+
  inp('area','Areas or towns',AGF[0][2])+'<div class="g2">'+inp('rent','Rent budget',AGF[1][2])+'<label class="fl">Lease type<select data-ag="lease"><option value="">Either</option>'+['NNN','Gross','Modified gross'].map(function(v){return '<option'+(A.lease===v?' selected':'')+'>'+v+'</option>'}).join('')+'</select></label></div>'+
  '<div class="g2"><label class="fl">Lease length<select data-ag="term"><option value="">Not sure</option>'+['1–2 years','3–5 years','5–10 years','Buy instead'].map(function(v){return '<option'+(A.term===v?' selected':'')+'>'+v+'</option>'}).join('')+'</select></label>'+inp('move','Move in by',AGF[3][2])+'</div>'+
  '<div class="g2">'+inp('size','Size range',AGF[2][2])+inp('park','Guest parking',AGF[4][2])+'</div>'+
  '<div class="fl">Alcohol<div class="seg2" role="radiogroup" aria-label="Alcohol"><label><input type="radio" name="agalc" value="private"'+(A.alc==='sold'?'':' checked')+'><span>Private use only</span></label><label><input type="radio" name="agalc" value="sold"'+(A.alc==='sold'?' checked':'')+'><span>Served or sold</span></label></div></div>'+
  inp('hours','Busiest hours',AGF[5][2])+'<label class="fl">Notes<textarea data-ag="notes" rows="4" placeholder="Anything else the agent should know: must be near the freeway, needs a yard for the trailer, would consider buying…">'+esc(A.notes||'')+'</textarea></label></div>'+
  '<div class="card agact"><button type="button" class="btn pri" id="ag-copy">Copy for email</button><button type="button" class="btn" id="ag-pdf">Download PDF</button></div>'}
function agSave(){persist();var d=$('#agdoc');if(d){var st=d.scrollTop;d.innerHTML=agDoc();d.scrollTop=st;agDocWire()}}
function agSideWire(){var tm=0;document.querySelectorAll('#side [data-ag]').forEach(function(el){var ev=el.tagName==='SELECT'?'onchange':'oninput';if(el.tagName==='TEXTAREA')el.onblur=function(){AG().notes=el.value.trim();agSave()};el[ev]=function(){AG()[el.dataset.ag]=el.value.trim();clearTimeout(tm);tm=setTimeout(agSave,el.tagName==='SELECT'?0:400)}});
 document.querySelectorAll('#side input[name=agalc]').forEach(function(el){el.onchange=function(){AG().alc=el.value;agSave()}});
 var c=$('#ag-copy');if(c)c.onclick=function(){var t=agText();(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('Copied. Paste it into an email to the agent.')}).catch(function(){var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('Copied. Paste it into an email to the agent.')}catch(_){toast('Couldn\'t copy on this device')}ta.remove()})};
 var p=$('#ag-pdf');if(p)p.onclick=agPdf}
function agDocWire(){document.querySelectorAll('#agdoc .agm').forEach(function(b){b.onclick=function(){var A=AG(),k=b.dataset.k,D=agData(),cur=null;D.S.forEach(function(s){s.rows.forEach(function(r){if(r.k===k)cur=r.m})});
  var nx={must:'nice',nice:'hide',hide:'must','':'must'}[cur||''];A.rows[k]=nx;agSave()}})}
// the PDF: the same summary without the hidden rows, printed from a frame (choose "Save as PDF")
function agPdf(){var fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(fr);
 var css=$('#agcss')?$('#agcss').textContent:'';var html=agDoc().replace(/<div class="agr hid">[\s\S]*?<\/button><\/div>/g,'').replace(/<button type="button" class="agm[^>]*>[^<]*<\/button>/g,'').replace(/ Tap a Must \/ Nice tag to change it or hide the row\./,'');
 var A=AG(),ex=[['Areas',A.area],['Budget',A.rent&&(A.rent+(A.lease?' ('+A.lease+')':''))],['Lease length',A.term],['Move in by',A.move],['Guest parking',A.park],['Busiest hours',A.hours]].filter(function(x){return x[1]});
 if(ex.length)html=html.replace('</div><section','</div><section class="agsec"><h3>Search details</h3>'+ex.map(function(x){return '<div class="agr"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></div>'}).join('')+'</section><section');
 var dc=fr.contentDocument;dc.open();dc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+esc((P.name||'Plan')+' — report for agent')+'</title><style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#2b2a27;margin:28px;font-size:13px}'+css+'.agin{max-width:none}.agsec,.agfl,.agbr{break-inside:avoid}</style></head><body>'+html+'</body></html>');dc.close();
 setTimeout(function(){try{fr.contentWindow.focus();fr.contentWindow.print()}catch(_){toast('Printing isn\'t available here')}setTimeout(function(){fr.remove()},60000)},250)}
function agStage(){var st=document.querySelector('.stage'),d=$('#agdoc');if(!(SUM&&SUMP==='agent')||!st){if(d)d.remove();return}
 if(!d){d=document.createElement('div');d.id='agdoc';d.className='agdoc';st.appendChild(d)}var top=d.scrollTop;d.innerHTML=agDoc();d.scrollTop=top;agDocWire()}
