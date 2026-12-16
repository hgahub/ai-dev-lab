import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
process.chdir(import.meta.dirname)
const sha=path=>createHash('sha256').update(readFileSync(path,'utf8').replaceAll('\r\n','\n')).digest('hex')
const read=path=>JSON.parse(readFileSync(path))
const median=arr=>{
  const sorted=arr.toSorted((a,b)=>a-b)
  return (sorted.at(Math.floor((arr.length-1)/2))+sorted.at(Math.floor(arr.length/2)))/2
}
const rows=[],summary=[]
const arms=['vanilla-typescript','react-typescript']
for(const phase of ['D','E','fix']){
  if(!existsSync(phase+'/manifest.json'))continue
  for(const id of ['before','pair1','pair2','pair3']){
    for(const arm of id==='pair2'?arms.toReversed():arms){
      const path=phase+'/results/'+id+'-'+arm+'.json'
      if(!existsSync(path))continue
      const result=read(path)
      assert.equal(result.manifest,sha(phase+'/manifest.json'))
      for(const [file,expected] of Object.entries(result.overlay??{})) assert.equal(sha(file),expected)
      const row={phase,id,arm:arm.split('-')[0],typecheck:result.typecheck,build:result.build}
      for(const suite of ['B','C','D','E','fix']){
        if(result[suite])row[suite]=result[suite].pass?result[suite].checks.length:result[suite].reason
      }
      row.pass=result.pass
      if(id!=='before'){
        const run=read(phase+'/runs/'+id+'/'+arm+'/result.json')
        const files=Object.values(run.diff??{})
        const total=key=>files.reduce((sum,f)=>sum+f[key],0)
        Object.assign(row,{status:run.status,seconds:run.seconds,files:files.length,
          added:total('added'),removed:total('removed'),changed:total('added')+total('removed'),
          input:run.usage?.input_tokens,cached:run.usage?.cached_input_tokens,output:run.usage?.output_tokens})
      }
      rows.push(row)
    }
  }
  for(const arm of ['vanilla','react']){
    const group=rows.filter(r=>r.phase===phase&&r.arm===arm&&r.status)
    if(!group.length)continue
    const medians={}
    for(const key of ['seconds','files','changed','input','cached','output']){
      if(group.every(r=>typeof r[key]==='number'))medians[key]=median(group.map(r=>r[key]))
    }
    summary.push({phase,arm,passed:group.filter(r=>r.pass).length,attempts:group.length,...medians})
  }
}
writeFileSync('table.json',JSON.stringify({rows,summary},null,2)+'\n')
console.table(summary)
for(const r of rows.filter(r=>!r.pass))console.log(JSON.stringify(r))
