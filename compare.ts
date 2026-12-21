import {create,observe,table,step,score,rank,ri,range} from './engine'
import {resilient} from './cascade'
import {writeFileSync,appendFileSync} from 'node:fs'
const tune=process.argv.includes('tune')
let file='results/'+(tune?'tuning':'cascade')+'.csv'
writeFileSync(file,'seed,rank,deaths,wait,RI,cost,p50ms,p95ms\n')
for(let seed of range(5).map(i=>i+(tune?1:101))){
let s=create('X'),journal=[],draws=table(seed),times=[]
for(let d of draws){
let x=resilient(observe(s));times.push(x.ms);journal.push(x.a);s=step(s,x.a,d)
}
times.sort((a,b)=>a-b)
const row=[seed,rank(s),s.dead,s.totalWait,ri(s),score(s)[5],times[23],times[45]]
console.log(row.join(','));appendFileSync(file,row.join(',')+'\n')
if(!tune)writeFileSync('results/cascade'+seed+'.json',JSON.stringify({version:1,m:'X',difficulty:1,seed,draws,journal,curve:s.curve,score:score(s)}))
}
