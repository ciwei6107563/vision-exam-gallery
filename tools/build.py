"""Index one Harbor checkout into the adjacent static review site. Never execute task scripts."""
from pathlib import Path
import argparse, hashlib, json, random, re, shutil, subprocess, tomllib, wave, zipfile, array, sys
from urllib.request import urlopen

def read(p): return p.read_text(encoding="utf-8-sig")
def load(p): return json.loads(read(p))
def store(p, s):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s,encoding="utf-8")
def copy(p, q, sha=None):
    assert not p.is_symlink() and p.resolve().is_relative_to(source)
    q.parent.mkdir(parents=True,exist_ok=True)
    if sha and hashlib.sha256(p.read_bytes()).hexdigest()!=sha: raise ValueError(p)
    if not q.is_file() or not sha or hashlib.sha256(q.read_bytes()).hexdigest()!=sha:
        shutil.copyfile(p,q)
def audio_peaks(file):
    with wave.open(str(file),'rb') as w:
        assert w.getsampwidth()==2
        n=w.getnframes()
        result=[]
        for i in range(124):
            data=array.array('h',w.readframes(n*(i+1)//124-n*i//124))
            if sys.byteorder=='big': data.byteswap()
            result.append(max(abs(min(data)),max(data)))
        scale=max(1,max(result))
        return [max(3,round(100*(v/scale)**.55)) for v in result]
def audio(task):
    t=task.name
    info=load(task/'metadata.json')
    ground=info['ground_truth_check']
    cat=info['classification']
    src=info['source']
    paths={f['path']:f['sha256'] for f in info['assets']}
    frames=[]
    for f in [*ground['frames'],*([ground['numbered_image']] if ground.get('numbered_image') else [])]:
        paths[f['path']]=f['sha256']
        frames.append([f['path'],f.get('time_s'),f.get('description','标号核验图')])
    for path,sha in paths.items():
        copy(task/path,out/'media'/t/path,sha)
    return dict(title=titles.get(t,cat['l2']),domain=cat['l1'],ability=cat['ability_names'],
        mode=info['modality'],seconds=info['processing']['audio_duration_s'],explore=info['exploratory'],
        answer={'answer':gt['answer']},rule=info['criterion'],method=ground['method'],
        checks=ground.get('checks',[]),frames=frames,source=src.get('title') or src['id'],
        platform=src['platform'],wave=audio_peaks(task/'environment/assets/input.wav'))
def vision(task):
    t=task.name
    doc=tomllib.loads(read(task/'task.toml'))
    m=doc['metadata']
    # Extract the oracle's literal JSON. This also handles the single printf-form solution.
    sh=read(task/'solution/solve.sh')
    body=sh.rsplit('answer.json',1)[-1]
    if '{' not in body: body=sh.split("printf",1)[1]
    answer=json.JSONDecoder().raw_decode(body[body.index('{'):])[0]
    assert isinstance(answer,dict) and len(answer)>0
    modes={'multi_image':'多图','silent_video':'静音视频','audio_visual':'视听融合'}
    caps={'I':'微感知','II':'超容量','III':'超解码'}
    extra=sorted(p.relative_to(task).as_posix() for p in (task/'tests').rglob('*.png'))
    if args.offline:
        for f in extra+assets:copy(task/f,out/'media'/t/f)
    thumb=out/'thumbs'/(t+'.webp')
    if not thumb.exists():
        thumb.parent.mkdir(parents=True,exist_ok=True)
        if args.thumbs:shutil.copyfile(Path(args.thumbs)/thumb.name,thumb)
        else:thumb.write_bytes(urlopen('https://vision-last-exam.github.io/static/previews/'+thumb.name,timeout=40).read())
    return dict(title=titles.get(t,doc['task']['description']),domain=domains[t],ability=[caps[m['capability'].split('.')[0]]],
        mode=modes[m['modality']],seconds=m.get('video_duration_sec'),images=m.get('image_count'),
        textFiles={p:read(task/p) for p in assets if p.endswith(('.json','.csv'))},
        answer=answer,rule=m['reward_rule'],platform=m['source_platform'],source=m['source_id'],license=m['source_license'],
        method=next((gt[k] for k in ['reasoning','measurement','basis','review_note'] if isinstance(gt.get(k),str)),''),
        frames=[[p,None,Path(p).name] for p in extra])
def order(rows,first):
    byid={r['id']:r for r in rows}
    head=[byid.pop(t) for t in first if t in byid]
    rest=list(byid.values())
    random.Random(1437).shuffle(rest)
    while rest:
        pos=next((i for i,r in enumerate(rest) if r['domain'] not in [a['domain'] for a in head[-3:]] and r['title'] not in [a['title'] for a in head[-9:]]),0)
        head.append(rest.pop(pos))
    return head
def make_example(task):
    with zipfile.ZipFile(out/'example.zip','w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(task.rglob('*')):
            f=p.relative_to(task).as_posix()
            if not p.is_file() or p.is_symlink(): continue
            if f in ['instruction.md','task.toml','metadata.json','environment/Dockerfile','solution/solve.sh','tests/test.sh','tests/evaluate.py','tests/gt.json'] or f.startswith(('environment/assets/','tests/evidence/')):
                z.write(p,'tasks/'+task.name+'/'+f)
        assert any(n.endswith('Dockerfile') for n in z.namelist())

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('kind',choices=['audio','vision'])
    ap.add_argument('checkout',type=Path)
    ap.add_argument('--out',type=Path,default=Path(__file__).resolve().parents[1]/'docs')
    ap.add_argument('--revision')
    ap.add_argument('--offline',action='store_true',help='Local-only copy of large Vision inputs')
    ap.add_argument('--thumbs')
    args=ap.parse_args()
    source=args.checkout.resolve()
    out=args.out.resolve()
    out.mkdir(exist_ok=True,parents=True)
    revision=args.revision or subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD'],text=True).strip()
    assert re.fullmatch('[0-9a-f]{40}',revision)
    ale=args.kind=='audio'
    data=[]
    scores=[]
    if ale:
        titles=dict(re.findall(r'\| \[\x60([\w-]+)\x60\].*?\| \[(.*?)\]\(',read(source/'tasks/README.md')))
        first='sport-badminton-contact-001 daily-grinder-load-001 trans-touchdown-time-001 comm-keyboard-text-001 sport-billiards-motion-001 forensics-missing-segments-001 ind-engine-fault-001 sport-bowling-pins-001 music-melody-match-001'
        example='daily-grinder-load-001'
    else:
        titles=load(Path(__file__).with_name('vision-titles.json'))
        domains=dict(re.findall(r'\| \[\x60([\w-]+)\x60\].*?\| (.*?) \|',read(source/'tasks/README_zh.md')))
        first='trans-f1-speed-001 bio-bird-source-001 art-av-desync-001 music-piano-silent-001 sport-snooker-multicushion-001 bio-watermelon-ripeness-001 geo-floorplan-tour-001 game-15puzzle-rapid-001 ind-mig-welding-001'
        example='game-dice-cup-001'
        for line in read(source/'README.md').splitlines():
            col=[s.replace('*','').replace(chr(92),'').strip() for s in line.strip('|').split('|')]
            if len(col)==6 and col[1]=='High' and re.fullmatch(r'\d+\.\d+',col[2]):scores.append(col)
        assert scores
        shutil.copyfile(source/'LICENSE',out/'VLE-LICENSE.txt')
    for task in sorted((source/'tasks').glob('*/task.toml')):
        task=task.parent
        assert re.fullmatch('[a-z0-9-]+',task.name)
        gt=load(task/'tests/gt.json')
        assets=sorted(p.relative_to(task).as_posix() for p in (task/'environment/assets').rglob('*') if p.is_file())
        assert assets,task
        item=audio(task) if ale else vision(task)
        data.append(dict(id=task.name,prompt=read(task/'instruction.md').strip(),assets=assets,gt=gt,**item))
    make_example(source/'tasks'/example)
    rows=order(data,first.split())
    params=dict(kind=args.kind,rev=revision,scores=scores,example=example,items=rows)
    store(out/'cases.js','window.EXAM='+json.dumps(params,ensure_ascii=False,separators=(',',':'))+';\n')
    print(args.kind,len(data),'cases',sum(len(r['assets']) for r in rows),'inputs',sum(len(r['frames']) for r in rows),'frames',len(scores),'scores',flush=True)
