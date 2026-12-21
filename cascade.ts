import {C,State,Order,range,table,step,score,sum,weather,node,origin,zones,validate} from './engine'
import {advise,describe,lex,expert,candidates} from './ai'
import {rollout} from './rollout'

// Politique de continuation pour l'épisode combiné. Chaque départ est
// revalidé dans la branche simulée à partir des ressources encore libres.
export function dispatch(s:State,first:number,delivery:number){
 const out:Order[]=[]
 function send(k:number,i:number,j?:number){
 if(out.length===2||s.budget<C.cost[k]||out.some(o=>o.k===k&&o.i===i))return
 let order={k,i,j}
 try{validate(s,[...out,order]);out.push(order)}catch{return}
 }
 const water=[6,7,8].sort((a,b)=>s.w[node(b)]-s.w[node(a)])
 const rain=weather(s,s.t+1).rain[7]
 const waiting=zones.filter(i=>s.status.subarray(origin.indexOf(i),origin.indexOf(i)+C.pop[i]).includes(1))
 if(first===0)for(const i of waiting)send(8,i)
 if(first===1)for(const i of water)if(s.w[node(i)]>30||rain)send(1,i)
 if(s.trash[1]>=1500)send(6,1)
 if(s.trash[7]>=1500)send(6,7)
 const evac=sum(s.refuge)+sum(s.jobs.filter(x=>x.o.k===2).map(x=>x.people.length))
 if(evac<60)send(2,evac===25?7:6,3)
 if(s.trash[4]>=1500)send(6,4)
 if(evac<60&&evac>0)send(2,7,3)
 for(const i of water)if(rain||s.w[node(i)]>40)send(1,i)
 for(const i of [7,4,1])if(s.trash[i]>1000)send(6,i)
 for(const i of waiting)send(8,i)
 if(s.stock[8]>6&&weather(s).water<16&&s.t>=4){
 const target=zones.filter(i=>i!=8&&i!=5).sort((a,b)=>s.stock[a]/C.pop[a]-s.stock[b]/C.pop[b])[0]
 send(10,delivery<0?target:delivery)
 }
 return out
}
export function resilient(s:State,ms=Infinity):ReturnType<typeof advise>{
 if(s.m!=='X')return rollout(s,ms)
 const start=performance.now(),deadline=start+ms-12
 const all=candidates(s)
 const groups=[dispatch(s,2,-1),dispatch(s,0,4),dispatch(s,1,2),dispatch(s,2,0),expert(s,all),[] as Order[]]
 const choices=groups.filter((a,i)=>groups.findIndex(b=>describe(b)===describe(a))===i)
 const horizon=Math.min(10,48-s.t)
 const branches=choices.map(a=>({a,seq:[a],scores:[] as number[][]}))
 let count=0
 samples:for(let n=0;n<8;n++){
 const draws=table(1000000+1000*s.t+n)
 const batch:number[][]=[]
 for(const b of branches){
 let x=s
 for(let t=0;t<horizon;t++){
 if(n>0&&performance.now()>deadline)break samples
 let orders=t?dispatch(x,2,-1):b.a
 if(n===0&&t)b.seq.push(orders)
 x=step(x,orders,draws[x.t])
 }
 batch.push(score(x,true))
 }
 batch.forEach((v,i)=>branches[i].scores.push(v))
 count+=choices.length
 }
 const ranked=branches.map(b=>{
 const v=range(6).map(i=>sum(b.scores.map(row=>row[i]))/b.scores.length)
 return {...b,v,spread:Math.sqrt(sum(b.scores.map(row=>(row[0]-v[0])**2))/b.scores.length)}
 }).sort((a,b)=>lex(a.v,b.v))
 const [best,alt]=ranked
 return {a:best.a,seq:best.seq,v:best.v,spread:best.spread,alt:alt?.a,other:alt?.v,tree:[choices.length],done:horizon,count,ms:performance.now()-start,reasons:all.filter(x=>best.a.some(o=>describe([o])===describe([x.o]))).flatMap(x=>x.rules),alerts:all.flatMap(x=>x.rules).slice(0,3)}
}
