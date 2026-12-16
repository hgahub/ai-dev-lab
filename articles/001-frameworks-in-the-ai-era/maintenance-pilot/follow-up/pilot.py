"""Local native CLI, one-shot source-in / changed-files-out. Never persist raw events."""
import json, os, re, subprocess as sp, sys, tempfile, time
from pathlib import Path
from difflib import SequenceMatcher
root = Path(__file__).resolve().parent
os.chdir(root)
phase,pair = sys.argv[1:]
assert phase in ('D','E','fix')
assert pair in ('pair1','pair2','pair3')
assert 'using ChatGPT' in sp.run(['codex','login','status'],stdout=sp.PIPE,stderr=sp.STDOUT,text=True).stdout
assert not os.getenv('OPENAI_API_KEY')
schema = dict(type='object',additionalProperties=False,required=['files'],properties=dict(
    files=dict(type='array',items=dict(type='object',additionalProperties=False,
        required=['path','content'],properties=dict(path=dict(type='string'),content=dict(type='string'))))))
arms = ['vanilla-typescript','react-typescript']
if pair == 'pair2': arms.reverse()
for arm in arms:
    sp.run(['node','evaluate.mjs',phase,'verify'],check=True)
    output=root/phase/'runs'/pair/arm
    output.mkdir(parents=True)
    source=root/phase/'snapshots'/arm
    data={p.relative_to(source).as_posix():p.read_text(encoding='utf8')
          for p in sorted(source.rglob('*')) if p.is_file() and p.name not in ['README.md','package-lock.json']}
    prompt=(root/(phase+'.md')).read_text(encoding='utf8')+'\nSource JSON\n'+json.dumps(data)
    record=dict(arm=arm,pair=pair,usage=None,status='started',model='gpt-6.3-astra',effort='medium')
    def save():
        (output/'result.json').write_text(json.dumps(record,indent=2)+'\n',encoding='utf8')
    save()
    with tempfile.TemporaryDirectory(prefix='notes-') as tmp:
        spec=Path(tmp)/'schema.json'
        spec.write_text(json.dumps(schema))
        args=['codex','-a','never','exec','--ephemeral','--ignore-user-config','--skip-git-repo-check',
              '-m',record['model'],'-c','model_reasoning_effort="medium"','-s','read-only',
              '--disable','shell_tool','--disable','apps','--disable','plugins','--disable','multi_agent',
              '--json','--output-schema',str(spec),'-']
        start=time.monotonic()
        try:
            proc=sp.run(args,cwd=tmp,input=prompt,encoding='utf8',errors='replace',capture_output=True,timeout=300)
        except sp.TimeoutExpired:
            record.update(status='timeout',seconds=round(time.monotonic()-start,3))
            save()
            continue
        record.update(seconds=round(time.monotonic()-start,3),exit=proc.returncode,status='cli-error')
        events=[json.loads(line) for line in proc.stdout.splitlines() if line.startswith('{')]
        items=[e['item'] for e in events if e.get('type')=='item.completed']
        record['usage']=next((e['usage'] for e in events if e.get('usage')),None)
        record['itemTypes']=[i['type'] for i in items]
        save()
        if proc.returncode:
            print(arm,'CLI error',proc.returncode)
            continue
        try:
            assert all(i['type'] in ('agent_message','reasoning') for i in items)
            files=json.loads([i['text'] for i in items if i['type']=='agent_message'][-1])['files']
            diff={}
            for f in files:
                p=f['path']
                assert re.fullmatch(r'index\.html|src/[\w-]+\.(ts|tsx|css)',p) and p not in diff
                old=data.get(p,'').splitlines()
                new=f['content'].splitlines()
                ops=SequenceMatcher(None,old,new,autojunk=False).get_opcodes()
                diff[p]=dict(added=sum(d-c for t,a,b,c,d in ops if t!='equal'),
                             removed=sum(b-a for t,a,b,c,d in ops if t!='equal'))
            for f in files:
                path=output/'files'/f['path']
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_text(f['content'],encoding='utf8',newline='')
            record.update(status='returned',diff=diff)
        except Exception as exc:
            record.update(status='invalid-output',error=type(exc).__name__)
        save()
        print(phase,pair,arm,record['status'],record['seconds'],flush=True)
