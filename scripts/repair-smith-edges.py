"""Choose source-ink whitespace separators; preserve complete edge glyphs.

This reviews the original page pixels, not OCR, and updates the clip audit.
Run build-smith-bank.py --reuse-audit afterwards to reflow the vector PDF.
"""
import sys, json, re, math
from pathlib import Path
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tmp/pdf-engine'))
sys.path.append(str(ROOT/'tmp/pdf-deps'))
import fitz
import numpy as np
from PIL import Image, ImageChops
WORK=ROOT/'tmp/pdfs/smith'
audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
flags=json.loads((WORK/'edge-flags.json').read_text())
layouts={k:json.loads((WORK/f'{k}-layout.json').read_text()) for k in ['textbook','solutions']}
docs={k:fitz.open(Path(r'C:\Users\saied\Downloads')/name) for k,name in [('textbook','Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'),('solutions','Organic Chemistry - Janice G. Smith, 3rd Ed, 2011 (Study Guide_Solutions Manual).pdf')]}
anchors={}
for kind,pages in layouts.items():
    anchors[kind]={}
    for index,page in enumerate(pages):
        for l in page['lines']:
            for s in l['spans']:
                m=re.match(r'^\s*(?:Problem\s+)?(\d{1,2})\.(\d{1,3})(?=\s|$)',s['text'])
                if not m: continue
                inline=s['text'].lstrip().startswith('Problem ')
                valid=((inline and 'Heavy' in s['font'] and s['color']==14060390 and 10<s['size']<11) or ('Helvetica' in s['font'] and 'Bd' in s['font'] and 8<s['size']<10 and s['bbox'][1]>48)) if kind=='textbook' else ('Bold' in s['font'] and 50<s['bbox'][0]<80 and 95<s['bbox'][1]<760 and 11<s['size']<12)
                if valid: anchors[kind][f'{int(m[1])}.{int(m[2])}']={'page':index+1,'bbox':s['bbox'],'inline':inline}

@lru_cache(maxsize=4)
def page_pixels(kind,number):
    pix=docs[kind][number-1].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
    im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
    ar=np.asarray(im)
    occupied=(ar.max(axis=2)<210).any(axis=1)
    return im,occupied

unresolved=[]
def separator(kind,page,y):
    im,occupied=page_pixels(kind,page)
    target=int(round((y-0.6)*2))
    candidates=[row for row in range(max(0,target-24),min(len(occupied)-3,target+9)) if not occupied[row-2:row+2].any()]
    if not candidates:
        unresolved.append({'kind':kind,'page':page,'y':y})
        return y-1
    return min(candidates,key=lambda row:abs(row-target))/2

# A shared boundary is used by both adjacent questions; no letter fragments
# migrate to the following answer.
boundaries={}
horizontal={}
arbitrary={}
for flag in flags:
    kind='textbook' if flag['role']=='question' else 'solutions'
    if flag['counts']['left'] or flag['counts']['right']: horizontal[flag['url']]=True
    for edge,pos in [('top',flag['rect'][1]),('bottom',flag['rect'][3])]:
        if not flag['counts'][edge]: continue
        nearby=[(key,a) for key,a in anchors[kind].items() if a['page']==flag['page'] and abs(a['bbox'][1]-pos)<12]
        if nearby:
            key,a=min(nearby,key=lambda item:abs(item[1]['bbox'][1]-pos))
            boundaries[kind,key]=separator(kind,a['page'],a['bbox'][1])
        else: arbitrary[flag['url'],edge]=separator(kind,flag['page'],pos+1)

changed=0;removed=0
for index,a in enumerate(audit):
    for role,kind in [('question','textbook'),('answer','solutions')]:
        anchor=anchors[kind][a['key']]
        chapter,number=map(int,a['key'].split('.'))
        nextkey=f'{chapter}.{number+1}'
        nextanchor=anchors[kind].get(nextkey)
        newparts=[]
        for c in a[role]:
            old=fitz.Rect(c['rect']); rect=fitz.Rect(old)
            change=False
            if c['page']==anchor['page'] and (kind,a['key']) in boundaries:
                rect.y0=boundaries[kind,a['key']]; change=True
            if nextanchor and c['page']==nextanchor['page'] and (kind,nextkey) in boundaries:
                rect.y1=boundaries[kind,nextkey]; change=True
            for edge in ['top','bottom']:
                if (c['url'],edge) in arbitrary:
                    if edge=='top': rect.y0=arbitrary[c['url'],edge]
                    else: rect.y1=arbitrary[c['url'],edge]
                    change=True
            if c['url'] in horizontal:
                rect.x0=0;rect.x1=docs[kind][c['page']-1].rect.width;change=True
                rect.y0=separator(kind,c['page'],rect.y0+1)
                rect.y1=separator(kind,c['page'],rect.y1+1)
            # Orange rules delimit in-text exercises. An end rule on the first
            # page proves the next page is explanatory prose, not continuation.
            end_rule=None
            if kind=='textbook' and anchor['inline'] and c['page']==anchor['page']:
                im,_=page_pixels(kind,c['page']);ar=np.asarray(im).astype(np.int16)
                orange=(ar[:,:,0]>ar[:,:,1]+12)&(ar[:,:,1]>ar[:,:,2]+8)&(ar[:,:,0]>170)
                rows=np.flatnonzero(orange.sum(axis=1)>180)
                candidates=[r for r in rows if (anchor['bbox'][1]+15)*2<r<min(rect.y1+8,765)*2]
                if candidates:
                    end_rule=min(candidates)/2+3
                    if end_rule<rect.y1: rect.y1=end_rule; change=True
            if change:
                im,_=page_pixels(kind,c['page'])
                bounds=(max(0,math.floor(rect.x0*2)),max(0,math.floor(rect.y0*2)),min(im.width,math.ceil(rect.x1*2)),min(im.height,math.ceil(rect.y1*2)))
                crop=im.crop(bounds)
                ink=ImageChops.difference(crop,Image.new('RGB',crop.size,'white')).convert('L').point(lambda v:255 if v>22 else 0)
                box=ink.getbbox()
                if not box: continue
                box=(max(0,box[0]-10),max(0,box[1]-10),min(crop.width,box[2]+10),min(crop.height,box[3]+10))
                crop=crop.crop(box)
                refined=fitz.Rect((bounds[0]+box[0])/2,(bounds[1]+box[1])/2,(bounds[0]+box[2])/2,(bounds[1]+box[3])/2)
                crop.save(ROOT/'public'/c['url'].lstrip('/'),'WEBP',lossless=True,method=4)
                c={**c,'rect':list(refined),'width':crop.width,'height':crop.height,'text':docs[kind][c['page']-1].get_text(clip=refined).strip()}
                changed+=1
            newparts.append(c)
            if end_rule is not None:
                removed+=len(a[role])-len(newparts)
                break
        a[role]=newparts
    if index%300==0: print('Reviewed',index+1,'changed',changed,flush=True)
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
(WORK/'separator-review.json').write_text(json.dumps({'changed':changed,'removedFalseContinuations':removed,'unresolved':unresolved},indent=2),encoding='utf-8')
print('DONE',changed,'parts adjusted;',removed,'false continuations removed;',len(unresolved),'separators need visual review',flush=True)
