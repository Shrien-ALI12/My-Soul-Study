"""Remove the following exercise category heading from an exercise crop."""
import sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tmp/pdf-engine'))
import fitz
from PIL import Image,ImageChops
WORK=ROOT/'tmp/pdfs/smith'
audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
layout=json.loads((WORK/'textbook-layout.json').read_text())
doc=fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))
changed=0;removed=0
for a in audit:
 parts=[]
 for c in a['question']:
  if 'fragments' in c:parts.append(c);continue
  rect=fitz.Rect(c['rect']);heads=[]
  for l in layout[c['page']-1]['lines']:
   if not rect.y0<=l['bbox'][1]<rect.y1 or not l['text'].strip():continue
   if any('Avenir' in s['font'] and 'Heavy' in s['font'] and s['size']>=10.8 and s['color']==14060390 for s in l['spans']):heads.append(l['bbox'][1])
  if not heads:parts.append(c);continue
  rect.y1=min(heads)-3
  if rect.height<3:removed+=1;continue
  pix=doc[c['page']-1].get_pixmap(matrix=fitz.Matrix(2,2),clip=rect,alpha=False)
  im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
  ink=ImageChops.difference(im,Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>22 else 0)
  box=ink.getbbox()
  if not box:removed+=1;continue
  box=(max(0,box[0]-10),max(0,box[1]-10),min(im.width,box[2]+10),min(im.height,box[3]+10))
  crop=im.crop(box);crop.save(ROOT/'public'/c['url'].lstrip('/'),'WEBP',lossless=True,method=4)
  refined=fitz.Rect(pix.x/2+box[0]/2,pix.y/2+box[1]/2,pix.x/2+box[2]/2,pix.y/2+box[3]/2)
  parts.append({**c,'rect':list(refined),'width':crop.width,'height':crop.height,'text':doc[c['page']-1].get_text(clip=refined).strip()});changed+=1
 assert parts,a['key']
 a['question']=parts
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
print('Cleaned',changed,'category headings;',removed,'heading-only continuations removed')
