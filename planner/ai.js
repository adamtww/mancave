/* ---------------- new objects made with Claude ----------------
   "+ New object" opens a describe screen. The worker passes the request to Claude (Opus), which researches the
   item and answers with save_object: the definition plus a plan drawing (pv) and a 3D model (m3) made of plain
   shapes. The app draws those shapes itself; nothing Claude writes runs as code. Saved objects go into the
   shared library under their category. */
var AIFIN={matte:{r:.8},gloss:{r:.28},metal:{m:.8,r:.32},chrome:{m:.95,r:.14},wood:{r:.7},fabric:{r:.95},rubber:{r:.9},glass:{r:.08,op:.35},glow:{r:.3,ei:2},screen:{r:.25,ei:1.1},net:{r:.9}};
var AI=null;
function aiHex(v){return typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v.toLowerCase():null}
function aiN(v,lo,hi){v=+v;return isFinite(v)?Math.max(lo,Math.min(hi,v)):null}

// plan drawing: shapes in feet, centred, front = +y; drawn at the design size and stretched if the object is resized
function pvSvg(c,W,D){var L=Array.isArray(c.pv)?c.pv:[],dz=c.pvd||[c.w,c.d],sx=W/(dz[0]||W),sy=D/(dz[1]||D),o='';
 L.forEach(function(q){if(!q)return;var f=q.f==='none'?'none':aiHex(q.f)||'none',k=q.k==='none'?'none':aiHex(q.k)||INK,sw=aiN(q.sw,0,2);sw=sw==null?SW:sw;
  var st=' fill="'+f+'" stroke="'+k+'" stroke-width="'+sw+'"',n=function(v){v=aiN(v,-200,200);return v==null?0:v};
  if(q.s==='rect')o+='<rect x="'+n(q.x)+'" y="'+n(q.y)+'" width="'+Math.max(0,n(q.w))+'" height="'+Math.max(0,n(q.h))+'" rx="'+Math.max(0,n(q.rx))+'"'+st+'/>';
  else if(q.s==='circ')o+='<circle cx="'+n(q.x)+'" cy="'+n(q.y)+'" r="'+Math.max(0,n(q.r))+'"'+st+'/>';
  else if(q.s==='ell')o+='<ellipse cx="'+n(q.x)+'" cy="'+n(q.y)+'" rx="'+Math.max(0,n(q.rx))+'" ry="'+Math.max(0,n(q.ry))+'"'+st+'/>';
  else if(q.s==='line')o+='<line x1="'+n(q.x1)+'" y1="'+n(q.y1)+'" x2="'+n(q.x2)+'" y2="'+n(q.y2)+'" stroke-linecap="round"'+st.replace(' fill="'+f+'"','')+'/>';
  else if(q.s==='poly'&&Array.isArray(q.pts)&&q.pts.length>=4)o+='<'+(q.closed?'polygon':'polyline')+' points="'+q.pts.map(n).join(' ')+'" stroke-linejoin="round"'+st+'/>'});
 return '<g transform="scale('+sx+' '+sy+')">'+o+'</g>'}
function pvReg(c){if(c&&c.r&&Array.isArray(c.pv)&&c.pv.length)ICONS[c.r]=function(W,D){return pvSvg(c,W,D)}}

// 3D model: parts in feet, origin at the footprint centre on the floor (ceiling items: y measured down from the ceiling), front = +z
// a cord between two points (thin cylinder), and nets made of them
function aiCord(T,g,a,b,r,mat){var A=new T.Vector3(a[0],a[1],a[2]),B=new T.Vector3(b[0],b[1],b[2]),m=new T.Mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),4),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());g.add(m)}
// a diamond-mesh tube (top radius rt, bottom radius rb, height ht), centred on its middle like a cylinder
function aiNet(T,rt,rb,ht,mat){var g=new T.Group(),N=12,L=Math.max(3,Math.round(ht/.3)),cr=Math.max(.006,Math.min(.02,(rt+rb)*.008)),P=function(i,j){var t=j/L,r=rt+(rb-rt)*t+.04*(rt+rb)*Math.sin(Math.PI*t),an=(i+(j%2)*.5)*2*Math.PI/N;return [Math.cos(an)*r,ht/2-t*ht,Math.sin(an)*r]};
 for(var j=0;j<L;j++)for(var i=0;i<N;i++){var lo=P(i,j+1);aiCord(T,g,P(i,j),lo,cr,mat);aiCord(T,g,P(j%2?i-1:i+1,j),lo,cr,mat)}return g}
// a flat grid net filling a box's largest face
function aiGrid(T,w,h,d,mat){var g=new T.Group(),thin=d<=w&&d<=h?'z':w<=h?'x':'y',U=thin==='x'?d:w,V=thin==='y'?d:h,sp=.35,cr=.012,pt=function(u,v){return thin==='z'?[u,v,0]:thin==='x'?[0,v,u]:[u,0,v]};
 for(var u=-U/2;u<=U/2+1e-6;u+=Math.max(sp,U/Math.ceil(U/sp)))aiCord(T,g,pt(u,-V/2),pt(u,V/2),cr,mat);for(var v=-V/2;v<=V/2+1e-6;v+=Math.max(sp,V/Math.ceil(V/sp)))aiCord(T,g,pt(-U/2,v),pt(U/2,v),cr,mat);return g}
function exM3(T,c,w,d,h,ceil){var g=new T.Group(),dz=c.m3d||[c.w,c.d,c.h||1],sx=w/(dz[0]||w),sz=d/(dz[1]||d),sy=ceil?1:(h&&dz[2]?h/dz[2]:1),glow=null;
 (c.m3||[]).forEach(function(q){if(!q||!Array.isArray(q.sz))return;var F=AIFIN[q.fin]||AIFIN.matte,col=parseInt((aiHex(q.c)||'#9a958b').slice(1),16),o={r:F.r,m:F.m,op:F.op};
  if(q.fin==='glow'||q.fin==='screen'){o.e=col;o.ei=F.ei;if(q.fin==='glow')glow=glow||col}
  // nets: drawn as cords, for the net finish, or for an older model's net (a light, tapered tube hanging high up, like a hoop's)
  var lum=((col>>16&255)*.3+(col>>8&255)*.59+(col&255)*.11)/255;
  if(q.s==='cyl'&&(q.fin==='net'||(q.fin!=='glass'&&q.fin!=='glow'&&q.sz[1]>0&&q.sz[0]>=q.sz[1]*1.1&&q.sz[2]<=3&&(+q.y||0)>=6&&lum>.65))){var nm=mc(T,'#'+col.toString(16).padStart(6,'0'),{r:.9}),ng=aiNet(T,Math.max(0,q.sz[0])*Math.min(sx,sz),Math.max(0,q.sz[1])*Math.min(sx,sz),Math.max(.01,q.sz[2]*sy),nm),ny=(+q.y||0)*sy+q.sz[2]*sy/2;
   ng.position.set((+q.x||0)*sx,ceil?-ny:ny,(+q.z||0)*sz);if(Array.isArray(q.rot))ng.rotation.set((+q.rot[0]||0)*Math.PI/180,(+q.rot[1]||0)*Math.PI/180,(+q.rot[2]||0)*Math.PI/180);g.add(ng);return}
  if(q.s==='box'&&q.fin==='net'){var bm=mc(T,'#'+col.toString(16).padStart(6,'0'),{r:.9}),bg=aiGrid(T,Math.max(.01,q.sz[0]*sx),Math.max(.01,q.sz[1]*sy),Math.max(.01,q.sz[2]*sz),bm),by=(+q.y||0)*sy+q.sz[1]*sy/2;
   bg.position.set((+q.x||0)*sx,ceil?-by:by,(+q.z||0)*sz);if(Array.isArray(q.rot))bg.rotation.set((+q.rot[0]||0)*Math.PI/180,(+q.rot[1]||0)*Math.PI/180,(+q.rot[2]||0)*Math.PI/180);g.add(bg);return}
  var mat=mc(T,'#'+col.toString(16).padStart(6,'0'),o),geo,hh;
  if(q.s==='box'){geo=new T.BoxGeometry(Math.max(.01,q.sz[0]*sx),Math.max(.01,q.sz[1]*sy),Math.max(.01,q.sz[2]*sz));hh=q.sz[1]*sy}
  else if(q.s==='cyl'){geo=new T.CylinderGeometry(Math.max(0,q.sz[0])*Math.min(sx,sz),Math.max(0,q.sz[1])*Math.min(sx,sz),Math.max(.01,q.sz[2]*sy),24);hh=q.sz[2]*sy}
  else if(q.s==='sph'){geo=new T.SphereGeometry(Math.max(.01,q.sz[0])*Math.min(sx,sy,sz),20,14);hh=0}else return;
  var m=new T.Mesh(geo,mat),y=(+q.y||0)*sy,cy=q.s==='sph'?y:y+hh/2;m.position.set((+q.x||0)*sx,ceil?-cy:cy,(+q.z||0)*sz);
  if(Array.isArray(q.rot))m.rotation.set((+q.rot[0]||0)*Math.PI/180,(+q.rot[1]||0)*Math.PI/180,(+q.rot[2]||0)*Math.PI/180);
  m.castShadow=q.fin!=='glow';m.receiveShadow=true;g.add(m)});
 return ceil?{g:g,light:glow,spin:null,cords:false}:g}

// what the app tells Claude about itself: its categories and safety tags
function aiSpec(){return {cats:CATS.filter(function(x){return x[0]!=='Rooms & Zones'&&x[0]!=='Safety'&&CEILCATS.indexOf(x[0])<0}).map(function(x){return x[0]}),ceilCats:CEILCATS.slice(),
 tags:STAG.filter(function(q){return q[1]!=='p'}).map(function(q){return [q[0],STAGG[q[1]],q[2],q[3]]})}}

// Claude's save_object answer → a library definition
function aiDef(o){o=o||{};var cats=CATS.map(function(x){return x[0]}),ceil=!!o.ceiling,q4=function(v){v=aiN(v,.25,200);return v==null?1:Math.round(v*4)/4},
  c=cats.indexOf(o.category)>=0&&o.category!=='Rooms & Zones'&&o.category!=='Safety'?o.category:(ceil?'Accent & specialty lighting':'Storage & Utility'),
  w=q4(o.w),d=q4(o.d),h=aiN(o.h,0,60)||undefined,K=(Array.isArray(o.clearance)?o.clearance:[]).slice(0,4).map(function(v){return Math.round((aiN(v,0,30)||0)*4)/4});while(K.length<4)K.push(0);
 var nd={n:String(o.name||'New object').replace(/\s+/g,' ').trim().slice(0,80),c:c,w:w,d:d,h:h?Math.round(h*4)/4:undefined,k:K},P0=o.power||{},v=P0.volts,W=Math.round(aiN(P0.watts,0,200000)||0);
 if(ceil){nd.ceiling=true;nd.reach=Math.round((aiN(o.reach,0,60)||0)*2)/2;nd.drop=Math.round((aiN(o.drop,0,30)||0)*4)/4}
 if(v===120||v===240||v==='3ph')nd.p=[v===120?120:240,W,v===120?20:30,(v==='3ph'||P0.own_circuit)?1:0];if(v==='3ph')nd.a=['threephase'];
 var U=o.utilities||{};nd.req={water:!!U.water,vent:!!U.vent,gas:!!U.gas,ceil:Math.round((aiN(o.min_ceiling,0,60)||0)*4)/4};
 var ok=STAG.map(function(q){return q[0]});nd.hz=(Array.isArray(o.tags)?o.tags:[]).filter(function(t,i,a){return ok.indexOf(t)>=0&&a.indexOf(t)===i});
 if(Array.isArray(o.cost)&&o.cost.length>=2){var lo=Math.round(aiN(o.cost[0],0,1e7)||0),hi=Math.round(aiN(o.cost[1],0,1e7)||0);if(hi>0)nd.cost=[Math.min(lo,hi),Math.max(lo,hi)]}
 if(o.note)nd.no=String(o.note).trim().slice(0,600);
 nd.pv=(Array.isArray(o.pv)?o.pv:[]).slice(0,160);nd.pvd=[w,d];nd.m3=(Array.isArray(o.m3)?o.m3:[]).slice(0,200);nd.m3d=[w,d,h||Math.max(2,Math.min(6,Math.min(w,d)))];
 nd.src=(Array.isArray(o.sources)?o.sources:[]).filter(function(s){return s&&/^https?:\/\//.test(String(s.url||''))}).slice(0,8).map(function(s){return {title:String(s.title||s.url).slice(0,120),url:String(s.url).slice(0,500)}});
 nd.gs=(Array.isArray(o.guesses)?o.guesses:[]).map(function(s){return String(s).slice(0,160)}).slice(0,8);nd.ai=1;
 return nd}

// ---- the screens ----
var AISTEPS=[['research','Researching it'],['size','Size and clearance'],['power','Power and utilities'],['tags','Safety tags'],['plan','Plan view'],['model','3D model']];
var AIIC={spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 chk:'<path d="m5 12 5 5 9-10"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',srch:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M9 12h6M9 16h6"/>',send:'<path d="M4 12 20 4l-6 16-3-7z"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',save:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>'};
function aiI(k,s){return '<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+AIIC[k]+'</svg>'}
function aiDlg(){var d=$('#d-ai');if(!d){d=document.createElement('dialog');d.id='d-ai';d.className='wide aid';document.body.appendChild(d);d.addEventListener('cancel',function(e){e.preventDefault();aiClose()})}return d}
function aiClose(force){if(AI&&AI.busy&&!force&&!confirm('Stop Claude and throw this object away?'))return;if(AI&&AI.ctl)try{AI.ctl.abort()}catch(_){}if(AI&&AI.sendU)AI.sendU();aiStop3();AI=null;var d=$('#d-ai');if(d&&d.open)d.close()}

function aiNew(){if(!tok){toast('Sign in to make new objects');return}
 AI={view:'ask',txt:'',links:['','',''],img:null,ceil:cv()};aiShow();modal(aiDlg());setTimeout(function(){var t=$('#ai-txt');if(t&&!TOUCH)t.focus()},50)}
function aiShow(){var d=aiDlg(),v=AI.view,h='';
 if(v==='ask')h='<form class="dlg aif" onsubmit="return false"><div class="aihd"><span class="aisp">'+aiI('spark',20)+'</span><div><h2>New object</h2><p>Describe it and Claude will research it, size it, tag it for safety and draw it in 2D and 3D. It goes into the shared library for everyone.</p></div></div>'+
  '<label class="fl">What is it?<textarea id="ai-txt" rows="3" placeholder="A Bridgeport-style knee mill, 3-phase, with a power feed">'+esc(AI.txt)+'</textarea></label>'+
  '<div class="fl">Links <span class="opt">optional · a product page, spec sheet or manual</span>'+AI.links.map(function(u,i){return '<span class="ailk">'+aiI('link',15)+'<input id="ai-l'+i+'" type="url" inputmode="url" autocomplete="off" placeholder="https://" value="'+esc(u)+'"></span>'}).join('')+'</div>'+
  '<div class="fl">Photo <span class="opt">optional</span><label class="aiph">'+(AI.img?'<img src="data:image/jpeg;base64,'+AI.img+'" alt=""><span>Photo added · <u>change</u></span>':aiI('cam',18)+'<span>Add a photo</span>')+'<input id="ai-img" type="file" accept="image/*" hidden></label></div>'+
  '<p class="aierr" id="ai-err" hidden></p>'+
  '<div class="row aift"><button type="button" class="lnk" id="ai-man">Fill it in myself instead</button><span class="row"><button type="button" class="btn" id="ai-x">Cancel</button><button type="button" class="btn pri" id="ai-go">'+aiI('spark')+'Make it with Claude</button></span></div></form>';
 else if(v==='run'){var cur=AI.step||0;h='<div class="dlg aif"><div class="aihd"><span class="aisp spin">'+aiI('spark',20)+'</span><div><h2>'+(AI.rev?'Making your changes':'Claude is making it')+'</h2><p>'+esc(AI.title||'')+'</p></div></div>'+
  '<ol class="aist">'+AISTEPS.map(function(s,i){var st=i<cur?'done':i===cur?'now':'';return '<li class="'+st+'"><i>'+(i<cur?aiI('chk',14):'')+'</i>'+s[1]+'</li>'}).join('')+'</ol>'+
  '<div class="ailog" id="ai-log">'+aiLogH()+'</div><p class="muted aitm">This usually takes a minute or two. You can keep this open or come back to it.</p>'+
  '<div class="row aift" style="justify-content:flex-end"><button type="button" class="btn" id="ai-stop">Stop</button></div></div>'}
 else if(v==='rev'){var c=AI.def,cc=((CATS.filter(function(x){return x[0]===c.c})[0])||[])[1]||'#8a867c',n=needs(c),ut=[n.water?'Water':'',n.vent||'',n.gas?'Compressed gas':''].filter(Boolean).join(', '),
   tg=(c.hz||[]).map(function(t){var q=STAG.filter(function(x){return x[0]===t})[0];return q?'<span class="aitag">'+esc(q[2])+'</span>':''}).join(''),
   row=function(k,val){return '<div class="srw"><span>'+k+'</span><b>'+val+'</b></div>'};ICONS['ai-draft']=function(W,D){return pvSvg(c,W,D)};
  h='<div class="dlg aif"><div class="aihd"><span class="aisp">'+aiI('spark',20)+'</span><div><h2>'+esc(c.n)+'</h2><p>'+esc(c.c)+(c.ceiling?' · hangs from the ceiling':'')+'</p></div></div>'+
  '<div class="aipv"><div class="aiart"><span>Plan</span>'+libArt(Object.assign({},c,{r:'ai-draft'}),cc)+'</div><div class="ai3d" id="ai-3d"><span>3D · drag to turn</span></div></div>'+
  '<div class="srows">'+row('Size',fmt(c.w)+' × '+fmt(c.d)+' ft'+(c.h?' · '+fmt(c.h)+' ft tall':''))+(c.ceiling?row('Reach','about '+fmt(c.reach||0)+' ft'+(c.drop?' · hangs '+fmt(c.drop)+' ft':'')):row('Clearance',clrShort(c)))+
   row('Power',c.p?pvTxt(c)+' · '+fmtW(c.p[1])+(c.p[3]?' · own circuit':''):'None')+row('Utilities',esc(ut||'None'))+(n.ceil>0?row('Ceiling','at least '+fmt(n.ceil)+' ft'):'')+(c.cost?row('Cost',money(c.cost[0])+'–'+money(c.cost[1])):'')+'</div>'+
  (tg?'<div class="aitags"><span>Safety</span>'+tg+'</div>':'')+(c.no?'<p class="muted ainote">'+esc(c.no)+'</p>':'')+
  (c.gs&&c.gs.length?'<div class="aigs"><b>Claude estimated</b><ul>'+c.gs.map(function(g){return '<li>'+esc(g)+'</li>'}).join('')+'</ul></div>':'')+
  (c.src&&c.src.length?'<div class="aisrc"><b>Sources</b>'+c.src.map(function(s){return '<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+aiI('doc',14)+esc(s.title)+'</a>'}).join('')+'</div>':'')+
  '<div class="aiask"><input id="ai-ask" autocomplete="off" placeholder="Ask for changes: it\'s on casters, make it black…"><button type="button" class="btn" id="ai-send" aria-label="Send">'+aiI('send')+'</button></div>'+
  '<p class="aierr" id="ai-err" hidden></p>'+
  '<div class="row aift"><button type="button" class="btn" id="ai-x">Discard</button><span class="row"><button type="button" class="btn" id="ai-ed">'+aiI('edit')+'Edit details</button><button type="button" class="btn pri" id="ai-save">'+aiI('save')+'Add to '+esc(c.c)+'</button></span></div></div>'}
 aiStop3();d.innerHTML=h;aiWire();if(v==='rev')aiPreview3()}
function aiLogH(){return (AI.log||[]).slice(-5).map(function(l){return '<div>'+aiI(l[0],13)+'<span>'+esc(l[1])+'</span></div>'}).join('')}
function aiErr(m){var e=$('#ai-err');if(e){e.hidden=!m;e.textContent=m||''}else if(m)toast(m)}
function aiWire(){var g=function(id){return document.getElementById(id)};
 if(g('ai-x'))g('ai-x').onclick=function(){if(AI.view==='rev'&&!confirm('Throw this object away?'))return;aiClose(true)};
 if(g('ai-man'))g('ai-man').onclick=function(){aiClose(true);editObj(null)};
 if(g('ai-img'))g('ai-img').onchange=function(){var f=this.files&&this.files[0];if(!f)return;aiKeep();var im=new Image(),u=URL.createObjectURL(f);im.onload=function(){var s=Math.min(1,1280/Math.max(im.width,im.height)),cv0=document.createElement('canvas');cv0.width=Math.round(im.width*s);cv0.height=Math.round(im.height*s);cv0.getContext('2d').drawImage(im,0,0,cv0.width,cv0.height);AI.img=cv0.toDataURL('image/jpeg',.85).split(',')[1];URL.revokeObjectURL(u);aiShow()};im.onerror=function(){toast('That photo couldn\'t be read');URL.revokeObjectURL(u)};im.src=u};
 if(g('ai-go'))g('ai-go').onclick=function(){aiKeep();var links=AI.links.map(function(u){return u.trim()}).filter(Boolean);if(!AI.txt.trim()&&!links.length&&!AI.img){aiErr('Describe it, or add a link or a photo.');return}
  if(links.some(function(u){return !/^https?:\/\/[^\s]+\.[^\s]+/.test(u)})){aiErr('Links need to start with http:// or https://');return}aiStart(links)};
 if(g('ai-stop'))g('ai-stop').onclick=function(){aiClose()};
 var send=function(){var t=(g('ai-ask').value||'').trim();if(!t){g('ai-ask').focus();return}aiRevise(t)};
 if(g('ai-send'))g('ai-send').onclick=send;if(g('ai-ask'))g('ai-ask').onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();send()}};
 if(g('ai-ed'))g('ai-ed').onclick=function(){editObj(null,{draft:AI.def,onSave:function(nd){var o=AI.def;['pv','pvd','m3','m3d','src','gs','ai'].forEach(function(k){if(o[k]!=null)nd[k]=o[k]});AI.def=nd;aiShow()}})};
 if(g('ai-save'))g('ai-save').onclick=aiSave}
function aiKeep(){var t=$('#ai-txt');if(t)AI.txt=t.value;for(var i=0;i<3;i++){var l=$('#ai-l'+i);if(l)AI.links[i]=l.value}}
function aiLog(ic,t){AI.log=AI.log||[];var last=AI.log[AI.log.length-1];if(last&&last[1]===t)return;AI.log.push([ic,t]);var el=$('#ai-log');if(el)el.innerHTML=aiLogH()}
function aiStepTo(i){if(!AI||i<=(AI.step||0))return;AI.step=i;document.querySelectorAll('#d-ai .aist li').forEach(function(li,j){li.className=j<i?'done':j===i?'now':'';li.querySelector('i').innerHTML=j<i?aiI('chk',14):''})}

function aiStart(links){var txt=AI.txt.trim(),parts=[];
 parts.push('Make a new object for the planner.'+(txt?'\nWhat it is: '+txt:'')+(links.length?'\nLinks to use:\n'+links.map(function(u){return '- '+u}).join('\n'):'')+(AI.img?'\nA photo of it is attached.':'')+'\nThe person is working on the '+(AI.ceil?'ceiling':'floor')+' level right now, which is only a hint.');
 var content=[];if(AI.img)content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:AI.img}});content.push({type:'text',text:parts[0]});
 AI.msgs=[{role:'user',content:content}];AI.title=txt||links[0]||'From your photo';AI.view='run';AI.step=0;AI.log=[];AI.busy=true;aiShow();
 api('POST','/api/objects/ai/start').then(function(j){AI&&(AI.job=j.job,AI.left=j.left);return aiRun()}).catch(aiFail)}
function aiRevise(t){AI.msgs.push({role:'user',content:[{type:'tool_result',tool_use_id:AI.tid,content:'Shown to the person for review.'},{type:'text',text:'Please change it: '+t}]});
 AI.prev={view:'rev',def:AI.def};AI.rev=true;AI.view='run';AI.step=1;AI.log=[['edit',t]];AI.busy=true;aiShow();aiRun().catch(aiFail)}
function aiFail(e){if(!AI)return;AI.busy=false;var m=e&&e.name==='AbortError'?null:(e&&e.message)||'Something went wrong';if(!m)return;
 if(AI.prev){var p=AI.prev;AI.msgs.pop();AI.view='rev';AI.def=p.def;AI.prev=null;AI.rev=false;aiShow();aiErr(m);return}AI.view='ask';aiShow();aiErr(m)}

// one call to Claude, streamed; the API can pause a long turn, in which case we send it back to carry on
function aiRun(){var A=AI;A.nudged=A.nudged||0;return aiCall(A).then(function(res){if(AI!==A)return;
  // a paused turn carries on in the same assistant message
  var lm=A.msgs[A.msgs.length-1];if(lm.role==='assistant')lm.content=lm.content.concat(res.blocks);else A.msgs.push({role:'assistant',content:res.blocks});
  if(res.stop==='pause_turn')return aiRun();
  var t=res.blocks.filter(function(b){return b.type==='tool_use'&&b.name==='save_object'}).pop();
  if(!t){if(res.stop==='max_tokens')throw new Error('Claude ran out of room before finishing. Try a simpler description.');if(A.nudged++<1){A.msgs.push({role:'user',content:'Please finish by calling save_object with the whole object.'});return aiRun()}throw new Error('Claude didn\'t finish the object. Try again.')}
  // later rounds only need the conversation, not the pages Claude read: keep the request small
  A.msgs.forEach(function(m){if(m.role==='assistant'&&Array.isArray(m.content))m.content=m.content.filter(function(b){return b.type==='tool_use'||(b.type==='text'&&b.text)}).map(function(b){return b.type==='text'?{type:'text',text:b.text}:b})});
  A.tid=t.id;A.def=aiDef(t.input);if(!A.def.m3.length||!A.def.pv.length)throw new Error('Claude didn\'t draw it. Try again.');A.busy=false;A.rev=false;A.prev=null;A.view='rev';aiShow()})}
function aiCall(A){A.ctl=new AbortController();
 return fetch(API+'/api/objects/ai/draft',{method:'POST',signal:A.ctl.signal,headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify({job:A.job,spec:aiSpec(),messages:A.msgs})}).then(function(r){
  if(!r.ok)return r.json().catch(function(){return {}}).then(function(j){throw new Error(j.error||('Error '+r.status))});
  var rd=r.body.getReader(),dec=new TextDecoder(),buf='',blocks=[],stop=null,err=null,U={in:0,out:0,cw:0,cr:0,s:0,f:0},sent=false;
  var sendU=function(){if(sent||!(U.in||U.out))return;sent=true;api('POST','/api/objects/ai/usage',{job:A.job,usage:U}).then(function(){aiUseLoad()}).catch(function(){})};A.sendU=sendU;
  var ev=function(e){var t=e.type;
   if(t==='message_start'){var mu=(e.message&&e.message.usage)||{};U.in=mu.input_tokens||0;U.cw=mu.cache_creation_input_tokens||0;U.cr=mu.cache_read_input_tokens||0;U.out=mu.output_tokens||0}
   if(t==='message_delta'&&e.usage){var du=e.usage;if(du.output_tokens!=null)U.out=du.output_tokens;if(du.input_tokens)U.in=du.input_tokens;var st=du.server_tool_use||{};if(st.web_search_requests!=null)U.s=st.web_search_requests;if(st.web_fetch_requests!=null)U.f=st.web_fetch_requests}
   if(t==='content_block_start'){var b=JSON.parse(JSON.stringify(e.content_block));if(b.type==='tool_use'||b.type==='server_tool_use'){b._j='';b.input={}}if(b.type==='text'){b.text=b.text||''}blocks[e.index]=b;
    if(b.type==='tool_use'&&b.name==='save_object'){aiStepTo(1)}
    if(b.type==='web_fetch_tool_result'||b.type==='web_search_tool_result')aiStepTo(0)}
   else if(t==='content_block_delta'){var b2=blocks[e.index],dl=e.delta;if(!b2)return;
    if(dl.type==='text_delta'){b2.text+=dl.text;var ln=b2.text.trim().split('\n').pop();if(ln&&ln.length>3)aiLog('spark',ln.slice(0,140))}
    else if(dl.type==='input_json_delta'){b2._j+=dl.partial_json;if(b2.name==='save_object'){var s=b2._j;aiStepTo(s.indexOf('"m3"')>=0?5:s.indexOf('"pv"')>=0?4:s.indexOf('"tags"')>=0?3:s.indexOf('"power"')>=0?2:1)}}
    else if(dl.type==='citations_delta'){(b2.citations=b2.citations||[]).push(dl.citation)}}
   else if(t==='content_block_stop'){var b3=blocks[e.index];if(b3&&b3.type==='text'&&!(b3.citations&&b3.citations.length))delete b3.citations;if(b3&&b3._j!=null){try{b3.input=b3._j?JSON.parse(b3._j):{}}catch(_){b3.input={}}delete b3._j;
     if(b3.type==='server_tool_use'){if(b3.name==='web_search')aiLog('srch','Searched: '+(b3.input.query||''));else if(b3.name==='web_fetch'){var u=String(b3.input.url||'');aiLog('doc','Reading '+u.replace(/^https?:\/\/(www\.)?/,'').slice(0,70))}}}}
   else if(t==='message_delta'){if(e.delta&&e.delta.stop_reason)stop=e.delta.stop_reason}
   else if(t==='error'){err=(e.error&&e.error.message)||'Claude had a problem'}};
  var pump=function(){return rd.read().then(function(x){if(x.done){sendU();if(err)throw new Error('Claude: '+err);return {blocks:blocks.filter(Boolean),stop:stop}}buf+=dec.decode(x.value,{stream:true});var i;
   while((i=buf.indexOf('\n\n'))>=0){var chunk=buf.slice(0,i);buf=buf.slice(i+2);var data=chunk.split('\n').filter(function(l){return l.indexOf('data:')===0}).map(function(l){return l.slice(5).trim()}).join('');if(!data)continue;try{ev(JSON.parse(data))}catch(_){}}return pump()})};
  return pump().catch(function(e){sendU();throw e})})}

function aiSave(){var A=AI,b=$('#ai-save');if(!A||!A.def)return;var nd=Object.assign({},A.def);delete nd.gs;normObj(nd);if(b)b.disabled=true;
 api('POST','/api/objects/ai',{job:A.job,data:nd}).then(function(j){aiClose(true);openCats[nd.c]=true;LIBT='o';try{localStorage.setItem('sp-libt','o')}catch(_){}
  return loadLib().then(function(){if(!!nd.ceiling!==cv())setView('lv',nd.ceiling?'c':'g');renderLib();viewLib({r:j.r});toast('Added '+nd.n+' to '+nd.c)})}).catch(function(e){if(b)b.disabled=false;aiErr(e.message)})}

// a small turntable of an object's 3D model (the review screen, and the object editor); returns a stop function
function aiStop3(){var p=AI&&AI.p3;if(!p)return;p();AI.p3=null}
function aiPreview3(){var host=$('#ai-3d'),A=AI;if(!host)return;objPreview3(host,A.def).then(function(stop){if(AI===A)A.p3=stop;else stop()})}
function objPreview3(host,c){return exLoad().then(function(T){if(!document.body.contains(host))return function(){};
  var w=c.w,d=c.d,ceil=!!c.ceiling,h=ceil?1:(c.h||(c.m3d&&c.m3d[2])||Math.max(2,Math.min(6,Math.min(w,d)))),
  M={dark:exMat(T,0x26262a,{r:.5}),steel:exMat(T,0xaeb3b8,{m:.7,r:.35}),white:exMat(T,0xeeece6,{r:.5}),felt:exMat(T,0x1f6b4a,{r:.95}),wood:exMat(T,0x6b4027,{r:.45})},
  r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));var W0=host.clientWidth||300,H0=host.clientHeight||200;r.setSize(W0,H0);r.shadowMap.enabled=true;
  // the canvas lives in its own wrapper so a re-rendered panel can take it over without restarting
  var wrap=document.createElement('div');wrap.className='p3w';wrap.appendChild(r.domElement);host.appendChild(wrap);
  var S=new T.Scene(),cam=new T.PerspectiveCamera(32,W0/H0,.1,2000),g;
  try{if(ceil){var cs=exCeilShape(T,c,w,d,M);g=cs.g}else g=exShape(T,c,w,d,h,M)}catch(_){g=new T.Group()}
  if(ceil){var bb=new T.Box3().setFromObject(g);g.position.y=-bb.min.y}S.add(g);
  S.add(new T.HemisphereLight(0xffffff,0x8a8577,1.6));var sun=new T.DirectionalLight(0xffffff,2.2);sun.position.set(w*1.5+4,Math.max(w,d,h)*2+6,d*2+6);sun.castShadow=true;S.add(sun);
  var fl=new T.Mesh(new T.CircleGeometry(Math.max(w,d)*1.1+1,48),new T.MeshStandardMaterial({color:0xeeebe4,roughness:.95}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;S.add(fl);
  var bx=new T.Box3().setFromObject(g),sz=bx.getSize(new T.Vector3()),ctr=bx.getCenter(new T.Vector3()),yaw=.6,drag=null,raf=0,on=true,
   // keep the whole model in view: back off far enough for its bounding sphere to fit the narrower side of the view
   rad=Math.max(.5,sz.length()/2),half=Math.atan(Math.tan(16*Math.PI/180)*Math.min(1,W0/H0)),R=rad/Math.sin(half)*1.08,pit=.42;
  var loop=function(){if(!on)return;if(!document.body.contains(wrap)){stop();return}if(!drag)yaw+=.004;cam.position.set(ctr.x+Math.sin(yaw)*Math.cos(pit)*R,ctr.y+Math.sin(pit)*R,ctr.z+Math.cos(yaw)*Math.cos(pit)*R);cam.lookAt(ctr);r.render(S,cam);raf=requestAnimationFrame(loop)};
  var stop=function(){on=false;cancelAnimationFrame(raf);try{r.dispose()}catch(_){}if(wrap.parentNode)wrap.remove()};stop.wrap=wrap;loop();
  r.domElement.onpointerdown=function(e){drag={x:e.clientX,y:yaw};r.domElement.setPointerCapture(e.pointerId)};r.domElement.onpointermove=function(e){if(drag)yaw=drag.y-(e.clientX-drag.x)*.01};r.domElement.onpointerup=r.domElement.onpointercancel=function(){drag=null};
  return stop}).catch(function(){return function(){}})}

// library details for an object made with Claude: who made it, the sources, and (for its maker or an admin) removing it
function aiLibNote(c){if(!c||!c.ai)return '';var mineAi=me&&(c.byId===me.id||me.admin);
 return '<div class="ailib"><span class="aiby">'+aiI('spark',14)+'Made with Claude'+(c.by?' by '+esc(c.by):'')+'</span>'+
  (c.src&&c.src.length?'<div class="aisrc">'+c.src.map(function(s){return '<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+aiI('doc',14)+esc(s.title)+'</a>'}).join('')+'</div>':'')+
  (mineAi?'<button type="button" class="lnk red" data-aidel="'+esc(c.r)+'">Remove from the library</button>':'')+'</div>'}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-aidel]');if(!b)return;var r=b.dataset.aidel,c=LIB[r];if(!c)return;
 if(!confirm('Remove '+c.n+' from the library for everyone? Plans that already use it keep it.'))return;
 api('DELETE','/api/objects/'+r).then(function(){libV=null;return loadLib()}).then(function(){delete LIB[r];renderLib();render();toast(c.n+' removed')}).catch(function(err){toast(err.message)})});

// ---- Claude usage: a chip at the end of the building strip, and a breakdown when tapped ----
var AIU=null;
function aiUseLoad(){if(!tok){AIU=null;aiUseChip();return Promise.resolve()}return api('GET','/api/ai-usage').then(function(j){AIU=j;aiUseChip()}).catch(function(){})}
function aiMoney(v){v=+v||0;return v<.01&&v>0?'<$0.01':'$'+(v<100?v.toFixed(2):Math.round(v).toLocaleString())}
function aiTok(v){v=+v||0;return v>=1e6?(v/1e6).toFixed(1)+'M':v>=1e3?Math.round(v/1e3)+'k':String(v)}
function aiUseChip(){var s=$('#strip');if(!s)return;var b=$('#ai-use');if(!AIU||EX.on){if(b)b.remove();return}
 var t=AIU.admin?aiMoney(AIU.today.cost)+' today':(AIU.left+' of '+AIU.daily+' left today');
 if(!b){b=document.createElement('button');b.type='button';b.id='ai-use';b.className='aiuse';b.onclick=aiUseShow}
 b.innerHTML=aiI('spark',15)+'<span>Claude</span><b>'+esc(t)+'</b>';b.title='Claude usage for new objects';if(b.parentNode!==s||s.lastChild!==b)s.appendChild(b)}
function aiUseShow(){var d=$('#d-aiu');if(!d){d=document.createElement('dialog');d.id='d-aiu';d.className='wide aid';document.body.appendChild(d)}
 var U=AIU||{},box=function(lab,x){x=x||{};return '<div class="auc"><span>'+lab+'</span><b>'+aiMoney(x.cost)+'</b><em>'+(x.runs||0)+' run'+(x.runs==1?'':'s')+' · '+aiTok(x.tin)+' in · '+aiTok(x.tout)+' out · '+(x.searches||0)+' search'+(x.searches==1?'':'es')+'</em></div>'};
 d.innerHTML='<div class="dlg aif"><div class="aihd"><span class="aisp">'+aiI('spark',20)+'</span><div><h2>Claude usage</h2><p>'+(U.admin?'Everyone\'s':'Your')+' runs of "Make it with Claude". Costs are estimates at Opus 5.5 list prices; your Claude Console has the exact bill.</p></div></div>'+
  (U.on===false?'<p class="aierr">Claude isn\'t switched on for this site yet (no API key on the backend).</p>':'')+
  '<div class="aucs">'+box('Today',U.today)+box('This month',U.month)+box('All time',U.total)+'</div>'+
  '<p class="muted" style="margin:0">You have '+(U.left!=null?U.left:'?')+' of '+(U.daily||25)+' runs left in the last 24 hours.</p>'+
  (U.people&&U.people.length?'<div class="aut"><b>This month by person</b>'+U.people.map(function(p){return '<div class="srw"><span>'+esc(p.username)+'</span><b>'+aiMoney(p.cost)+' · '+p.runs+' run'+(p.runs==1?'':'s')+'</b></div>'}).join('')+'</div>':'')+
  '<div class="aut"><b>Recent runs</b>'+((U.recent||[]).length?U.recent.map(function(r){var when=new Date((r.created_at||'').replace(' ','T')+'Z');return '<div class="srw"><span>'+esc(r.name||(r.obj_r?'Saved object':'Not added'))+'<small>'+(U.admin?esc(r.username)+' · ':'')+(isNaN(when)?'':when.toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+' · '+aiTok(r.tin)+' in · '+aiTok(r.tout)+' out'+(r.searches?' · '+r.searches+' search'+(r.searches==1?'':'es'):'')+'</small></span><b>'+aiMoney(r.cost)+'</b></div>'}).join(''):'<p class="muted" style="margin:4px 0 0">No runs yet.</p>')+'</div>'+
  '<div class="row aift" style="justify-content:flex-end"><button type="button" class="btn" id="aiu-x">Close</button></div></div>';
 d.querySelector('#aiu-x').onclick=function(){d.close()};modal(d);aiUseLoad()}

// the right panel's 3D view: kept alive across re-renders while it shows the same object at the same size
var SP3={key:null,stop:null,pending:null};
function sideHero(c,col,key){return '<div class="hero h3d" data-k3="'+esc(key)+'"><span class="h3l">3D · drag to turn</span><div class="h3i">'+libArt(c,col)+'</div></div>'}
function side3d(c){var host=document.querySelector('#side .h3d');if(!host){if(SP3.stop){SP3.stop();SP3.stop=null}SP3.key=null;SP3.pending=null;return}
 var key=host.dataset.k3;if(SP3.key===key&&SP3.stop&&SP3.stop.wrap){host.appendChild(SP3.stop.wrap);return}
 if(SP3.key===key&&SP3.pending)return;if(SP3.stop)SP3.stop();SP3.stop=null;SP3.key=key;var tk=SP3.pending={};
 objPreview3(host,c).then(function(s){if(SP3.pending!==tk||SP3.key!==key){s();return}SP3.pending=null;SP3.stop=s;var h=document.querySelector('#side .h3d');if(h&&h.dataset.k3===key&&s.wrap&&s.wrap.parentNode!==h)h.appendChild(s.wrap)})}
