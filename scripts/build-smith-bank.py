"""Pair every numbered exercise with the supplied third-edition solution.

Run smith-inspect.py first. Uses source artwork, never OCR for chemistry.
Requires PyMuPDF 1.26.7 and Pillow. Generated audit records every source clip.
"""
import sys, re, json, hashlib, argparse, io
from pathlib import Path
sys.path.insert(0, str(Path('tmp/pdf-engine').resolve()))
import fitz
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / 'tmp/pdfs/smith'
ASSETS = ROOT / 'public/study/smith'
ASSETS.mkdir(parents=True, exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument('--sources', type=Path, default=Path(r'C:\Users\saied\Downloads'))
parser.add_argument('--limit', type=int)
parser.add_argument('--reuse-images', action='store_true')
parser.add_argument('--reuse-audit', action='store_true')
args = parser.parse_args()
cached_audit = {a['key']:a for a in json.loads((WORK/'audit.json').read_text(encoding='utf-8'))} if args.reuse_audit else None
names = {
    'textbook': 'Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf',
    'solutions': 'Organic Chemistry - Janice G. Smith, 3rd Ed, 2011 (Study Guide_Solutions Manual).pdf',
}
docs = {k:fitz.open(args.sources/n) for k,n in names.items()}
layouts = {k:json.loads((WORK/f'{k}-layout.json').read_text()) for k in names}
manual_starts = [1,33,57,75,111,139,159,193,223,257,287,309,337,351,373,397,421,443,479,501,535,567,603,631,659,693,715,751,785,801]
chapters = []
for level,title,page in docs['textbook'].get_toc():
    m = re.match(r'^(\d+) (.+)',title)
    if level == 1 and m and 1 <= int(m[1]) <= 30:
        chapters.append({'number':int(m[1]),'title':m[2], 'textbookStart':page-1, 'solutionsStart':manual_starts[int(m[1])-1]+5})
assert len(chapters)==30
anchors = {}
for kind,pages in layouts.items():
    found=[]
    for index,page in enumerate(pages):
        for line in page['lines']:
            for span in line['spans']:
                m=re.match(r'^\s*(?:Problem\s+)?(\d{1,2})\.(\d{1,3})(?=\s|$)',span['text'])
                if not m: continue
                if kind=='textbook':
                    valid = (span['text'].lstrip().startswith('Problem ') and 'Heavy' in span['font'] and span['color']==14060390 and 10<span['size']<11) or ('Helvetica' in span['font'] and 'Bd' in span['font'] and 8<span['size']<10 and span['bbox'][1]>48)
                else:
                    valid = 'Bold' in span['font'] and 50<span['bbox'][0]<80 and 95<span['bbox'][1]<760 and 11<span['size']<12
                if valid:
                    found.append({'key':f'{int(m[1])}.{int(m[2])}', 'page':index,'bbox':span['bbox'], 'inline':span['text'].lstrip().startswith('Problem '), 'text':line['text']})
    found.sort(key=lambda a:(a['page'],a['bbox'][1]))
    assert len({a['key'] for a in found})==len(found), f'Duplicate {kind} anchors'
    anchors[kind]={a['key']:a for a in found}
assert set(anchors['textbook'])==set(anchors['solutions']), 'Unmatched exercise/solution'
assert len(anchors['textbook'])==2189
keys=sorted(anchors['textbook'], key=lambda k:tuple(map(int,k.split('.'))))
for ch in chapters:
    numbers=[int(k.split('.')[1]) for k in keys if int(k.split('.')[0])==ch['number']]
    assert numbers==list(range(1,max(numbers)+1)), f'Gap in chapter {ch}'
    ch['count']=len(numbers)

def clips_for(kind,key):
    if cached_audit is not None:
        return cached_audit[key]['question' if kind=='textbook' else 'answer']
    a=anchors[kind][key]
    chapter=int(key.split('.')[0]); number=int(key.split('.')[1])
    next_a=anchors[kind].get(f'{chapter}.{number+1}')
    chapter_end=chapters[chapter][f'{kind}Start'] if chapter<30 else (1215 if kind=='textbook' else len(docs[kind]))
    last_page=next_a['page'] if next_a else chapter_end-1
    # Inline exercises end before explanatory prose or the next heading.
    if kind=='textbook' and a['inline']:
        last_page=min(last_page,a['page']+1)
    result=[]
    for p in range(a['page'],last_page+1):
        page=layouts[kind][p]
        y0=a['bbox'][1]-4 if p==a['page'] else (119 if kind=='solutions' else 55)
        y1=(next_a['bbox'][1]-5 if next_a and p==next_a['page'] else (762 if kind=='solutions' else 762))
        if kind=='textbook' and a['inline']:
            stops=[]
            for l in page['lines']:
                if l['bbox'][1] < (y0+10 if p==a['page'] else y0-1) or not l['text'].strip(): continue
                spans=l['spans']
                if (len(l['text'].split())>=6 and any(s['font'].startswith('TimesLTStd') and s['size']>=9 for s in spans)) or any('Avenir' in s['font'] and s['size']>=12 for s in spans) or l['text'].lstrip().startswith(('Sample Problem','KEY CONCEPTS','KEY CONCEPT')):
                    stops.append(l['bbox'][1]-6)
            if stops: y1=min(y1,min(stops))
        if y1<=y0:
            if kind=='textbook' and a['inline']: break
            continue
        x0=(max(25,a['bbox'][0]-5) if kind=='textbook' and a['inline'] else (5 if kind=='solutions' else 28))
        x1=page['width']-(5 if kind=='solutions' else 27)
        rect=fitz.Rect(x0,y0,x1,y1)
        pix=docs[kind][p].get_pixmap(matrix=fitz.Matrix(2,2),clip=rect,alpha=False)
        im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
        # Trim blank margins without altering any source glyph or bond.
        ink=ImageChops.difference(im,Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>22 else 0)
        box=ink.getbbox()
        if not box: continue
        box=(max(0,box[0]-8),max(0,box[1]-8),min(im.width,box[2]+8),min(im.height,box[3]+8))
        refined=fitz.Rect(rect.x0+box[0]/2,rect.y0+box[1]/2,rect.x0+box[2]/2,rect.y0+box[3]/2)
        crop=im.crop(box)
        # Lossless WebP retains thin bonds and formal charges exactly.
        filename=f'{key}-{kind}-{len(result)+1}.webp'
        if not args.reuse_images or not (ASSETS/filename).exists():
            crop.save(ASSETS/filename,'WEBP',lossless=True,method=4)
        else:
            with Image.open(ASSETS/filename) as existing:
                refresh = existing.size!=crop.size
            if refresh: crop.save(ASSETS/filename,'WEBP',lossless=True,method=4)
        text=docs[kind][p].get_text(clip=refined).strip()
        result.append({'page':p+1,'rect':[round(v,3) for v in refined],'url':f'/study/smith/{filename}','width':crop.width,'height':crop.height,'text':text})
        if kind=='textbook' and a['inline'] and y1 < (next_a['bbox'][1]-5 if next_a and p==next_a['page'] else 762): break
        if kind=='textbook' and a['inline'] and p==a['page'] and y1<745: break
    assert result, (kind,key,'empty clip')
    return result

output=fitz.open()
W,H=595,842
M=36
def new_page(label):
    page=output.new_page(width=W,height=H)
    page.insert_text((M,27),'SMITH | ORGANIC CHEMISTRY | THIRD EDITION',fontsize=8,color=(.36,.36,.43))
    page.insert_text((M,H-18),label,fontsize=8,color=(.36,.36,.43))
    page.insert_text((W-66,H-18),str(len(output)),fontsize=8,color=(.36,.36,.43))
    return page

page=new_page('Paired source exercises and solutions')
page.insert_text((M,120),'Organic Chemistry',fontsize=30,color=(.34,.16,.45))
page.insert_text((M,158),'Questions followed by source solutions',fontsize=20)
page.insert_text((M,205),'Janice G. Smith | Third Edition | 2011',fontsize=14)
intro=['2,189 numbered exercises across 30 chapters.','Every problem is paired by chapter and exercise number.','Question artwork: supplied textbook (1,285 PDF pages).','Answer artwork: supplied Study Guide / Solutions Manual (827 PDF pages).','Chemical structures, charges and arrows are preserved from the sources.','PDF page references use physical file pages (starting at 1).','Worked examples inside the textbook are not counted as exercises.','No new answer key, translation, or grading rubric has been invented.','Source accuracy is retained; this compilation is not an independent errata review.']
for i,line in enumerate(intro): page.insert_text((M,260+i*25),line,fontsize=10)
page.insert_text((M,540),'Prepared for the Dr. Mohamed Hussein study collection.',fontsize=11)
page.insert_text((M,570),'Original authorship and publisher credits remain with the source publications.',fontsize=9)
toc_entries=[]
entries=[]
audit=[]
figure_pages={}
for page_index,source_page in enumerate(layouts['textbook']):
    for line in source_page['lines']:
        match=re.match(r'^\s*(Figure|Table)\s+(\d+\.\d+)(?!\d)',line['text'])
        if match and any('Avenir' in span['font'] and span['size']>=10 for span in line['spans']):
            figure_pages.setdefault((match[1],match[2]),set()).add(page_index)
for index,key in enumerate(keys[:args.limit] if args.limit else keys):
    chapter,number=map(int,key.split('.'))
    question=clips_for('textbook',key); answer=clips_for('solutions',key)
    label=f'Chapter {chapter} | Problem {key}'
    start_page=len(output)+1
    page=new_page(label); y=49
    page.insert_text((M,y),f'Problem {key}',fontsize=17,color=(.34,.16,.45)); y+=17
    context=[]
    prompt=' '.join(c['text'] for c in question)
    if anchors['textbook'][key]['inline'] and re.search(r'\b(shown|above|figure|table|preceding|previous)\b',prompt,re.I):
        p=anchors['textbook'][key]['page']
        context=[{'page':p+1,'rect':[28,55,docs['textbook'][p].rect.width-27,762]}]
    context_pages={item['page']-1 for item in context}
    for label,reference in re.findall(r'\b(Figure|Table)\s+(\d+\.\d+)\b',prompt):
        context_pages.update(figure_pages.get((label,reference),set()))
    context=[{'page':p+1,'rect':[28,55,docs['textbook'][p].rect.width-27,762]} for p in sorted(context_pages)]
    for kind,clips in [('CONTEXT',context),('QUESTION',question),('ANSWER',answer)]:
        for part,clip in enumerate(clips):
            rect=fitz.Rect(clip['rect'])
            scale=min((W-2*M)/rect.width,1.18)
            height=rect.height*scale
            needed=height+32
            if y+min(needed,140)>H-41:
                page=new_page(label+' | continued'); y=49
            caption=f"{kind}{' (continued)' if part else ''} | {'Solutions manual' if kind=='ANSWER' else 'Textbook'} PDF p. {clip['page']}"
            page.insert_text((M,y),caption,fontsize=8.5,color=(.42,.2,.47)); y+=12
            # Keep each source clip intact. Large clips get their own readable page.
            if height>H-45-y:
                if height<690:
                    page=new_page(label+' | '+kind.lower()); y=49
                    page.insert_text((M,y),caption,fontsize=8.5,color=(.42,.2,.47)); y+=12
                if height>H-45-y:
                    scale=(H-45-y)/rect.height; height=rect.height*scale
            for fragment in clip.get('fragments',[clip['rect']]):
                source_rect=fitz.Rect(fragment)
                target=fitz.Rect(M+(source_rect.x0-rect.x0)*scale,y+(source_rect.y0-rect.y0)*scale,M+(source_rect.x1-rect.x0)*scale,y+(source_rect.y1-rect.y0)*scale)
                page.show_pdf_page(target,docs['solutions' if kind=='ANSWER' else 'textbook'],clip['page']-1,clip=source_rect)
            y+=height+18
    if number==1: toc_entries.append([1,f"{chapter}. {chapters[chapter-1]['title']}",start_page])
    toc_entries.append([2,f'Problem {key}',start_page])
    entry={'id':f'smith-{chapter}-{number}','chapter':chapter,'number':number,'key':key,'pdfPage':start_page,
        'questionImages':[{k:v for k,v in c.items() if k not in ['rect','text','fragments']} for c in question],
        'answerImages':[{k:v for k,v in c.items() if k not in ['rect','text','fragments']} for c in answer],
        'questionText':question[0]['text'][:240],
        'textbookPages':list(dict.fromkeys(c['page'] for c in question)), 'solutionPages':list(dict.fromkeys(c['page'] for c in answer))}
    entries.append(entry)
    audit.append({'key':key,'pdfPage':start_page,'question':question,'answer':answer,'context':context})
    if index%100==0: print(f'{index+1}/{len(keys)}: {key}; PDF pages {len(output)}',flush=True)
output.set_toc(toc_entries)
output.set_metadata({'title':'Smith Organic Chemistry 3rd Edition - Paired Questions and Solutions','author':'Source: Janice G. Smith; study compilation','subject':'2189 numbered exercises with original source artwork and physical PDF page references'})
destination=ASSETS/'smith-questions-and-solutions.pdf'
temporary=WORK/'smith-building.pdf'
output.save(temporary,garbage=0,deflate=False)
temporary.replace(destination)
manifest={'edition':'3rd (2011)','questionCount':len(entries),'chapterCount':30,'chapters':chapters,'questions':entries,'pdfUrl':'/study/smith/smith-questions-and-solutions.pdf','sourcePages':{'textbook':len(docs['textbook']),'solutions':len(docs['solutions'])}}
(ASSETS/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
(WORK/'audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
source_hashes={k:{'filename':names[k],'sha256':hashlib.sha256((args.sources/names[k]).read_bytes()).hexdigest(),'pages':len(docs[k])} for k in names}
(ASSETS/'provenance.json').write_text(json.dumps({'sources':source_hashes,'count':len(entries),'pairing':'Exact chapter.exercise number; source artwork preserved','chapters':chapters},indent=2),encoding='utf-8')
(ROOT/'output/pdf').mkdir(parents=True,exist_ok=True)
import shutil
shutil.copy2(destination,ROOT/'output/pdf/smith-questions-and-solutions.pdf')
print('DONE',len(entries),'questions;',len(output),'PDF pages;',destination.stat().st_size,'bytes',flush=True)
if not args.limit:
    import runpy
    runpy.run_path(str(ROOT/'scripts/finalize-smith-bank.py'),run_name='__main__')
