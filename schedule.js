function dependencyError(tasks){
 const byId=new Map(tasks.map(t=>[t.id,t]))
 const path=[],done=new Set()
 function visit(t){
  if(done.has(t))return
  if(path.includes(t))return '循环依赖：'+path.slice(path.indexOf(t)).concat(t).map(x=>x.title||x.place).join(' → ')+'。请取消其中一项前置条件。'
  path.push(t)
  for(const id of t.after||[]){
   if(!byId.has(id))return '前置任务不存在，请重新选择。'
   const error=visit(byId.get(id))
   if(error)return error
  }
  path.pop();done.add(t)
 }
 for(const t of tasks){
  const error=visit(t)
  if(error)return error
 }
}
function clockText(t){
 return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
// Minutes from midnight. Fixed appointments keep their order. For the same
// visited set and location, retain every non-dominated (distance,time) pair.
function schedule(start,depart,end,tasks,speed=78,limit=1440,trees=new Map(),diagnose=true){
 const name=t=>t.title?t.title+'（'+t.place+'）':t.place
 if(limit<=depart)return {error:'最晚结束时间须晚于出发时间。仅支持当天行程。'}
 const error=dependencyError(tasks)
 if(error)return {error}
 const fixed=tasks.filter(t=>t.at!=null).sort((a,b)=>a.at-b.at)
 const free=tasks.filter(t=>t.at==null)

 function tree(p){
  if(!trees.has(p))trees.set(p,shortest(stops[p]))
  return trees.get(p)
 }
 const meters=(a,b)=>tree(a).d[stops[b]]
 const walk=d=>Math.ceil(d/speed)
 let prev=start,time=depart,prior
 for(const t of fixed){
  const travel=walk(meters(prev,t.place)),arrival=time+travel
  if(prior&&time>t.at)return {error:name(prior)+'与'+name(t)+'重叠 '+Math.min(time-t.at,t.duration)+' 分钟，赶不上下一项。请调整开始时间或时长。'}
  if(arrival>t.at)return {error:prev+' → '+name(t)+' 需步行 '+travel+' 分钟，最早 '+clockText(arrival)+' 到，赶不上 '+clockText(t.at)+' 的安排，还差 '+(arrival-t.at)+' 分钟。'+(prior?'请调整相邻日程。':'请提前出发或推迟日程。')}
  prev=t.place;time=t.at+t.duration;prior=t
  if(time>limit)return {error:name(t)+'结束时已超过 '+clockText(limit)+' 的截止时间 '+(time-limit)+' 分钟。请缩短日程或延后截止时间。'}
 }
 const earliest=time+(end?walk(meters(prev,end)):0)
 if(earliest>limit)return {error:'从'+prev+'到终点'+end+'最早 '+clockText(earliest)+' 抵达，比 '+clockText(limit)+' 晚 '+(earliest-limit)+' 分钟。请更改终点或延后截止时间。'}
 // Bound each available gap by both incoming and outgoing walking time.
 for(const t of free){
  const lo=t.lo??0,hi=t.hi??1440
  if(hi<=lo)return {error:name(t)+'的最晚完成时间须晚于最早开始时间。'}
  let longest=0,p=start,ready=depart
  for(const next of [...fixed,{place:end,at:limit,duration:0}]){
   const begin=Math.max(lo,ready+walk(meters(p,t.place)))
   const until=Math.min(hi,next.at-(next.place?walk(meters(t.place,next.place)):0))
   longest=Math.max(longest,until-begin)
   ready=next.at+next.duration;p=next.place
  }
  if(longest<t.duration)return {error:name(t)+'需要连续 '+t.duration+' 分钟。扣除路程后，'+clockText(lo)+'–'+clockText(hi)+' 内最长可用 '+longest+' 分钟，还差 '+(t.duration-longest)+' 分钟。请放宽时间范围或调整时长。'}
 }
 const frontier=new Map(),stack=[]
 let best=Infinity,finish=Infinity,rows
 function search(p,time,total,i,mask){
  if(time>limit||total>best)return
  const next=fixed[i]
  if(next&&time+walk(meters(p,next.place))>next.at)return
  const key=[p,i,mask].join('|'),list=frontier.get(key)||[]
  if(list.some(([d,t])=>d<=total&&t<=time))return
  frontier.set(key,list.filter(([d,t])=>d<total||t<time).concat([[total,time]]))
  if(!next&&mask===(1<<free.length)-1){
   const d=end?meters(p,end):0,done=time+walk(d)
   if(done>limit)return
   if(total+d<best-1e-7||Math.abs(total+d-best)<1e-7&&done<finish){
    best=total+d;finish=done;rows=stack.slice()
    if(end&&end!==p)rows.push({place:end,title:'抵达终点',begin:done,leave:done,d,wait:0})
   }
   return
  }
  function add(t,j,bits){
   if(t.after?.some(id=>!stack.some(row=>row.id===id)))return
   const d=meters(p,t.place),arrive=time+walk(d),begin=t.at??Math.max(arrive,t.lo??0),leave=begin+t.duration
   if(leave>(t.hi??limit)||leave>limit)return
   stack.push({...t,begin,leave,d,wait:begin-arrive})
   search(t.place,leave,total+d,j,bits)
   stack.pop()
  }
  for(let k=0;k<free.length;k++)if(!(mask&(1<<k)))add(free[k],i,mask|(1<<k))
  if(next)add(next,i+1,mask)
 }
 search(start,depart,0,0,0)
 if(!rows){
  if(!diagnose)return {error:true}
  const links=tasks.flatMap(t=>(t.after||[]).map(id=>[tasks.find(x=>x.id===id),t]))
  if(links.length){
   const relaxed=tasks.map(t=>({...t,after:[]}))
   const check=schedule(start,depart,end,relaxed,speed,limit,trees,true)
   if(check.error)return check
   const pos=t=>check.rows.findIndex(r=>r.id===t.id)
   const blocked=links.filter(([a,b])=>pos(a)>pos(b))
   return {error:'当前时间限制下，无法同时满足全部先后顺序。请检查 '+blocked.map(([a,b])=>name(a)+' → '+name(b)).join('、')+' 的时间或前置任务。所有任务均已保留。'}
  }
  // Find an irreducible conflict while keeping all fixed appointments.
  let conflict=free.slice()
  for(const t of free){
   const rest=conflict.filter(x=>x!==t)
   if(schedule(start,depart,end,fixed.concat(rest),speed,limit,trees,false).error)conflict=rest
  }
  return {error:'这些任务单独都能安排，但无法全部完成：'+conflict.map(name).join('、')+'。请放宽其中一项的时间或调整日程。所有任务均已保留。'}
 }
 const path=[stops[start]],order=[start]
 for(const t of rows){
  const part=[],from=order.at(-1)
  for(let v=stops[t.place];v!==stops[from];v=tree(from).prev[v])part.push(v)
  path.push(...part.reverse());order.push(t.place)
 }
 return {best,finish,path,rows,order}
}
