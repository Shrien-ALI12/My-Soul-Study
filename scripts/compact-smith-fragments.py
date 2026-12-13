"""Replace overlapping source rectangles with an identical, disjoint union."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];path=ROOT/'tmp/pdfs/smith/audit.json'
audit=json.loads(path.read_text(encoding='utf-8'));before=after=0
for a in audit:
 for c in a['question']:
  if 'fragments' not in c:continue
  fragments=c['fragments'];before+=len(fragments)
  ys=sorted({f[1] for f in fragments}|{f[3] for f in fragments})
  result=[];active={}
  for y0,y1 in zip(ys,ys[1:]):
   intervals=sorted((f[0],f[2]) for f in fragments if f[1]<=y0 and f[3]>=y1)
   merged=[]
   for x0,x1 in intervals:
    if merged and x0<=merged[-1][1]+1e-8:merged[-1][1]=max(merged[-1][1],x1)
    else:merged.append([x0,x1])
   current={}
   for x0,x1 in merged:
    key=(x0,x1)
    if key in active and abs(result[active[key]][3]-y0)<1e-8:
     idx=active[key];result[idx][3]=y1
    else:idx=len(result);result.append([x0,y0,x1,y1])
    current[key]=idx
   active=current
  c['fragments']=result;after+=len(result)
path.write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
print('Equivalent source union:',before,'rectangles ->',after)
