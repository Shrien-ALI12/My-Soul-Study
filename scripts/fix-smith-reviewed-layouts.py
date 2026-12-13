"""Two source layouts reviewed against the original printed exercise."""
import sys,json,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tmp/pdf-engine'))
import fitz
from PIL import Image
WORK=ROOT/'tmp/pdfs/smith';ASSETS=ROOT/'public/study/smith'
audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'));bykey={a['key']:a for a in audit}
source=fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))
for key in ['2.25','24.11']:
 a=bykey[key];assert len(a['question'])==1 and not a['context']
 c=a['question'][0];rect=fitz.Rect(c['rect']);fragments=[fitz.Rect(f) for f in c['fragments']]
 if key=='2.25':fragments.append(fitz.Rect(140,323,221,339))
 else:
  label=fragments[0];body=fragments[1]
  fragments=[label,fitz.Rect(body.x0,body.y0,body.x1,482.5),fitz.Rect(178,482.5,body.x1,body.y1),fitz.Rect(167,564,554,567)]
 pix=source[c['page']-1].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False);im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
 b=(math.floor(rect.x0*2),math.floor(rect.y0*2),math.ceil(rect.x1*2),math.ceil(rect.y1*2));canvas=Image.new('RGB',(b[2]-b[0],b[3]-b[1]),'white')
 for f in fragments:
  fb=(math.floor(f.x0*2),math.floor(f.y0*2),math.ceil(f.x1*2),math.ceil(f.y1*2));canvas.paste(im.crop(fb),(fb[0]-b[0],fb[1]-b[1]))
 assert canvas.size==(c['width'],c['height'])
 canvas.save(ROOT/'public'/c['url'].lstrip('/'),'WEBP',lossless=True,method=4)
 c['fragments']=[list(f) for f in fragments]
 print('Verified source layout',key,flush=True)
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
