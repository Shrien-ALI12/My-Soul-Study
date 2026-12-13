"""Complete original connected glyph/bond strokes at exposed clip boundaries."""
import sys,json,math
from pathlib import Path
from collections import deque
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tmp/pdf-engine'));sys.path.append(str(ROOT/'tmp/pdf-deps'))
import fitz,numpy as np
from PIL import Image
WORK=ROOT/'tmp/pdfs/smith';audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
reviews=json.loads((WORK/'visible-edge-review.json').read_text());keys={r['key'] for r in reviews if r['connectedMissingInk']}
doc=fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))
for a in audit:
 if a['key'] not in keys:continue
 c=a['question'][0];fragments=[fitz.Rect(f) for f in c['fragments']]
 pix=doc[c['page']-1].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False);im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples);ar=np.asarray(im)
 ink=ar.min(axis=2)<180;mask=np.zeros(ink.shape,dtype=bool)
 top=max(0,math.floor(c['rect'][1]*2));bottom=min(im.height,math.ceil(c['rect'][3]*2))
 for f in fragments:mask[math.floor(f.y0*2):math.ceil(f.y1*2),max(0,math.floor(f.x0*2)):min(im.width,math.ceil(f.x1*2))]=True
 for iteration in range(80):
  shown=ink&mask;near=np.zeros(mask.shape,dtype=bool)
  near[1:]|=shown[:-1];near[:-1]|=shown[1:];near[:,1:]|=shown[:,:-1];near[:,:-1]|=shown[:,1:]
  seeds=np.argwhere(ink&~mask&near);seeds=seeds[(seeds[:,0]>=top)&(seeds[:,0]<bottom)]
  if not len(seeds):break
  seen=set();queue=deque(map(tuple,seeds));points=[]
  while queue:
   y,x=queue.popleft()
   if (y,x) in seen or not top<=y<bottom or not 0<=x<im.width or mask[y,x] or not ink[y,x]:continue
   seen.add((y,x));points.append((y,x));queue.extend(((y-1,x),(y+1,x),(y,x-1),(y,x+1)))
  if not points:break
  # Local component rectangles retain whitespace between independent subparts.
  for sy,sx in seeds:
   local=[(y,x) for y,x in points if abs(y-int(sy))<32 and abs(x-int(sx))<64]
   if not local:continue
   ys,xs=zip(*local);b=(max(0,min(xs)-8),max(top,min(ys)-8),min(im.width,max(xs)+9),min(bottom,max(ys)+9))
   if mask[b[1]:b[3],b[0]:b[2]].all():continue
   mask[b[1]:b[3],b[0]:b[2]]=True;fragments.append(fitz.Rect(b[0]/2,b[1]/2,b[2]/2,b[3]/2))
 else:raise AssertionError(('Stroke expansion did not converge',a['key']))
 rect=fitz.Rect(min(f.x0 for f in fragments)-2,min(f.y0 for f in fragments)-2,max(f.x1 for f in fragments)+2,max(f.y1 for f in fragments)+2)
 b=(math.floor(rect.x0*2),math.floor(rect.y0*2),math.ceil(rect.x1*2),math.ceil(rect.y1*2));canvas=Image.new('RGB',(b[2]-b[0],b[3]-b[1]),'white')
 for f in fragments:
  fb=(math.floor(f.x0*2),math.floor(f.y0*2),math.ceil(f.x1*2),math.ceil(f.y1*2));canvas.paste(im.crop(fb),(fb[0]-b[0],fb[1]-b[1]))
 canvas.save(ROOT/'public'/c['url'].lstrip('/'),'WEBP',lossless=True,method=4);c.update(rect=list(rect),fragments=[list(f) for f in fragments],width=canvas.width,height=canvas.height)
 print('Completed source strokes',a['key'],'iterations',iteration,flush=True)
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
