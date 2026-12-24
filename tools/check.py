"""Offline validation. Always reads task scripts as data, never runs submitted code."""
from pathlib import Path
import argparse,json,re,zipfile

def read(path):
    return path.read_text(encoding='utf-8-sig')
def parse(path):
    return json.loads(read(path).strip().split('=',1)[1].removesuffix(';'))
def check(root, offline):
    site=root/'docs'
    data=parse(site/'cases.js')
    ids=set()
    thumbs=parse(site/'covers.js')
    audio=data['kind']=='audio'
    count=frames=0
    if not audio:
        assert (site/'vle-icon.png').stat().st_size, 'Vision project logo'
    for p in ['index.html','style.css','benchmark.css','drawings.js','reels.js','motion.css','app.js','wechat.png','config.js','results.js','vendor/markdown.js','vendor/purify.js','vendor/motion.js','vendor/icons.js','vendor/google-sans-flex-latin.woff2']:
        assert (site/p).stat().st_size,p
    titles=parse(site/'task-text.js')
    assert all(titles.get(t['id']) for t in data['items']), 'Missing display titles'
    for t in data['items']:
        id=t['id']
        assert id not in ids and re.fullmatch(r'[a-z0-9-]+',id),id
        ids.add(id)
        for field in ['title','domain','mode','prompt','assets','answer','gt','rule','ability']:
            assert t[field],(id,field)
        if audio:
            assert t['answer']==dict(answer=t['gt']['answer']) and t['method'] and t['frames'],id
            assert len(t['wave'])==124,id
        if not audio or id in thumbs:
            assert (site/'thumbs'/(id+'.webp')).stat().st_size>0,id
        for p in t['assets']+[f[0] for f in t['frames']]:
            assert p.startswith(('environment/assets/','tests/')) and '..' not in p,(id,p)
            if offline or audio: assert (site/'media'/id/p).stat().st_size>0,(id,p)
        count+=len(t['assets'])
        frames+=len(t['frames'])
    with zipfile.ZipFile(site/'example.zip') as z:
        assert not z.testzip()
        prefix='tasks/'+data['example']+'/'
        for f in ['task.toml','instruction.md','environment/Dockerfile','tests/test.sh','tests/evaluate.py','tests/gt.json','solution/solve.sh']:
            assert prefix+f in z.namelist(),f
        assert any(f.startswith(prefix+'environment/assets/') for f in z.namelist())
    print(data['kind'],len(ids),'tasks,',count,'inputs,',frames,'evidence files,',len(data['scores']),'aggregate records; ZIP OK')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--offline',action='store_true')
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    args=parser.parse_args()
    check(args.root,args.offline)