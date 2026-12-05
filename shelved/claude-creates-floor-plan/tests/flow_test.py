from playwright.sync_api import sync_playwright
import subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8791'],cwd=__import__('os').path.join(__import__('os').path.dirname(__file__),'..'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
mock=r"""
window.__log=[];window.claude={use:function(){var f=function(){};f.json=function(p){var t0=Date.now(),kind=/Turn their description/.test(p)?'brief':/Draw ONE/.test(p)?'layout':/problems found by a checker/.test(p)?'repair':/already seen these/.test(p)?'ideas':'change';window.__log.push(kind);
 var dl=function(v,ms){return new Promise(function(r){setTimeout(function(){r(v)},ms)})};
 if(kind==='brief'){var rs=EX.filter(function(r){return r.k!=='hall'}).map(function(r){return {id:r.id,name:r.n,short:r.s,kind:r.k,area:r.w*r.d,walls:true,items:r.its.map(function(t){return {name:t[0],qty:t[1],w:t[2],d:t[3],added:!!t[4]}}),needs:r.need||[]}});
  return dl({rooms:rs,question:null,openNote:'Lots left.',concepts:[{name:'As described',idea:'Plain.'},{name:'Mirror',idea:'Flipped.',plan:'flip'},{name:'Sideways',idea:'Wide.',plan:'rotate'}]},200)}
 if(kind==='ideas')return dl({concepts:[{name:'As described 2',idea:'x'},{name:'Idea B',idea:'y'},{name:'Idea C',idea:'z'}]},150);
 if(kind==='layout'){var n=+p.match(/option (\d) of 3/)[1],base=EX.filter(function(r){return r.k!=='hall'});
  var rows=base.map(function(r){return n===2?[r.id,80-r.x-r.w,r.y,r.w,r.d]:n===3?[r.id,r.y,r.x,r.d,r.w]:[r.id,r.x,r.y,r.w,r.d]});
  var halls=n===3?[[90,0,10,80]]:[[0,90,80,10]];
  return dl({changes:n>1?['a change']:[],W:n===3?125:80,D:n===3?80:125,frontDoor:n===3?['left',40]:['front',40],rollup:n===3?['right',40]:['back',40],rooms:rows,halls:halls,newRooms:n===2?[{id:'sto',name:'Storage',kind:'shop',x:56,y:70,w:12,d:10,items:[['Shelf',2,4,2]],note:'why'}]:[]},300*n)}
 if(kind==='repair'){var m=p.match(/Rooms \(\[id, name, x, y, w, d, walls\]\): (\[.*\])\n/);var a=JSON.parse(m[1]).map(function(r){return [r[0],r[2],r[3],r[4],r[5],r[6]]});return dl({rooms:a,halls:JSON.parse(p.match(/Hallways \(\[x,y,w,d\]\): (\[.*\])\n/)[1])},200)}
 return dl({say:'ok',rooms:[]},100)};return Promise.resolve(f)}};"""
with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  ctx=b.new_context(viewport={'width':1376,'height':1032});ctx.add_init_script(mock)
  pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('http://localhost:8791/draft.html');pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(300)
  pg.click('#go');pg.wait_for_timeout(450);pg.screenshot(path='/tmp/sc/br11a.png')
  print('mid: pending',pg.evaluate("document.querySelectorAll('.opt.wait').length"))
  pg.wait_for_timeout(2500);pg.screenshot(path='/tmp/sc/br11b.png')
  print('done: cards',pg.evaluate("document.querySelectorAll('.opt[data-o]').length"),'log',pg.evaluate("__log"),'tim',pg.inner_text('#tim'))
  for i in range(3):print(i,pg.evaluate("withOpt(SETS[0].opts[%d],probs)"%i))
  pg.click('#pagain');pg.wait_for_timeout(2500);print('again sets',pg.evaluate("SETS.length"),pg.evaluate("SETS[0].opts.map(function(o){return o.name})"),pg.evaluate("__log.slice(-6)"))
  print(errs);b.close()
srv.kill()
