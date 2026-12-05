from pathlib import Path
import json
r=Path(__file__).resolve().parents[1]
skip={'node_modules','__pycache__','credentials'}
entries=[]
for p in sorted(r.rglob('*')):
    if not p.is_file() or any(s in p.parts for s in skip) or p.suffix=='.docx' or p.name in {'assignment5_source.txt','build_report.py','github-upload-manifest.json'}:continue
    path='Assignment_Lab5/'+p.relative_to(r).as_posix()
    try:
        content=p.read_text(encoding='utf-8-sig')
        if len(p.read_bytes())>100000:raise ValueError('large')
        entries.append({'path':path,'mode':'100644','type':'blob','content':content})
    except (UnicodeError,ValueError):
        entries.append({'path':path,'mode':'100644','type':'blob','localPath':str(p)})
(r/'github-upload-manifest.json').write_text(json.dumps(entries,ensure_ascii=True),encoding='utf-8')
print(json.dumps({'files':len(entries),'blobs':sum('localPath' in e for e in entries)}))
