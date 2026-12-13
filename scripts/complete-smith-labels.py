"""Keep subpart letters and molecular labels that protrude into a margin."""
import sys,json,re,math
from pathlib import Path
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tmp/pdf-engine'))
import fitz
from PIL import Image
WORK=ROOT/'tmp/pdfs/smith';audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
layout=json.loads((WORK/'textbook-layout.json').read_text())
doc=fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))
@lru_cache(maxsize=3)
def pixels(p):
 pix=doc[p-1].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
 return Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
changed=0
for a in audit:
 for c in a['question']:
  if 'fragments' not in c:continue
  body=fitz.Rect(c['fragments'][1]);fragments=[fitz.Rect(f) for f in c['fragments']];extra=[]
  for l in layout[c['page']-1]['lines']:
   r=fitz.Rect(l['bbox']);text=l['text'].strip()
   if r.y0<body.y0+12 or r.y1>body.y1 or r.x0>=body.x0 or r.x1<body.x0-70:continue
   chemical=re.fullmatch(r'[A-Z0-9HCONPSFBrlI\s()+\-−–=+.,:/\u2070-\u209f]{1,28}',text)
   part=re.match(r'^[a-z]\.',text)
   if not (chemical or part):continue
   r=fitz.Rect(max(0,r.x0-4),max(body.y0,r.y0-4),min(layout[c['page']-1]['width'],r.x1+4),min(body.y1,r.y1+4))
   if not any(f.contains(r) for f in fragments):extra.append(r)
  if not extra:continue
  fragments+=extra
  rect=fitz.Rect(min(f.x0 for f in fragments)-2,min(f.y0 for f in fragments)-2,max(f.x1 for f in fragments)+2,max(f.y1 for f in fragments)+2)
  bounds=(math.floor(rect.x0*2),math.floor(rect.y0*2),math.ceil(rect.x1*2),math.ceil(rect.y1*2))
  im=pixels(c['page']);canvas=Image.new('RGB',(bounds[2]-bounds[0],bounds[3]-bounds[1]),'white')
  for f in fragments:
   b=(math.floor(f.x0*2),math.floor(f.y0*2),math.ceil(f.x1*2),math.ceil(f.y1*2))
   canvas.paste(im.crop(b),(b[0]-bounds[0],b[1]-bounds[1]))
  canvas.save(ROOT/'public'/c['url'].lstrip('/'),'WEBP',lossless=True,method=4)
  c.update(rect=list(rect),fragments=[list(f) for f in fragments],width=canvas.width,height=canvas.height)
  changed+=1
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
print('Completed protruding labels in',changed,'exercises')
