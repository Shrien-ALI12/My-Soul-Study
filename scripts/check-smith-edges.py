import json,math
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
audit=json.loads((root/'tmp/pdfs/smith/audit.json').read_text(encoding='utf-8'))
flags=[]
for a in audit:
    for role in ['question','answer']:
        for c in a[role]:
            with Image.open(root/'public'/c['url'].lstrip('/')) as im:
                im=im.convert('RGB')
                for number,f in enumerate(c.get('fragments',[c['rect']])):
                    if 'fragments' in c:
                        x0=math.floor(f[0]*2)-math.floor(c['rect'][0]*2);y0=math.floor(f[1]*2)-math.floor(c['rect'][1]*2)
                        x1=math.ceil(f[2]*2)-math.floor(c['rect'][0]*2);y1=math.ceil(f[3]*2)-math.floor(c['rect'][1]*2)
                        piece=im.crop((x0,y0,x1,y1))
                    else:piece=im
                    w,h=piece.size
                    edges={'left':piece.crop((0,0,2,h)),'right':piece.crop((w-2,0,w,h)),'top':piece.crop((0,0,w,2)),'bottom':piece.crop((0,h-2,w,h))}
                    counts={edge:sum(1 for pixel in tile.getdata() if (min(pixel)<190 if edge=='bottom' else max(pixel)<175)) for edge,tile in edges.items()}
                    if max(counts.values())>0: flags.append({'key':a['key'],'role':role,'fragment':number,'page':c['page'],'url':c['url'],'counts':counts,'rect':c['rect']})
(root/'tmp/pdfs/smith/edge-flags.json').write_text(json.dumps(flags,indent=2),encoding='utf-8')
print(len(flags),'parts with dark pixels touching the edge')
print(json.dumps(flags[:30],indent=1))
