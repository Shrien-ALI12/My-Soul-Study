"""Review possible cuts against the union of all visible source fragments."""
import sys,json,math
from pathlib import Path
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'tmp/pdf-engine'));sys.path.append(str(ROOT/'tmp/pdf-deps'))
import fitz,numpy as np
from PIL import Image
WORK=ROOT/'tmp/pdfs/smith';audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
parts={c['url']:(a,c) for a in audit for c in a['question'] if 'fragments' in c}
flags=json.loads((WORK/'edge-flags.json').read_text())
doc=fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))
@lru_cache(maxsize=3)
def page(p):
 pix=doc[p-1].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
 return Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
reports=[]
for url in sorted({f['url'] for f in flags}&parts.keys()):
 a,c=parts[url];r=c['rect'];b=(math.floor(r[0]*2),math.floor(r[1]*2),math.ceil(r[2]*2),math.ceil(r[3]*2))
 original=np.asarray(page(c['page']).crop(b));actual=np.asarray(Image.open(ROOT/'public'/url.lstrip('/')).convert('RGB'))
 assert original.shape==actual.shape
 mask=np.zeros(original.shape[:2],dtype=bool)
 for f in c['fragments']:
  x0=math.floor(f[0]*2)-b[0];y0=math.floor(f[1]*2)-b[1];x1=math.ceil(f[2]*2)-b[0];y1=math.ceil(f[3]*2)-b[1]
  mask[y0:y1,x0:x1]=True
 assert np.array_equal(original[mask],actual[mask]),(a['key'],'source pixels changed')
 ink=original.max(axis=2)<175;shown=ink&mask;near=np.zeros(mask.shape,dtype=bool)
 near[1:]|=shown[:-1];near[:-1]|=shown[1:];near[:,1:]|=shown[:,:-1];near[:,:-1]|=shown[:,1:]
 missing=np.argwhere(ink&~mask&near)
 reports.append({'key':a['key'],'url':url,'connectedMissingInk':len(missing),'sourcePoints':[[float((b[0]+x)/2),float((b[1]+y)/2)] for y,x in missing[:12]]})
(WORK/'visible-edge-review.json').write_text(json.dumps(reports,indent=2),encoding='utf-8')
print(json.dumps([r for r in reports if r['connectedMissingInk']],indent=2))
print('Checked',len(reports),'flagged exercises against original pixels; visible pixels are lossless')
