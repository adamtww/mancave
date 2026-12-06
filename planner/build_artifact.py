"""Builds the Room Designer test copy (a claude.ai artifact) from space-planner.html.
Same code as the test site, except: it never talks to any server, and Room Designer asks
Claude (Opus 5.5) through the artifact's own Claude access, so design calls go on Adam's plan.
Run after planner/build.py:  python3 planner/build_artifact.py [out-dir]"""
import os,sys
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here)
out=sys.argv[1] if len(sys.argv)>1 else '/home/claude/proto/rd-test'
s=open(os.path.join(root,'space-planner.html'),encoding='utf-8').read()
hook=r'''<script>
window.__ART=1;
(function(){var got=null;
function sample(){if(!got)got=(window.claude&&window.claude.use?window.claude.use('sample'):Promise.resolve(null));return got}
window.__rdAsk=function(b){return sample().then(function(s){
  if(!s)throw new Error('Claude isn’t available here. Open this page from claude.ai to use Room Designer.');
  return s(b.system+'\n\n----\n\n'+b.prompt,{model:'claude-opus-5-5',modelTier:'complex',cache:false})
 }).then(function(r){return {text:r.text||'',truncated:!!r.truncated,model:r.modelApplied||'claude-opus-5-5',cost:0}},
 function(e){if(e&&e.code==='rate_limited')throw new Error('Claude is busy right now. Wait a minute and try again.');
  if(e&&e.code==='not_granted')throw new Error('Room Designer needs permission to ask Claude. Allow it when asked, then try again.');
  throw new Error((e&&e.message)||'Claude couldn’t make this draft')})};
})();
</script>
'''
i=s.index('<script>');s=s[:i]+hook+s[i:]
s=s.replace('<title>','<title>Room Designer test copy · ',1) if '<title>' in s else s
os.makedirs(out,exist_ok=True)
open(os.path.join(out,'index.html'),'w',encoding='utf-8').write(s)
import shutil
os.makedirs(os.path.join(out,'vendor'),exist_ok=True)
for d in ('vendor','geo'):
  os.makedirs(os.path.join(out,d),exist_ok=True)
  for f in os.listdir(os.path.join(root,d)):
    if not f.endswith('.md'):shutil.copy(os.path.join(root,d,f),os.path.join(out,d,f))
print('built',os.path.join(out,'index.html'),'+ vendor/ and geo/ (publish them all)')
