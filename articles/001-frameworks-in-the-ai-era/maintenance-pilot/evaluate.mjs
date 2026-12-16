import {chromium} from '../lab/node_modules/playwright-core/index.mjs'
import {inspect} from '../lab/browser.mjs'
import {views} from './views.mjs'
import {spawnSync} from 'node:child_process'
import {readFileSync as read, writeFileSync, cpSync, mkdirSync, existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const sha=f=>createHash('sha256').update(read(f,'utf8').replaceAll('\r\n','\n')).digest('hex')
const input=JSON.parse(read('../evidence/maintenance.json')).projects
const manifest={}
for(const path of ['prompt.md','views.mjs','../lab/browser.mjs','evaluate.mjs','pilot.py','protocol.md']) manifest[path]=sha(path)
for(const [project,{sha256}] of Object.entries(input)) for(const [rel,expected] of Object.entries(sha256)){
  const src='../demos/'+project+'/'+rel, snap='snapshots/'+project+'/'+rel
  assert.equal(sha(src),expected)
  if(process.argv[2]==='freeze' && !existsSync(snap)) cpSync(src,snap)
  assert.equal(sha(snap),expected)
  manifest[snap]=expected
}
const json=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
if(process.argv[2]==='freeze') json('manifest.json',manifest)
assert.deepEqual(manifest,JSON.parse(read('manifest.json')))
console.log('verified',sha('manifest.json'))
if(['freeze','verify'].includes(process.argv[2])) process.exit()
const id=process.argv[2]
assert(/^(before|pair[123]|repeat\d+)$/.test(id))
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const project of Object.keys(input)){
  const dir=resolve('.replay',id,project)
  assert(!existsSync(dir))
  cpSync('snapshots/'+project,dir,{recursive:true})
  const result={project,id,chrome:browser.version(),manifest:sha('manifest.json'),checks:[]}
  const out='results/'+id+'-'+project+'.json'
  mkdirSync('results',{recursive:true})
  if(id.startsWith('pair')){
    const candidate='runs/'+id+'/'+project+'/files'
    if(!existsSync(candidate)) continue
    cpSync(candidate,dir,{recursive:true})
  }
  cpSync('../demos/'+project+'/node_modules',join(dir,'node_modules'),{recursive:true})
  for(const script of ['typecheck','build']){
    result[script]=spawnSync('npm run '+script,{shell:true,cwd:dir,windowsHide:true,timeout:60000}).status
  }
  if(result.build===0){
    try{result.regression=(await inspect(browser,join(dir,'dist'),true)).checks}
    catch(e){result.regressionError=e.message.split('\n')[0].replaceAll(dir,'<project>')}
    try{await views(browser,join(dir,'dist'),result.checks);result.pass=true}
    catch(e){result.pass=false; result.reason=e.message.split('\n')[0].replaceAll(dir,'<project>')}
  }
  json(out,result)
  console.log(result)
 }
}finally{await browser.close()}
