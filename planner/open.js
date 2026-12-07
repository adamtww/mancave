/* ---------------- Open a plan (list on the left, big preview on the right) ----------------
   The list comes from GET /api/spaces, which also sends each save's building size, rooms, areas and object count,
   so previews draw without loading every plan. Saves with the same name sit together as one row ("3 saves");
   the newest is shown, and the older ones can be picked under the preview. */
var OPN=null,OPNI={x:'<path d="M6 6l12 12M18 6L6 18"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',plus:'<path d="M12 5v14M5 12h14"/>'};
function opnIc(n){return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'+OPNI[n]+'</svg>'}   // {all:[saves], groups:[{name,saves}], gi, si, q, mode:''|'rename'|'del', busy}
function opnWhen(s){var d=new Date(String(s||'').replace(' ','T')+'Z');if(isNaN(d))return s||'';var now=new Date(),t=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),
 day=function(x){return new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()},dd=Math.round((day(now)-day(d))/864e5);
 return dd===0?'Today, '+t:dd===1?'Yesterday, '+t:d.toLocaleDateString([],{month:'short',day:'numeric',year:d.getFullYear()===now.getFullYear()?undefined:'numeric'})+', '+t}
function opnAgo(s){var d=new Date(String(s||'').replace(' ','T')+'Z'),m=Math.round((Date.now()-d)/6e4);if(isNaN(m))return '';
 return m<1?'Just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':m<2880?'Yesterday':m<10080?Math.round(m/1440)+' days ago':opnWhen(s).split(',')[0]}
// a little drawing of the plan: building outline, open floor areas tinted by theme, rooms on top
function opnSvg(s,big){var W=+(s.w||0),D=+(s.d||0);if(!(W>0&&D>0))return '<svg viewBox="0 0 10 8" aria-hidden="true"></svg>';
 var sw=Math.max(W,D)/(big?160:40),o='<svg viewBox="'+(-sw)+' '+(-sw)+' '+(W+2*sw)+' '+(D+2*sw)+'" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><rect x="0" y="0" width="'+W+'" height="'+D+'" fill="#fff"/>';
 (s.themes||[]).forEach(function(t){var c=typeof thCol==='function'?thCol(t.th):'#8a8fa8';o+='<rect x="'+t.x+'" y="'+t.y+'" width="'+t.w+'" height="'+t.d+'" fill="'+c+'" fill-opacity=".22"/>'});
 (s.rooms||[]).forEach(function(r){o+='<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.d+'" fill="#efece4" fill-opacity=".55" stroke="#26251f" stroke-width="'+(sw*.45)+'"/>'});
 (s.themes||[]).forEach(function(t){if((s.rooms||[]).some(function(r){return Math.abs(r.x-t.x)<.01&&Math.abs(r.y-t.y)<.01&&Math.abs(r.w-t.w)<.01&&Math.abs(r.d-t.d)<.01})){var c=typeof thCol==='function'?thCol(t.th):'#8a8fa8';o+='<rect x="'+t.x+'" y="'+t.y+'" width="'+t.w+'" height="'+t.d+'" fill="'+c+'" fill-opacity=".28"/>'}});
 if(big)(s.rooms||[]).forEach(function(r){if(!r.n||r.w<W*.09||r.d<D*.06)return;var fs=Math.min(r.w/Math.max(4,r.n.length)*1.5,r.d*.32,Math.max(W,D)/28);o+='<text x="'+(r.x+r.w/2)+'" y="'+(r.y+r.d/2)+'" font-size="'+fs+'" text-anchor="middle" dominant-baseline="middle" fill="#3d3b35" font-family="Inter,system-ui,sans-serif" font-weight="600">'+esc(r.n)+'</text>'});
 return o+'<rect x="0" y="0" width="'+W+'" height="'+D+'" fill="none" stroke="#26251f" stroke-width="'+(sw*1.4)+'"/></svg>'}
function opnSize(s){return s.w&&s.d?fmt(+s.w)+' × '+fmt(+s.d)+' ft':'—'}
function opnGroup(){var q=(OPN.q||'').trim().toLowerCase(),by={},out=[];OPN.all.forEach(function(s){if(q&&s.name.toLowerCase().indexOf(q)<0)return;var k=s.name.toLowerCase();if(!by[k]){by[k]={name:s.name,saves:[]};out.push(by[k])}by[k].saves.push(s)});OPN.groups=out;if(OPN.gi>=out.length)OPN.gi=Math.max(0,out.length-1);if(OPN.gi<0)OPN.gi=0;var g=out[OPN.gi];if(!g||OPN.si>=g.saves.length)OPN.si=0}
function opnCur(){var g=OPN&&OPN.groups[OPN.gi];return g?g.saves[OPN.si]||g.saves[0]:null}
function openPlans(){if(!tok){toast('Sign in first to load saved plans');return}api('GET','/api/spaces').then(function(j){OPN={all:j.spaces||[],gi:0,si:0,q:'',mode:''};opnGroup();var d=$('#d-open');d.className='opn-d';opnDraw();d.onclose=function(){OPN=null;d.innerHTML=''};modal(d);var f=d.querySelector('#opn-q');if(f&&!TOUCH)f.focus()}).catch(function(e){toast(e.message)})}
function opnDraw(keepList){var d=$('#d-open');if(!OPN)return;var c=opnCur(),g=OPN.groups[OPN.gi];
 var list=OPN.groups.length?OPN.groups.map(function(x,i){var s=x.saves[0];return '<button class="opn-it'+(i===OPN.gi?' on':'')+'" data-g="'+i+'"><span class="opn-th">'+opnSvg(s)+'</span><span class="opn-tx"><b>'+esc(x.name)+'</b><small>'+esc(opnAgo(s.updated_at))+(x.saves.length>1?' · '+x.saves.length+' saves':'')+'</small></span></button>'}).join('')
  :'<p class="opn-none">'+(OPN.all.length?'No plans match “'+esc(OPN.q)+'”.':'No saved plans yet.')+'</p>';
 var right='';
 if(c){var saves=g.saves.length>1?'<div class="opn-saves"><span>Saves</span>'+g.saves.map(function(s,i){return '<button class="opn-sv'+(i===OPN.si?' on':'')+'" data-s="'+i+'">'+esc(opnWhen(s.updated_at))+(i===0?' · newest':'')+'</button>'}).join('')+'</div>':'';
  var acts=OPN.mode==='rename'?'<form class="opn-acts" id="opn-ren"><label class="opn-lab" for="opn-nm">New name</label><input id="opn-nm" maxlength="80" value="'+esc(c.name)+'"><button type="button" class="btn" data-a="cancel">Cancel</button><button class="btn pri">Save name</button></form>'
   :OPN.mode==='del'?'<div class="opn-acts opn-warn"><span>Delete this save of “'+esc(c.name)+'” ('+esc(opnWhen(c.updated_at))+')? This can’t be undone.</span><button class="btn" data-a="cancel">Keep it</button><button class="btn opn-red" data-a="del2">Delete</button></div>'
   :'<div class="opn-acts"><button class="btn" data-a="ren">Rename</button><button class="btn" data-a="copy">Make a copy</button><button class="btn opn-dl" data-a="del">Delete</button><span class="opn-sp"></span><button class="btn pri opn-go" data-a="open">Load plan</button></div>';
  right='<div class="opn-pv">'+opnSvg(c,1)+'</div><div class="opn-info"><div class="opn-hd"><h3>'+esc(c.name)+'</h3><span>Saved '+esc(opnWhen(c.updated_at))+'</span></div>'+
   '<div class="opn-st"><div><small>Building</small><b>'+opnSize(c)+'</b></div><div><small>Rooms</small><b>'+((c.rooms||[]).length||'Open floor')+'</b></div><div><small>Objects</small><b>'+(c.objs!=null?c.objs:'—')+'</b></div></div>'+saves+'</div><div class="opn-gap"></div>'+acts}
 else right='<div class="opn-empty">'+(OPN.all.length?'Pick a plan on the left.':'Plans you save show up here.')+'</div>';
 if(keepList&&d.querySelector('.opn-l')){d.querySelector('.opn-list').innerHTML=list;d.querySelector('.opn-r').innerHTML='<button class="opn-x" data-a="close" aria-label="Close">'+opnIc('x')+'</button>'+right}
 else d.innerHTML='<div class="opn"><div class="opn-l"><div class="opn-top"><h2>Load a plan</h2><label class="opn-s">'+opnIc('search')+'<input id="opn-q" placeholder="Search" aria-label="Search plans" value="'+esc(OPN.q)+'"></label></div><div class="opn-list">'+list+'</div><div class="opn-foot"><button class="opn-new" data-a="new">'+opnIc('plus')+' New plan</button></div></div>'+
  '<div class="opn-r"><button class="opn-x" data-a="close" aria-label="Close">'+opnIc('x')+'</button>'+right+'</div></div>';
 opnWire()}
function opnWire(){var d=$('#d-open');
 d.querySelectorAll('.opn-it').forEach(function(b){b.onclick=function(){OPN.gi=+b.dataset.g;OPN.si=0;OPN.mode='';opnDraw(1)};b.ondblclick=function(){OPN.gi=+b.dataset.g;OPN.si=0;opnOpen()}});
 d.querySelectorAll('.opn-sv').forEach(function(b){b.onclick=function(){OPN.si=+b.dataset.s;OPN.mode='';opnDraw(1)}});
 var q=d.querySelector('#opn-q');if(q)q.oninput=function(){OPN.q=q.value;OPN.gi=0;OPN.si=0;OPN.mode='';opnGroup();opnDraw(1)};
 d.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(e){e.preventDefault();opnAct(b.dataset.a)}});
 var f=d.querySelector('#opn-ren');if(f){var nm=f.querySelector('#opn-nm');nm.focus();nm.select();f.onsubmit=function(e){e.preventDefault();opnRename(nm.value)}}}
function opnAct(a){var c=opnCur(),d=$('#d-open');if(OPN.busy)return;
 if(a==='close'){d.close();return}
 if(a==='new'){d.close();$('#b-new').click();return}
 if(a==='cancel'){OPN.mode='';opnDraw(1);return}
 if(!c)return;
 if(a==='open')opnOpen();
 else if(a==='ren'){OPN.mode='rename';opnDraw(1)}
 else if(a==='del'){OPN.mode='del';opnDraw(1)}
 else if(a==='del2'){OPN.busy=1;api('DELETE','/api/spaces/'+c.id).then(function(){OPN.busy=0;OPN.mode='';OPN.all=OPN.all.filter(function(s){return s.id!==c.id});if(P.id===c.id)P.id=null;OPN.si=0;opnGroup();opnDraw(1);toast('Deleted')}).catch(function(e){OPN.busy=0;toast(e.message)})}
 else if(a==='copy'){OPN.busy=1;api('GET','/api/spaces/'+c.id).then(function(r){var nm=(c.name+' copy').slice(0,80);return api('POST','/api/spaces',{name:nm,data:r.space.data}).then(function(j){return api('GET','/api/spaces').then(function(l){OPN.busy=0;OPN.all=l.spaces||[];opnGroup();var gi=-1;OPN.groups.forEach(function(g,i){if(g.saves.some(function(s){return s.id===j.id}))gi=i});OPN.gi=Math.max(0,gi);OPN.si=0;OPN.mode='';opnDraw(1);toast('Made “'+nm+'”')})})}).catch(function(e){OPN.busy=0;toast(e.message)})}}
function opnRename(v){var c=opnCur(),nm=String(v||'').trim();if(!c||!nm){OPN.mode='';opnDraw(1);return}OPN.busy=1;
 api('PUT','/api/spaces/'+c.id,{name:nm}).then(function(){OPN.busy=0;c.name=nm;if(P.id===c.id){P.name=nm;var r=$('#rname');if(r)r.value=nm}OPN.mode='';opnGroup();OPN.groups.forEach(function(g,i){g.saves.forEach(function(s,k){if(s.id===c.id){OPN.gi=i;OPN.si=k}})});opnDraw(1);toast('Renamed')}).catch(function(e){OPN.busy=0;toast(e.message)})}
function opnOpen(){var c=opnCur(),d=$('#d-open');if(!c)return;OPN.busy=1;api('GET','/api/spaces/'+c.id).then(function(r){d.close();loadPlan(r.space.data,r.space.id,r.space.name)}).catch(function(e){if(OPN)OPN.busy=0;toast(e.message)})}

/* ---------------- Manage users (the library owner only) ---------------- */
var USR=null;   // {list, mode:{k:'pw'|'rm', id}, err, busy}
function openUsers(){var d=$('#d-open');d.className='usr-d';USR={list:null,mode:null,err:''};usrDraw();d.onclose=function(){USR=null;d.innerHTML=''};modal(d);usrLoad()}
function usrLoad(){api('GET','/api/users').then(function(j){if(!USR)return;USR.list=j.users||[];usrDraw()}).catch(function(e){if(!USR)return;USR.list=[];USR.err=e.message;usrDraw()})}
function usrPlural(n,w){return n+' '+w+(n===1?'':'s')}
function usrDraw(){var d=$('#d-open');if(!USR)return;
 var rows=USR.list===null?'<p class="opn-none">Loading…</p>':USR.list.map(function(u){var mine=me&&u.id===me.id,m=USR.mode&&USR.mode.id===u.id?USR.mode.k:'';
  var act=m==='pw'?'<form class="usr-act" data-f="pw" data-id="'+u.id+'"><label class="opn-lab" for="usr-pw">New password for '+esc(u.username)+'</label><input id="usr-pw" type="text" autocomplete="off" minlength="6" placeholder="At least 6 characters"><button type="button" class="btn" data-a="cancel">Cancel</button><button class="btn pri">Set password</button></form>'
   :m==='rm'?'<div class="usr-act opn-warn"><span>Remove <b>'+esc(u.username)+'</b>? Their '+usrPlural(u.spaces||0,'plan')+', room-planner layouts, groups and own objects are deleted too. This can’t be undone.</span><button class="btn" data-a="cancel">Keep</button><button class="btn opn-red" data-a="rm2" data-id="'+u.id+'">Remove</button></div>'
   :'<div class="usr-btns"><button class="btn" data-a="pw" data-id="'+u.id+'">Reset password</button>'+(mine?'':'<button class="btn opn-dl" data-a="rm" data-id="'+u.id+'">Remove</button>')+'</div>';
  return '<div class="usr-row'+(m?' on':'')+'"><div class="usr-av" aria-hidden="true">'+esc(u.username.slice(0,1).toUpperCase())+'</div><div class="usr-tx"><b>'+esc(u.username)+(u.is_admin?' <em>can manage users</em>':'')+(mine?' <em>you</em>':'')+'</b><small>'+usrPlural(u.spaces||0,'plan')+' · '+usrPlural(u.layouts||0,'room-planner layout')+' · added '+esc(opnWhen(u.created_at).split(',')[0])+'</small></div>'+act+'</div>'}).join('');
 d.innerHTML='<div class="usr"><div class="usr-hd"><h2>Users</h2><button class="opn-x" data-a="close" aria-label="Close" style="position:static">'+opnIc('x')+'</button></div>'+
  '<form class="usr-new" id="usr-new"><h3>Add a person</h3><div class="usr-fields"><label class="sil">Username<input id="nu-u" autocapitalize="off" spellcheck="false" placeholder="e.g. dad" required></label><label class="sil">Password<input id="nu-p" type="text" autocomplete="off" placeholder="At least 6 characters" required></label></div>'+
  '<div class="usr-fr"><label class="usr-chk"><input type="checkbox" id="nu-a"> Can manage users</label><span class="usr-sp"></span><button class="btn pri">'+opnIc('plus')+' Add</button></div></form>'+
  '<p class="sie usr-err" role="alert">'+esc(USR.err||'')+'</p><div class="usr-list">'+rows+'</div></div>';
 usrWire()}
function usrWire(){var d=$('#d-open');
 d.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(e){e.preventDefault();usrAct(b.dataset.a,+b.dataset.id)}});
 var f=d.querySelector('#usr-new');f.onsubmit=function(e){e.preventDefault();if(USR.busy)return;var u=d.querySelector('#nu-u').value.trim(),p=d.querySelector('#nu-p').value,a=d.querySelector('#nu-a').checked;USR.busy=1;USR.err='';
  api('POST','/api/users',{username:u,password:p,admin:a}).then(function(){USR.busy=0;USR.mode=null;toast('Added '+u+' — give them the username and password');usrLoad()}).catch(function(x){USR.busy=0;USR.err=x.message;var el=d.querySelector('.usr-err');if(el)el.textContent=x.message})};
 var pf=d.querySelector('form[data-f="pw"]');if(pf){var pi=pf.querySelector('#usr-pw');pi.focus();pf.onsubmit=function(e){e.preventDefault();if(USR.busy)return;var id=+pf.dataset.id,u=(USR.list.filter(function(x){return x.id===id})[0]||{}).username;USR.busy=1;
  api('PUT','/api/users/'+id,{password:pi.value}).then(function(){USR.busy=0;USR.mode=null;toast('New password set for '+u+' — they’ll need to sign in again');if(me&&id===me.id){location.reload();return}usrDraw()}).catch(function(x){USR.busy=0;USR.err=x.message;usrDraw()})}}}
function usrAct(a,id){var d=$('#d-open');if(USR.busy)return;USR.err='';
 if(a==='close'){d.close();return}
 if(a==='cancel'){USR.mode=null;usrDraw();return}
 if(a==='pw'||a==='rm'){USR.mode={k:a,id:id};usrDraw();return}
 if(a==='rm2'){var u=(USR.list.filter(function(x){return x.id===id})[0]||{}).username;USR.busy=1;api('DELETE','/api/users/'+id).then(function(){USR.busy=0;USR.mode=null;toast('Removed '+u);usrLoad()}).catch(function(x){USR.busy=0;USR.err=x.message;usrDraw()})}}
