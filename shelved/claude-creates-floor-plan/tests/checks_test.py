from playwright.sync_api import sync_playwright
import subprocess,time
srv=subprocess.Popen(['python3','-m','http.server','8792'],cwd=__import__('os').path.join(__import__('os').path.dirname(__file__),'..'),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
with sync_playwright() as p:
  b=p.chromium.launch();errs=[]
  pg=b.new_page(viewport={'width':1376,'height':1032});pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto('http://localhost:8792/draft.html');pg.wait_for_timeout(300)
  # a 4 ft channel between a room and the shop, leading only to a small room's door
  r=pg.evaluate("""(function(){W=100;D=100;DR={front:{side:'front',at:50},rollup:{side:'back',at:20}};
   R=[{id:'shop',n:'Shop',k:'shop',x:0,y:65,w:60,d:35,its:[]},{id:'arc',n:'Arcade',k:'fun',x:0,y:40,w:40,d:21,its:[]},{id:'mud',n:'Mud room',k:'shop',x:45,y:40,w:10,d:9,its:[]},{id:'hyd',n:'Hydro',k:'wet',x:60,y:70,w:40,d:30,its:[]}];
   var p0=probs();tidy();return [p0,probs(),R.map(function(r){return r.id+':'+[r.x,r.y,r.w,r.d]})]})()""")
  print(r);print(errs);b.close()
srv.kill()
