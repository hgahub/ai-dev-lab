import {chromium} from '../../lab/node_modules/playwright-core/index.mjs'
import {inspect} from '../../lab/browser.mjs'
import {views} from '../views.mjs'
import {exercise} from './checks.mjs'
import {spawnSync} from 'node:child_process'
import {readFileSync as read, writeFileSync, cpSync, mkdirSync, existsSync, readdirSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const [phase,id]=process.argv.slice(2)
const phases=['D','E','fix']
assert(phases.includes(phase))
const arms=['vanilla-typescript','react-typescript']
const pairs=['pair1','pair2','pair3']
const text=f=>read(f,'utf8').replaceAll('\r\n','\n')
const sha=f=>createHash('sha256').update(text(f)).digest('hex')
const json=(f,d)=>writeFileSync(f,JSON.stringify(d,null,2)+'\n',{flag:'wx'})
const load=f=>JSON.parse(text(f))
const files=d=>readdirSync(d,{recursive:true}).map(s=>d+'/'+s.replaceAll('\\','/')).filter(p=>statSync(p).isFile()).sort()
const digest=list=>Object.fromEntries(list.map(f=>[f,sha(f)]))
const frozen=digest(['D.md','E.md','fix.md','protocol.md','checks.mjs','pilot.py','evaluate.mjs','../views.mjs','../../lab/browser.mjs','../manifest.json'])
if(phase==='D' && id==='freeze') json('frozen.json',frozen)
assert.deepEqual(frozen,load('frozen.json'))
const prev=phase==='D'?'..':phases[phases.indexOf(phase)-1]
const result=(p,i,a)=>p+'/results/'+i+'-'+a+'.json'
const chosen=pairs.find(i=>arms.every(a=>{
 const f=result(prev,i,a)
 return existsSync(f)&&load(f).pass
}))
assert(chosen)
const snapshots=phase+'/snapshots'
if(id==='freeze'){
  mkdirSync(snapshots,{recursive:true})
  for(const a of arms){
    const dest=snapshots+'/'+a
    assert(!existsSync(dest))
    cpSync(prev+'/snapshots/'+a,dest,{recursive:true})
    cpSync(prev+'/runs/'+chosen+'/'+a+'/files',dest,{recursive:true})
    if(phase==='fix'){
      const f=dest+'/src/io.ts'
      const original=text(f)
      const seeded=original.replace("params.get('sort')","params.get('order')")
      assert.notEqual(seeded,original)
      writeFileSync(f,seeded)
    }
  }
  json(phase+'/manifest.json',{chosen,frozen:sha('frozen.json'),hashes:digest(files(snapshots))})
}
assert.deepEqual(load(phase+'/manifest.json'),{chosen,frozen:sha('frozen.json'),hashes:digest(files(snapshots))})
if(['verify','freeze'].includes(id)){console.log(phase,chosen,sha(phase+'/manifest.json'));process.exit()}
assert(['before',...pairs].includes(id))
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const project of arms){
  const dir=resolve('.replay',phase,id,project)
  assert(!existsSync(dir))
  cpSync(snapshots+'/'+project,dir,{recursive:true})
  const report={phase,id,project,chrome:browser.version(),manifest:sha(phase+'/manifest.json'),pass:false}
  const out=result(phase,id,project)
  mkdirSync(phase+'/results',{recursive:true})
  if(id!=='before'){
    const run=phase+'/runs/'+id+'/'+project
    if(load(run+'/result.json').status!=='returned'){json(out,report);continue}
    const overlay=run+'/files'
    if(existsSync(overlay)){
      report.overlay=digest(files(overlay))
      for(const path of files(overlay)){
        assert(!/https?:\/\/|\beval\(|sendBeacon|WebSocket|XMLHttpRequest/.test(text(path)),'inspect external call')
      }
      cpSync(overlay,dir,{recursive:true})
    }
  }
  cpSync('../../demos/'+project+'/node_modules',join(dir,'node_modules'),{recursive:true})
  for(const script of ['typecheck','build']){
    report[script]=spawnSync('npm run '+script,{shell:true,cwd:dir,windowsHide:true,timeout:60000}).status
  }
  if(report.build===0){
    const dist=join(dir,'dist')
    const suites=['B','C',...phases.slice(0,phase==='E'?3:phases.indexOf(phase)+1)]
    for(const s of suites){
      const entry=report[s]={checks:[],pass:false}
      try{
        if(s==='B') entry.checks=(await inspect(browser,dist,true)).checks
        else if(s==='C') await views(browser,dist,entry.checks)
        else await exercise(browser,dist,s,entry.checks)
        entry.pass=true
      }catch(e){entry.reason=e.message.split('\n')[0].replaceAll(dir,'<project>')}
    }
    report.pass=report.typecheck===0 && suites.every(s=>report[s].pass)
    console.log(phase,id,project,report.typecheck,...suites.map(s=>s+':'+(report[s].reason||report[s].checks.length)))
  }
  json(out,report)
 }
}finally{await browser.close()}
