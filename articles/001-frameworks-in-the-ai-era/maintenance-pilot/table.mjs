import {readFileSync as read,existsSync,writeFileSync} from 'node:fs'
process.chdir(import.meta.dirname)
const load=path=>existsSync(path)?JSON.parse(read(path)):null
const rows=[]
for(const id of ['before','pair1','pair2','pair3']){
  for(const arm of ['vanilla-typescript','react-typescript']){
    const run=load('runs/'+id+'/'+arm+'/result.json')
    const result=load('results/'+id+'-'+arm+'.json')
    if(!run&&!result)continue
    const changes=run?.diff && Object.values(run.diff)
    const sum=k=>changes?.reduce((n,f)=>n+f[k],0)
    rows.push({id,arm,status:run?.status??'control',seconds:run?.seconds,
      input:run?.usage?.input_tokens,cached:run?.usage?.cached_input_tokens,output:run?.usage?.output_tokens,
      files:changes?.length,added:sum('added'),removed:sum('removed'),
      typecheckExit:result?.typecheck,buildExit:result?.build,
      oldPassed:result?.regression?.length,newPassed:result?.checks.length,
      outcome:result?.reason??result?.regressionError??(result?.pass?'passed':'incomplete')})
  }
}
console.table(rows)
writeFileSync('table.json',JSON.stringify(rows,null,2)+'\n')
