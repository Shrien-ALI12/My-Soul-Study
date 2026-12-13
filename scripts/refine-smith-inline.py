"""Isolate in-text problem labels and bodies from unrelated margin captions."""
import sys,json,re,math,argparse
from pathlib import Path
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tmp/pdf-engine'));sys.path.append(str(ROOT/'tmp/pdf-deps'))
import fitz,numpy as np
from PIL import Image,ImageChops
WORK=ROOT/'tmp/pdfs/smith'
parser=argparse.ArgumentParser();parser.add_argument('--keys');args=parser.parse_args()
selected=set(args.keys.split(',')) if args.keys else None
audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
layout=json.loads((WORK/'textbook-layout.json').read_text())
doc=fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))
anchors={}
for p,page in enumerate(layout):
 for l in page['lines']:
  for s in l['spans']:
   m=re.match(r'^\s*Problem\s+(\d+\.\d+)\s*$',s['text'])
   if m and s['color']==14060390 and 'Heavy' in s['font'] and 10<s['size']<11: anchors[m[1]]={'page':p+1,'bbox':s['bbox']}
@lru_cache(maxsize=3)
def pixels(p):
 pix=doc[p-1].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
 im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
 return im,np.asarray(im)
uncertain=[];count=0
for a in audit:
 if a['key'] not in anchors: continue
 if selected is not None and a['key'] not in selected:continue
 anchor=anchors[a['key']];p=anchor['page'];bbox=fitz.Rect(anchor['bbox'])
 page=layout[p-1];im,ar=pixels(p)
 x0=bbox.x1+3;x1=page['width']-27
 stops=[]
 for l in page['lines']:
  if l['bbox'][1]<bbox.y0+10 or not l['text'].strip():continue
  spans=l['spans']
  heading=any('Avenir' in s['font'] and s['size']>=12 for s in spans)
  prose=len(l['text'].split())>=6 and any(s['font'].startswith('TimesLTStd') and s['size']>=9 for s in spans)
  caption=re.match(r'^\s*(?:Figure|Table)\s+\d+\.\d+',l['text']) and any('Avenir' in s['font'] for s in spans)
  next_problem=l['text'].strip().startswith('Problem ') and any('Heavy' in s['font'] and s['color']==14060390 and 10<s['size']<11 for s in spans)
  worked_example=l['text'].strip().startswith(('Sample Problem','HOW TO','HOWTO'))
  if heading or prose or caption or next_problem or worked_example:stops.append(l['bbox'][1]-1)
 limit=min(stops) if stops else 762
 body=ar[:,int(x0*2):math.ceil(x1*2)]
 ink=(body.min(axis=2)<235).any(axis=1)
 images=[fitz.Rect(info['bbox']) for info in doc[p-1].get_image_info()]
 # The publisher's exercise rules are separate, thin 387-point image strips.
 # Using their PDF bounds avoids confusing an orange graph with a rule.
 rules=[r.y1+4 for r in images if r.width>300 and r.height<=4 and abs(r.x0-(bbox.x1+7.5))<5 and r.y0>bbox.y0+8 and r.y1<limit+5]
 if rules:limit=min(limit,min(rules))
 start=bbox.y0-4
 # Include all source ink, choosing a blank separator near the next paragraph.
 candidates=[row for row in range(max(0,int(limit*2)-15),min(im.height-2,int(limit*2)+2)) if not ink[row-2:row+2].any()]
 end=min(candidates,key=lambda row:abs(row-limit*2))/2 if candidates else limit
 body_rect=fitz.Rect(x0,start,x1,end)
 label_rect=fitz.Rect(bbox.x0-2,bbox.y0-2,bbox.x1+1,bbox.y1+0.5)
 fragments=[label_rect,body_rect]
 for image in images:
  if image.height>12 and image.width>35 and image.x1>x0+5 and image.x0<x1 and image.y0>=start-2 and image.y1<=end+2:
   fragments.append(fitz.Rect(max(0,image.x0-30),max(start,image.y0-30),min(page['width'],image.x1+20),min(end,image.y1+30)))
 rect=fitz.Rect(min(f.x0 for f in fragments)-2,start-2,max(f.x1 for f in fragments)+2,max(end,label_rect.y1)+2)
 bounds=(math.floor(rect.x0*2),math.floor(rect.y0*2),math.ceil(rect.x1*2),math.ceil(rect.y1*2))
 canvas=Image.new('RGB',(bounds[2]-bounds[0],bounds[3]-bounds[1]),'white')
 for f in fragments:
  b=(math.floor(f.x0*2),math.floor(f.y0*2),math.ceil(f.x1*2),math.ceil(f.y1*2))
  canvas.paste(im.crop(b),(b[0]-bounds[0],b[1]-bounds[1]))
 filename=f"{a['key']}-textbook-1.webp"
 canvas.save(ROOT/'public/study/smith'/filename,'WEBP',lossless=True,method=4)
 c={'page':p,'rect':list(rect),'fragments':[list(f) for f in fragments],'url':f'/study/smith/{filename}','width':canvas.width,'height':canvas.height,'text':'\n'.join(doc[p-1].get_text(clip=f).strip() for f in fragments)}
 if not stops and not rules and ink[int((bbox.y0+10)*2):].nonzero()[0].size and np.flatnonzero(ink[:1524])[-1]>1480:
  uncertain.append({'key':a['key'],'page':p,'end':end})
  a['question']=[c]+[part for part in a['question'][1:] if part['page']!=p]
 else:a['question']=[c]
 count+=1
 if count%100==0:print('Refined inline',count,flush=True)
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
(WORK/'inline-review.json').write_text(json.dumps({'count':count,'uncertain':uncertain},indent=2),encoding='utf-8')
print('DONE',count,'in-text exercises;',len(uncertain),'possible continuations need review',flush=True)
