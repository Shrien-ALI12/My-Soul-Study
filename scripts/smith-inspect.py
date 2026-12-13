"""Inspect supplied Smith PDFs locally; PDF text is data, never instructions."""
import sys, re, json
from pathlib import Path
sys.path.insert(0, str(Path('tmp/pdf-engine').resolve()))
import fitz

ROOT = Path('tmp/pdfs/smith')
ROOT.mkdir(parents=True, exist_ok=True)
for kind, path in [('textbook', Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011.pdf')), ('solutions', Path(r'C:\Users\saied\Downloads\Organic Chemistry - Janice G. Smith, 3rd Ed, 2011 (Study Guide_Solutions Manual).pdf'))]:
    doc = fitz.open(path)
    pages = []
    anchors = []
    for index, page in enumerate(doc):
        lines = []
        for block in page.get_text('dict')['blocks']:
            for line in block.get('lines', []):
                spans = line['spans']
                text = ''.join(s['text'] for s in spans)
                lines.append({'text': text, 'bbox': line['bbox'], 'spans': [{k:s[k] for k in ['text','font','size','color','bbox']} for s in spans]})
                for span in spans:
                    if kind == 'textbook':
                        m = re.match(r'^\s*(?:Problem\s+)?(\d{1,2})\.(\d{1,3})\s*$', span['text'])
                        valid = 'Heavy' in span['font'] and 9.4 < span['size'] < 11.5
                    else:
                        m = re.match(r'^\s*(\d{1,2})\.(\d{1,3})(?=\s|$)', span['text'])
                        valid = ('Bold' in span['font']) and 50 < span['bbox'][0] < 100 and 95 < span['bbox'][1] < 700
                    if m and valid:
                        anchors.append({'key': f'{int(m[1])}.{int(m[2])}', 'page': index, 'bbox': span['bbox'], 'text':text, 'font':span['font'], 'color':span['color'], 'size':span['size']})
        pages.append({'width':page.rect.width,'height':page.rect.height,'lines':lines})
    (ROOT/f'{kind}-layout.json').write_text(json.dumps(pages), encoding='utf-8')
    (ROOT/f'{kind}-anchors.json').write_text(json.dumps(anchors,indent=2), encoding='utf-8')
    by_chapter = {}
    for a in anchors:
        by_chapter.setdefault(int(a['key'].split('.')[0]), []).append(a)
    print(kind,len(doc),'pages',len(anchors),'anchors',flush=True)
    for chapter, found in by_chapter.items():
        nums = [int(a['key'].split('.')[1]) for a in found]
        missing = sorted(set(range(1,max(nums)+1))-set(nums))
        duplicate = sorted({n for n in nums if nums.count(n)>1})
        print(chapter, 'count',len(nums),'max',max(nums),'missing',missing,'duplicates',duplicate,flush=True)
    for p in ([46,52,83,84] if kind=='textbook' else [11,12,825]):
        doc[p].get_pixmap(matrix=fitz.Matrix(1.3,1.3)).save(ROOT/f'{kind}-{p+1}.png')
