const {centers}=data
const nodes=[],edges=[],graph=[],stops={}
function project([x,y],i){
 const [u,v]=data.edges[i], [a,b]=data.nodes[u], [c,d]=data.nodes[v]
 const dx=c-a,dy=d-b
 const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
 const point=[a+t*dx,b+t*dy]
 return {i,t,point,distance:Math.hypot(x-point[0],y-point[1])}
}
function nearby(p){
 return data.edges.map((_,i)=>project(p,i)).sort((a,b)=>a.distance-b.distance)
}
const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b)
const defaults={}
for(const [name,p] of Object.entries(centers)){
 defaults[name]=nearby(p).find(q=>Object.values(defaults).every(r=>distance(q.point,r.point)>3))
}
// 丁香宿舍区优先沿两排楼间的道路落点，避免分配到外围道路。
const lane=data.edges.findIndex(pair=>pair.some(k=>String(data.nodes[k])==='1508,1879')&&pair.some(k=>String(data.nodes[k])==='1208,1724'))
if(lane>=0)for(const num of [14,15]){
 const n='丁香'+num+'号楼'
 defaults[n]=project(centers[n],lane)
}
// Always rebuild from the original roads so moving a pin leaves no stale splits.
const loadByRoad=new Uint8Array(data.edges.length)
function rebuild(custom={}){
 nodes.splice(0,nodes.length,...data.nodes)
 edges.length=0
 const cuts=data.edges.map(()=>[])
 for(const name of Object.keys(centers)){
  const q=custom[name]||defaults[name]
  cuts[q.i].push({...q,name})
 }
 data.edges.forEach(([a,b],i)=>{
  let last=a
  for(const {t,point,name} of cuts[i].sort((x,y)=>x.t-y.t)){
   const id=distance(nodes[last],point)<1e-6?last:distance(nodes[b],point)<1e-6?b:nodes.push(point)-1
   stops[name]=id
   if(last!==id)edges.push([last,id,data.kinds[i],i])
   last=id
  }
  if(last!==b)edges.push([last,b,data.kinds[i],i])
 })
 graph.length=0
 for(const p of nodes)graph.push([])
 for(const [a,b,kind,i] of edges){
  const d=distance(nodes[a],nodes[b])
  graph[a].push([b,d,kind,i]);graph[b].push([a,d,kind,i])
 }
}
rebuild()
function shortest(start){
 const d=nodes.map(()=>Infinity),prev=[],seen=[]
 d[start]=0
 for(;;){
  let u=-1
  for(let i=0;i<d.length;i++)if(!seen[i]&&d[i]<(u<0?Infinity:d[u]))u=i
  if(u<0)return {d,prev}
  seen[u]=true
  for(const [v,w] of graph[u])if(d[v]>d[u]+w){d[v]=d[u]+w;prev[v]=u}
 }
}
// Each index represents a visit. Passing a pin on a leg does not consume a visit.
function solve(names,end='',manual=false){
 const visits=names.slice()
 const back=end==='back'
 if(back)visits.push(names[0])
 const final=back?visits.length-1:end?visits.lastIndexOf(end):-1
 const ids=visits.map(n=>stops[n]), cache=new Map()
 const trees=ids.map(id=>{
  if(!cache.has(id))cache.set(id,shortest(id))
  return cache.get(id)
 })
 let best=Infinity,order
 function visit(seq,rest,total){
  if(total>=best)return
  const prev=seq.at(-1)
  if(!rest.length){
   if(final>0){
    if(ids[prev]===ids[final])return
    total+=trees[prev].d[ids[final]]
    seq=[...seq,final]
   }
   if(total<best){best=total;order=seq}
   return
  }
  const tried=new Set()
  for(const j of manual?rest.slice(0,1):rest){
   if(ids[j]===ids[prev]||tried.has(ids[j]))continue
   tried.add(ids[j])
   visit([...seq,j],rest.filter(k=>k!==j),total+trees[prev].d[ids[j]])
  }
 }
 visit([0],ids.map((_,i)=>i).filter(i=>i&&i!==final),0)
 if(!order)return null
 const path=[ids[0]],legs=[]
 for(let i=1;i<order.length;i++){
  let v=ids[order[i]],part=[]
  legs.push(trees[order[i-1]].d[v])
  while(v!==path.at(-1)){part.push(v);v=trees[order[i-1]].prev[v]}
  path.push(...part.reverse())
 }
 return {best,path,legs,order:order.map(i=>visits[i])}
}

// Simulated intervals [start,end), in minutes. Integrate speed at every
// boundary: a later departure can never overtake an earlier one (FIFO).
// Reference student flows use default pins; personal edits never move the hotspots.
function diningFlows(){
 const halls=['海棠餐厅','丁香餐厅','竹园餐厅']
 const counts=new Uint8Array(data.edges.length),haitang=new Set()
 for(const building of ['A楼','B楼','C楼','D楼','E楼','F楼','G楼','信远楼']){
  const from=stops[building],{prev,d}=shortest(from)
  for(const hall of halls){
   const abc=hall==='海棠餐厅'&&['A楼','B楼','C楼'].includes(building)
   if(!abc&&d[stops[hall]]>950)continue
   for(let v=stops[hall];v!==from;v=prev[v]){
    const i=graph[v].find(([u])=>u===prev[v])[3]
    counts[i]++
    if(abc)haitang.add(i)
   }
  }
 }
 data.edges.forEach(([a,b],i)=>{
  const mid=data.nodes[a].map((x,j)=>(x+data.nodes[b][j])/2)
  const near=halls.some(h=>distance(mid,centers[h])<=90)
  // 内环北路在本地地图坐标中向东南倾斜。只将北侧通往海棠的车行道路列为重度。
  const connector=haitang.has(i)&&data.kinds[i]===0&&mid[1]<.516*mid[0]+595
  loadByRoad[i]=data.corridor[i]===1||connector?3:near||counts[i]>=3?2:counts[i]?1:0
 })
}
diningFlows()
const peaks=[[720,735,1],[1050,1065,1]]
function arrivalAt(time,metres,kind,bike,peak,level){
 if(bike&&kind===2)return Infinity
 const base=metres/(bike&&kind===0?240:78)
 if(!peak||!level||time>=peaks.at(-1)[1])return time+base
 let left=base
 for(const [a,b,k] of peaks){
  if(time>=b)continue
  if(time<a){
   if(time+left<=a)return time+left
   left-=a-time;time=a
  }
  const factor=1+k*[0,.25,.7,2][level]
  if(left*factor<=b-time)return time+left*factor
  left-=(b-time)/factor;time=b
 }
 return time+left
}
// FIFO Dijkstra with a binary heap. Store physical distance separately.
function timedTree(source,depart,bike,peak,rideOnly=false){
 const n=graph.length,at=new Float64Array(n).fill(Infinity)
 const prev=new Int32Array(n).fill(-1),d=new Float64Array(n),push=new Float64Array(n)
 const heap=[[depart,source]]
 at[source]=depart
 while(heap.length){
  const [time,u]=heap[0],tail=heap.pop()
  if(heap.length){
   let i=0
   while(i*2+1<heap.length){
    let j=i*2+1
    if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++
    if(heap[j][0]>=tail[0])break
    heap[i]=heap[j];i=j
   }
   heap[i]=tail
  }
  if(time!==at[u])continue
  for(const [v,len,kind,road] of graph[u]){
   if(rideOnly&&kind!==0)continue
   const t=arrivalAt(time,len,kind,bike,peak,loadByRoad[road])
   if(!Number.isFinite(t)||t>at[v]||t===at[v]&&d[u]+len>=d[v])continue
   at[v]=t;prev[v]=u;d[v]=d[u]+len
   push[v]=push[u]+(bike&&kind===1?len:0)
   let i=heap.length
   while(i>0){
    const parent=(i-1)>>1
    if(heap[parent][0]<=t)break
    heap[i]=heap[parent];i=parent
   }
   heap[i]=[t,v]
  }
 }
 return {at,prev,d,push}
}
// Multi-source shortest paths give every walk-only node a stable bicycle location.
// The parent links form a forest, so a shared approach need only be walked once.
function parkingAccess(){
 const dist=nodes.map(()=>Infinity),parent=[],root=[],open=[]
 graph.forEach((links,u)=>{
  if(links.some(e=>e[2]===0)){dist[u]=0;root[u]=u;open.push(u)}
 })
 while(open.length){
  const u=open.pop()
  for(const [v,d,k,i] of graph[u]){
   if(!k||dist[v]<=dist[u]+d)continue
   dist[v]=dist[u]+d;root[v]=root[u];parent[v]={to:u,d,k,i}
   open.push(v)
  }
 }
 return {root,parent}
}
function travelModel(bike,peak){
 const memo=new Map(),access=bike?parkingAccess():null
 let runs=0
 function timed(start,time){
  const depart=peak?time:0,key=start+':'+depart
  if(!memo.has(key)){
   if(memo.size>=160)memo.delete(memo.keys().next().value)
   memo.set(key,timedTree(start,depart,bike,peak,bike));runs++
  }
  return memo.get(key)
 }
 function tree(a,time){return timed(stops[a],time)}
 function leg(a,b,time,detail=false){
  const u=stops[a],v=stops[b]
  if(!bike){
   const t=tree(a,time),d=t.d[v],duration=t.at[v]-(peak?time:0)
   return {d,push:0,travel:Math.ceil(duration-1e-9),busy:duration>d/78+1e-7,depart:time}
  }
  const {root,parent}=access,x=root[u],y=root[v]
  const chain=n=>{
   const list=[n]
   while(parent[n]){n=parent[n].to;list.push(n)}
   return list
  }
  const out=chain(u),into=chain(v)
  if(x===y)while(out.length>1&&into.length>1&&out.at(-2)===into.at(-2)){out.pop();into.pop()}
  let now=time,walk=0,ride=0,back=0
  function foot(list,reverse){
   for(let j=1;j<list.length;j++){
    const e=parent[list[reverse?list.length-1-j:j-1]]
    now=arrivalAt(now,e.d,e.k,false,peak,loadByRoad[e.i])
    walk+=e.d
   }
  }
  foot(out,false);back=walk
  const middle=[]
  if(x!==y){
   const t=timed(x,now)
   ride=t.d[y]
   now=peak?t.at[y]:now+t.at[y]
   if(detail)for(let n=y;n!==x;n=t.prev[n])middle.push(n)
  }
  foot(into,true)
  const duration=now-time
  const result={d:ride+walk,ride,walk,back,depart:time,travel:Math.ceil(duration-1e-9),
   busy:duration>ride/240+walk/78+1e-7,
   pickup:(x!==y||v===y)&&u!==x?x:null,park:(x!==y||u===x)&&v!==y?y:null,
   parked:v!==y?y:null}
  if(detail)result.path=out.concat(middle.reverse(),into.reverse().slice(1))
  return result
 }
 return {leg,tree,bike,peak,access,get runs(){return runs}}
}
