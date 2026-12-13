"""Build context artwork, a complete matching report and exhaustive clip checks."""
import sys, json, re, csv
from pathlib import Path
sys.path.insert(0,str(Path('tmp/pdf-engine').resolve()))
import fitz
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'public/study/smith'
WORK=ROOT/'tmp/pdfs/smith'
m=json.loads((ASSETS/'manifest.json').read_text(encoding='utf-8'))
audit=json.loads((WORK/'audit.json').read_text(encoding='utf-8'))
assert len(audit)==m['questionCount']==2189
docs={'textbook':fitz.open(Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf'))}
layouts={k:json.loads((WORK/f'{k}-layout.json').read_text()) for k in ['textbook','solutions']}
bykey={q['key']:q for q in m['questions']}
context_cache={}
crossings=[]
for q,a in zip(m['questions'],audit,strict=True):
    assert q['key']==a['key']
    q.pop('questionText',None)
    q['contextImages']=[]
    for c in a['context']:
        p=c['page']
        if p not in context_cache:
            filename=f'context-textbook-{p}.webp'
            if not (ASSETS/filename).exists():
                pix=docs['textbook'][p-1].get_pixmap(matrix=fitz.Matrix(2,2),clip=fitz.Rect(c['rect']),alpha=False)
                im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
                im.save(ASSETS/filename,'WEBP',lossless=True,method=4)
            with Image.open(ASSETS/filename) as im: width,height=im.size
            context_cache[p]={'page':p,'url':f'/study/smith/{filename}','width':width,'height':height}
        q['contextImages'].append(context_cache[p])
    related=set(re.findall(r'\b(?:Problem|Answer)\s+(\d{1,2}\.\d{1,3})\b',' '.join(c['text'] for c in a['question']+a['answer'])))
    q['relatedQuestions']=[{'key':k,'url':f"{m['pdfUrl']}#page={bykey[k]['pdfPage']}"} for k in sorted(related,key=lambda s:tuple(map(int,s.split('.')))) if k!=q['key'] and k in bykey]
    for role,kind in [('question','textbook'),('answer','solutions')]:
        clips=a[role]
        assert re.search(r'(?<!\d)'+re.escape(q['key'])+r'(?!\d)',clips[0]['text']), (q['key'],role,'missing number')
        for c in clips:
            path=ROOT/'public'/c['url'].lstrip('/')
            with Image.open(path) as im:
                assert im.size==(c['width'],c['height']) and min(im.size)>4,(q['key'],role,'image size')
            rect=fitz.Rect(c['rect'])
            assert 0<rect.width<=layouts[kind][c['page']-1]['width']+4 and 0<rect.height<800
            # Flag any intersecting text glyph that is cut through vertically.
            for l in layouts[kind][c['page']-1]['lines']:
                for s in l['spans']:
                    r=fitz.Rect(s['bbox'])
                    if not s['text'].strip() or not r.intersects(rect): continue
                    if (r.y0 < rect.y0-0.8 and r.y1>rect.y0+1) or (r.y0 < rect.y1-1 and r.y1>rect.y1+0.8) or (r.x0<rect.x0-0.8 and r.x1>rect.x0+1) or (r.x0<rect.x1-1 and r.x1>rect.x1+0.8):
                        crossings.append({'key':q['key'],'role':role,'page':c['page'],'rect':c['rect'],'text':s['text'],'bbox':s['bbox']})
(ASSETS/'manifest.json').write_text(json.dumps(m,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
referenced={image['url'].split('/')[-1] for q in m['questions'] for role in ['questionImages','answerImages','contextImages'] for image in q.get(role,[])}
removed=[]
for candidate in ASSETS.glob('*.webp'):
    if re.fullmatch(r'(?:\d+\.\d+-(?:textbook|solutions)-\d+|context-textbook-\d+)\.webp',candidate.name) and candidate.name not in referenced:
        candidate.unlink()
        removed.append(candidate.name)
(WORK/'crossing-glyphs.json').write_text(json.dumps(crossings,ensure_ascii=False,indent=2),encoding='utf-8')
with (ROOT/'output/pdf/smith-matching-report.csv').open('w',newline='',encoding='utf-8-sig') as f:
    writer=csv.writer(f)
    writer.writerow(['Exercise','Chapter','Textbook PDF pages','Solutions PDF pages','Compiled PDF page','Question image parts','Answer image parts'])
    for q in m['questions']: writer.writerow([q['key'],q['chapter'],';'.join(map(str,q['textbookPages'])),';'.join(map(str,q['solutionPages'])),q['pdfPage'],len(q['questionImages']),len(q['answerImages'])])
print('2189 pairs checked; context pages',len(context_cache),'; possible clipped glyphs',len(crossings),'; obsolete preview parts removed',len(removed),flush=True)
print(json.dumps(crossings[:15],ensure_ascii=True),flush=True)
