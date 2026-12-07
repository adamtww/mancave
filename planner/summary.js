/* ---------------- Summary tab ----------------
   Read-only pages about the layout. Power: the plan with every outlet the app worked out, and the circuits beside it
   (tap one to see where it runs). Plumbing, Ventilation, Space and Costs come later. */
var SUM=false,SUMC=null,SUMP='power',sumVW=null,SSEL=null;
var SVC=[100,125,150,200,225,300,400,600,800,1000,1200,1600,2000];
function setSummary(on,quiet){if(SUM===on)return;gClear();if(on){if(EX.on)setExplore(false);if(BLD){BLD=false;document.body.classList.remove('building');selR=null;selD=null;selE=null;selW=null}
  sumVW={lv:VW.lv,md:VW.md};VW.lv='g';VW.md=SUMP==='power'?'p':'o';SSEL=null;sel=null;selO=null;selZ=null;selF=null;libV=null;SUMC=null}
 else{if(sumVW){VW.lv=sumVW.lv;VW.md='o'}else VW.md='o';SUMC=null;selO=null}
 SUM=on;document.body.classList.toggle('summary',on);sumTabs();if(!quiet){renderLib();render()}
 setTimeout(function(){window.dispatchEvent(new Event('resize'))},0)}
// the sub-tabs and legend sit over the plan
function sumTabs(){var st=document.querySelector('.stage');if(!st)return;var t=$('#sumtabs');if(!SUM){if(t)t.remove();var lg=$('#sumleg');if(lg)lg.remove();var ad=$('#agdoc');if(ad)ad.remove();var mn=document.querySelector('.main');if(mn)mn.classList.remove('agwide');return}
 if(!t){t=document.createElement('div');t.id='sumtabs';t.className='sumtabs';st.appendChild(t)}
 var P0=[['power','Power',1],['safety','Safety',1],['plumb','Plumbing',0],['vent','Ventilation',0],['space','Space',0],['cost','Costs',0],['agent','Report for agent',1]];
 t.innerHTML=P0.map(function(q){var n=q[0]==='safety'?safeIssues().length:0;return '<button data-p="'+q[0]+'" class="'+(q[0]===SUMP?'on':'')+(q[2]?'':' soon')+'"'+(q[2]?'':' disabled')+'>'+q[1]+(n?'<b class="sbadge">'+n+'</b>':'')+(q[2]?'':'<i>soon</i>')+'</button>'}).join('');
 t.querySelectorAll('button[data-p]').forEach(function(b){if(!b.disabled)b.onclick=function(){setSumPage(b.dataset.p)}});
 var lg=$('#sumleg');if(!lg){lg=document.createElement('div');lg.id='sumleg';lg.className='sumleg';st.appendChild(lg)}
 lg.style.display=SUMP==='power'?'':'none';agStage();lg.innerHTML='<span><i style="background:#2f7de1"></i>120V</span><span><i style="background:#e07b1f"></i>240V</span><span><i style="background:#b42336"></i>3-phase</span><span><i style="background:#5f5b52"></i>Wired in</span><span class="ro">Read only · tap a circuit or outlet</span>'}
function cLoad(c){var w=0;c.out.forEach(function(id){var o=outBy(id);if(o)w+=o.w||o.zw||0});return w}
function cCap(c){return c.V*c.A*(c.ph===3?1.732:1)}
function cWhat(c){if(c.zone){var o=outBy(c.out[0]);return o?[(o.zn||'')+' × '+(o.zf||'light')+' · light zone '+(o.zi||'')]:['Light zone']}
 var n={},order=[];P.items.forEach(function(it){if(c.out.indexOf(P.pw.links[it.u])<0)return;var nm=defOf(it).n;if(!n[nm]){n[nm]=0;order.push(nm)}n[nm]++});
 return order.length?order.map(function(k){return k+(n[k]>1?' ×'+n[k]:'')}):[c.gp?'Spare outlets':'Nothing plugged in yet']}
function cType(c){var o=outBy(c.out[0])||{};return c.ty==='hw'?{t:'Wired',col:'#5f5b52',bg:'#ece9e2'}:c.ph===3||(c.ty||'').slice(0,2)==='3p'?{t:'3-phase',col:'#b42336',bg:'#fbe3e3'}:c.V===240?{t:'240V',col:'#b3561a',bg:'#fdebdc'}:c.zone||c.feed?{t:'Ceiling',col:'#8a6510',bg:'#fff4d6'}:{t:'120V',col:'#1d5fb8',bg:'#e3eefc'}}
function svcCalc(){var tot=0,big=null,three=false;(P.pw?P.pw.circ:[]).forEach(function(c){var w=cLoad(c);tot+=w;if(c.ph===3)three=true;var a=w/(c.ph===3?1.732*208:c.V===240?240:240);if(!big||a>big.a)big={c:c,a:w/(c.V||120)}});
 var amps=tot/240,need=amps*1.25,svc=SVC.filter(function(v){return v>=need})[0]||Math.ceil(need/100)*100;return {w:tot,amps:amps,need:need,svc:svc,big:big,three:three}}
function sumSide(){if(!P.pw||!P.pw.circ.length)return '<div class="card"><span class="lab">Power</span><p class="muted" style="margin-top:8px">Nothing that uses power yet. Place objects in Design and the outlets and circuits they need are worked out here automatically.</p></div>';
 var s=svcCalc(),C=P.pw.circ,nOut=P.pw.outlets.length,ded=C.filter(function(c){return c.ded}).length,
  h='<div class="sumtiles"><div class="tile hi"><span>Service needed</span><b>'+s.svc+' A</b><small>'+Math.round(s.amps)+' A at 240 V + 25% growth</small></div><div class="tile"><span>Connected</span><b>'+(s.w>=1000?fmt(Math.round(s.w/100)/10)+' kW':Math.round(s.w)+' W')+'</b><small>'+C.length+' circuit'+(C.length>1?'s':'')+' · '+nOut+' outlet'+(nOut>1?'s':'')+'</small></div></div>'+
  '<p class="lab" style="margin:14px 2px 8px">Circuits</p>';
 C.forEach(function(c){var ty=cType(c),pc=Math.round(cLoad(c)/cCap(c)*100),on=SUMC===c.id,wh=cWhat(c);
  h+='<button class="scirc'+(on?' on':'')+'" data-c="'+c.id+'"><div class="sch"><b>C'+c.id+'</b><span class="v" style="color:'+ty.col+';background:'+ty.bg+'">'+ty.t+'</span><span class="sbr">'+(c.ty==='hw'?c.A+' A wired':c.A+' A'+(c.ded?' · own circuit':''))+'</span>'+(c.ty==='hw'?'<span class="sld">'+fmt(Math.round(cLoad(c)/100)/10)+' kW</span>':'<span class="sld"><span class="bar"><i style="width:'+Math.min(100,pc)+'%;background:'+(pc>80?'#e0a21b':'#2f9e6a')+'"></i></span>'+pc+'%</span>')+'</div>'+
   (on?'<div class="schips">'+wh.map(function(x){return '<span class="schp">'+esc(x)+'</span>'}).join('')+'</div>':'<div class="swh">'+esc(wh.join(', '))+'</div>')+'</button>'});
 var notes='';if(s.big&&s.big.a>50&&cLoad(s.big.c)/s.w>.35)notes+='<div class="snote r"><b>!</b><div><b>'+esc(cWhat(s.big.c)[0])+' needs '+Math.round(s.big.a)+' A on its own.</b> That one load is '+Math.round(cLoad(s.big.c)/s.w*100)+'% of the service.</div></div>';
 if(s.three)notes+='<div class="snote y"><b>i</b><div><b>3-phase equipment.</b> The building needs a 3-phase service, or a phase converter for those machines.</div></div>';
 var gf=P.items.filter(function(it){var c=defOf(it);return c&&pspec(c)&&((c.a||[]).indexOf('plumbing')>=0||/sink|vanity|toilet|bidet|shower|tub/i.test(c.n))}).length;if(gf)notes+='<div class="snote b"><b>i</b><div>'+gf+' load'+(gf>1?'s':'')+' near water need GFCI protection.</div></div>';
 notes+='<div class="snote b"><b>✓</b><div>Worked out automatically from what\'s placed. It updates every time something moves.</div></div>';
 return '<div class="card sumcard">'+h+'<div style="margin-top:12px">'+notes+'</div></div>'}
function sumWire(){document.querySelectorAll('#side .scirc').forEach(function(b){b.onclick=function(){var id=+b.dataset.c;SUMC=SUMC===id?null:id;render()}})}

/* ---------------- Summary → Safety ----------------
   Everything the safety checks found, in one list: warnings (tap one to see it on the plan), the safety items the
   layout needs (placed automatically or by hand) with a rough cost, and what was checked. Read-only, apart from the
   one-tap fixes the warnings offer. */
function setSumPage(p){SUMP=p;VW.md=p==='power'?'p':'o';SUMC=null;SSEL=null;sumTabs();render()}
var SKIND={hotwork:['Sparks near combustibles','#c2410c'],weldvent:['Welding ventilation','#a16207'],near:['Safety item won\'t fit','#b42336'],heatbelow:['Under a hanging heater','#c2410c'],hotabove:['Over a kiln or oven','#c2410c'],crane:['Crane path','#a16207'],sprink:['Too close to sprinklers','#1d4f91']};
function spName(sp){if(sp==='o'||!sp)return 'Open floor';var r=rBy(sp);return r?(r.n||'Room'):'Open floor'}
function sumSafeSide(){var I=safeIssues(),SI=P.items.filter(function(it){var c=defOf(it);return c&&provOf(c).length}),auto=SI.filter(isAutoS).length,
  lo=0,hi=0,grp={};SI.forEach(function(it){var c=defOf(it);if(c.cost){lo+=c.cost[0];hi+=c.cost[1]}var k=c.n;(grp[k]=grp[k]||[]).push(it)});
 var money=function(v){return '$'+(v>=10000?Math.round(v/1000)+'k':v.toLocaleString())};
 var h='<div class="sumtiles"><div class="tile'+(I.length?' warn':' ok')+'"><span>Warnings</span><b>'+I.length+'</b><small>'+(I.length?'tap one to see it':'nothing flagged')+'</small></div><div class="tile"><span>Safety items</span><b>'+SI.length+'</b><small>'+auto+' placed automatically</small></div></div>';
 if(I.length){h+='<p class="lab" style="margin:14px 2px 8px">Warnings</p>';
  I.forEach(function(q,i){var K=SKIND[q.k]||['Safety','#a16207'],on=SSEL===i;
   h+='<button class="scirc ssafe'+(on?' on':'')+'" data-i="'+i+'"><div class="sch"><span class="v" style="color:'+K[1]+';background:#fff4e8">'+K[0]+'</span><span class="sbr">'+esc(spName(q.sp))+'</span></div><div class="swh">'+esc(on?q.t:q.t.split('. ')[0]+'.')+'</div>'+
    (on&&q.k==='hotwork'?'<div class="sfix"><span class="btn sm" role="button" data-fix="curtain" data-a="'+q.a+'" data-b="'+q.b+'">Add a fire curtain</span></div>':'')+(on&&q.src?'<small class="ssrc">'+esc(q.src)+'</small>':'')+'</button>'})}
 h+='<p class="lab" style="margin:14px 2px 8px">Safety items</p>';
 if(!SI.length)h+='<p class="muted" style="font-size:13px">None needed yet.</p>';
 else{h+='<div class="sitems">'+Object.keys(grp).map(function(k){var a=grp[k],n=a.filter(isAutoS).length;return '<div class="srw"><span>'+esc(k)+(n===a.length?' <em class="ttag amb" style="font-weight:600">auto</em>':'')+'</span><b>× '+a.length+'</b></div>'}).join('')+'</div>';
  if(hi)h+='<div class="srw" style="margin-top:4px"><span class="muted">Rough cost</span><b>'+money(lo)+'–'+money(hi)+'</b></div>'}
 h+='<p class="lab" style="margin:14px 2px 8px">What\'s checked</p><ul class="schk">'+
  ['Fixed safety clearances around machines, booths, kilns and panels','Where things can go: outside walls for exhaust, no hot work on combustible floors, doorways clear','Sparks 35 ft from combustibles, unless a wall or fire curtain is between','Welding ventilation for the room\'s size and ceiling height','Extinguishers, eyewash stations, fume extractors and the main panel, placed automatically','Hanging heaters, kilns, crane paths and the 18 in sprinkler gap'].map(function(t){return '<li>'+t+'</li>'}).join('')+'</ul>'+
  '<div class="snote b"><b>i</b><div>A pre-check for planning, not a code review. The fire marshal (and your landlord) have the final say.</div></div>';
 return '<div class="card sumcard">'+h+'</div>'}
function sumSafeWire(){document.querySelectorAll('#side .ssafe').forEach(function(b){b.onclick=function(e){if(e.target.closest('[data-fix]'))return;var i=+b.dataset.i;SSEL=SSEL===i?null:i;render()}})}
// on the plan: every object involved in a warning gets an orange ring; the selected warning shows its zone and link
function drawSafeSum(k){var I=safeIssues(),o='',seen={};I.forEach(function(q,i){[q.a,q.b].concat(q.us||[]).forEach(function(u){if(!u||seen[u+'|'+(SSEL===i)])return;seen[u+'|'+(SSEL===i)]=1;var it=byU(u);if(!it)return;var b=ibox(it),on=SSEL===i;
  o+='<rect x="'+(b.x-.6)+'" y="'+(b.y-.6)+'" width="'+(b.w+1.2)+'" height="'+(b.d+1.2)+'" rx=".8" fill="'+(on?'rgba(220,38,38,.10)':'none')+'" stroke="'+(on?'#dc2626':'#ea580c')+'" stroke-width="'+((on?2.2:1.4)*k)+'" pointer-events="none"/>'})});
 var q=SSEL!=null&&I[SSEL];if(q&&q.a&&q.b&&byU(q.a)&&byU(q.b)){var a=ibox(byU(q.a)),b=ibox(byU(q.b));o+='<line x1="'+(a.x+a.w/2)+'" y1="'+(a.y+a.d/2)+'" x2="'+(b.x+b.w/2)+'" y2="'+(b.y+b.d/2)+'" stroke="#dc2626" stroke-width="'+(1.6*k)+'" stroke-dasharray="'+(3*k)+' '+(3*k)+'" pointer-events="none"/>';
  if(q.k==='hotwork'){var sv0=sel;sel=q.a;o=drawHaz(k)+o;sel=sv0}}
 return o}
