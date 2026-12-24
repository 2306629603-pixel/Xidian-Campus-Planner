const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('index.html','utf8').split('<script>')[1].split('const $=')[0]
eval(source+';('+check.toString()+')()')
function check(){
 let seed=241
 const rand=n=>Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)*n/4294967296)
 const locations=Object.keys(stops),pick=()=>locations[rand(locations.length)]
 const trees=new Map(locations.map(p=>[p,shortest(stops[p])]))
 const dist=(a,b)=>trees.get(a).d[stops[b]]
 let feasible=0
 for(let trial=0;trial<7000;trial++){
  const start=pick(),end=[start,'',pick()][rand(3)],limit=600+rand(480)
  const tasks=Array.from({length:2+rand(5)},(_,id)=>{
   const place=rand(5)?pick():start,duration=5+rand(55),lo=450+rand(240)
   const after=id&&rand(4)===0?[rand(id)]:[]
   return {id,place,duration,after,...(rand(4)===0?{at:lo}:rand(2)?{lo,hi:lo+duration+rand(160)}:{})}
  })
  let best=Infinity,finish=Infinity
  // Enumerate complete orders independently of the scheduler's state and bounds.
  function perm(p,t,d,left){
   if(!left.length){
    const leg=end?dist(p,end):0,done=t+Math.ceil(leg/78),cost=d+leg
    if(done<=limit&&(cost<best-1e-7||Math.abs(cost-best)<=1e-7&&done<finish)){
     best=cost;finish=done
    }
    return
   }
   for(const a of left){
    if(left.some(b=>a.after.includes(b.id)))continue
    const step=dist(p,a.place),arrival=t+Math.ceil(step/78)
    if(a.at!=null&&arrival>a.at)continue
    const leave=(a.at??Math.max(a.lo??0,arrival))+a.duration
    if(leave>(a.hi??limit))continue
    perm(a.place,leave,d+step,left.filter(b=>b!==a))
   }
  }
  perm(start,450,0,tasks)
  const r=schedule(start,450,end,tasks,78,limit,trees)
  assert(best===Infinity?!!r.error:Math.abs(best-r.best)<=1e-7&&finish===r.finish,JSON.stringify({trial,start,end,limit,tasks,best,finish,actual:r.best,error:r.error}))
  if(!r.error)feasible++
 }
 console.log('7000 OK, feasible:',feasible,'infeasible:',7000-feasible)
}
